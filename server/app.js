import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { buildDefaultItems, seedDatabaseIfEmpty } from './seed.js';
import {
  attachAuth,
  requireAdmin,
  requireAuth,
  signSessionToken,
} from './authMiddleware.js';
import Item from './models/Item.js';
import User from './models/User.js';
import Setting from './models/Setting.js';
import PrintLog from './models/PrintLog.js';
import AuthLog from './models/AuthLog.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(attachAuth);

let seededOnce = false;

export async function ensureDatabaseReady() {
  await connectDatabase();
  if (!seededOnce) {
    await seedDatabaseIfEmpty();
    seededOnce = true;
  }
}

// Ensure MongoDB connection is ready for every API request (works in both local & Vercel Serverless)
app.use('/api', async (_req, res, next) => {
  try {
    await ensureDatabaseReady();
    return next();
  } catch (err) {
    return res.status(503).json({
      error: 'Database connection failed. Check MONGODB_URI and Atlas Network Access.',
      detail: err?.message || 'Connection error',
    });
  }
});

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function logAuthEvent({ username, role, action, detail = '' }) {
  try {
    await AuthLog.create({
      username: username || 'system',
      role: role || 'guest',
      action,
      detail,
    });
  } catch {
    // Non-fatal audit logging failure
  }
}

// =========================================================
// HEALTH CHECK
// =========================================================
app.get('/api/health', (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    ok: mongoose.connection.readyState === 1,
    database: mongoose.connection.name || 'rodells_store',
    dbState: states[mongoose.connection.readyState] || 'unknown',
  });
});

// =========================================================
// AUTHENTICATION & ACCESS LOGS
// =========================================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const cleanUser = String(req.body?.username || '').trim().toLowerCase();
    const cleanPass = String(req.body?.password || '');

    if (!cleanUser || !cleanPass) {
      return res.status(400).json({ error: 'Please enter both username and password.' });
    }

    const user = await User.findOne({ username: cleanUser });
    if (!user) {
      await logAuthEvent({
        username: cleanUser,
        role: 'unknown',
        action: 'Failed Sign-In',
        detail: 'Invalid credentials submitted',
      });
      return res.status(401).json({ error: 'Invalid username or password. Please try again.' });
    }

    const valid = await bcrypt.compare(cleanPass, user.passwordHash);
    if (!valid) {
      await logAuthEvent({
        username: cleanUser,
        role: user.role,
        action: 'Failed Sign-In',
        detail: 'Incorrect password submitted',
      });
      return res.status(401).json({ error: 'Invalid username or password. Please try again.' });
    }

    const session = {
      userId: String(user._id),
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      signedInAt: new Date().toISOString(),
    };
    const token = signSessionToken(session);

    await logAuthEvent({
      username: user.username,
      role: user.role,
      action: 'Signed In',
      detail: user.role === 'admin' ? 'Accessed Admin Console' : 'Accessed Customer Portal',
    });

    return res.json({ token, session });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Sign-in failed.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  if (req.auth) {
    await logAuthEvent({
      username: req.auth.username,
      role: req.auth.role,
      action: 'Signed Out',
      detail: 'Session ended',
    });
  }
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.auth.userId);
    if (!user) {
      return res.status(401).json({ error: 'Session account no longer exists.' });
    }
    return res.json({
      session: {
        userId: String(user._id),
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        signedInAt: req.auth.signedInAt,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to verify session.' });
  }
});

app.get('/api/auth/logs', requireAdmin, async (_req, res) => {
  try {
    const logs = await AuthLog.find().sort({ timestamp: -1 }).limit(40);
    return res.json({ logs });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load access logs.' });
  }
});

// =========================================================
// USER ACCOUNTS (ADMIN ONLY)
// =========================================================
app.get('/api/users', requireAdmin, async (_req, res) => {
  try {
    const users = await User.find().sort({ createdAt: 1 });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load accounts.' });
  }
});

app.post('/api/users', requireAdmin, async (req, res) => {
  try {
    const cleanUser = String(req.body?.username || '').trim().toLowerCase();
    const cleanName = String(req.body?.fullName || '').trim();
    const cleanPass = String(req.body?.password || '');
    const role = req.body?.role === 'admin' ? 'admin' : 'customer';

    if (!cleanUser || cleanUser.length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters.' });
    }
    if (!/^[a-z0-9._-]+$/.test(cleanUser)) {
      return res.status(400).json({
        error: 'Username may only contain letters, numbers, dots, hyphens, or underscores.',
      });
    }
    if (!cleanName) {
      return res.status(400).json({ error: 'Please provide a display name.' });
    }
    if (cleanPass.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }

    const exists = await User.findOne({ username: cleanUser });
    if (exists) {
      return res.status(409).json({ error: `Username "${cleanUser}" is already taken.` });
    }

    const passwordHash = await bcrypt.hash(cleanPass, 10);
    const created = await User.create({
      username: cleanUser,
      passwordHash,
      fullName: cleanName,
      role,
      protected: false,
    });

    await logAuthEvent({
      username: req.auth.username,
      role: 'admin',
      action: 'Account Created',
      detail: `Added ${role} account "${cleanUser}"`,
    });

    const users = await User.find().sort({ createdAt: 1 });
    return res.status(201).json({ created, users });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to create account.' });
  }
});

app.patch('/api/users/:id/password', requireAdmin, async (req, res) => {
  try {
    const cleanPass = String(req.body?.password || '');
    if (cleanPass.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters.' });
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    target.passwordHash = await bcrypt.hash(cleanPass, 10);
    await target.save();

    await logAuthEvent({
      username: req.auth.username,
      role: 'admin',
      action: 'Password Updated',
      detail: `Updated credentials for "${target.username}"`,
    });

    const users = await User.find().sort({ createdAt: 1 });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to update password.' });
  }
});

app.delete('/api/users/:id', requireAdmin, async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    if (target.protected) {
      return res.status(400).json({ error: 'The primary administrator account cannot be removed.' });
    }
    if (String(target._id) === req.auth.userId) {
      return res.status(400).json({ error: 'You cannot delete your currently signed-in account.' });
    }

    await User.deleteOne({ _id: target._id });

    await logAuthEvent({
      username: req.auth.username,
      role: 'admin',
      action: 'Account Removed',
      detail: `Deleted account "${target.username}"`,
    });

    const users = await User.find().sort({ createdAt: 1 });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to delete account.' });
  }
});

// =========================================================
// STORE ITEMS CRUD (PUBLIC READ FOR PRICE CHECKER, ADMIN WRITE)
// =========================================================
app.get('/api/items', async (_req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load store items.' });
  }
});

app.post('/api/items', requireAdmin, async (req, res) => {
  try {
    const payload = {
      name: String(req.body?.name || '').trim(),
      category: String(req.body?.category || 'Beverages').trim(),
      volumeValue: Number(req.body?.volumeValue),
      volumeUnit: String(req.body?.volumeUnit || 'mL').trim(),
      price: Number(req.body?.price),
      expiryDate: String(req.body?.expiryDate || '').trim(),
      sku: String(req.body?.sku || '').trim(),
      barcode: String(req.body?.barcode || '').trim(),
      notes: String(req.body?.notes || '').trim(),
    };

    if (!payload.name || !(payload.volumeValue > 0) || Number.isNaN(payload.price) || !payload.expiryDate || !payload.barcode) {
      return res.status(400).json({ error: 'Please complete all required item specifications.' });
    }

    const dup = await Item.findOne({ barcode: payload.barcode });
    if (dup) {
      return res.status(409).json({
        error: `Barcode ${payload.barcode} is already assigned to "${dup.name}".`,
      });
    }

    const created = await Item.create(payload);
    return res.status(201).json({ item: created });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'That barcode is already registered to another item.' });
    }
    return res.status(500).json({ error: err.message || 'Failed to register item.' });
  }
});

app.put('/api/items/:id', requireAdmin, async (req, res) => {
  try {
    const payload = {
      name: String(req.body?.name || '').trim(),
      category: String(req.body?.category || 'Beverages').trim(),
      volumeValue: Number(req.body?.volumeValue),
      volumeUnit: String(req.body?.volumeUnit || 'mL').trim(),
      price: Number(req.body?.price),
      expiryDate: String(req.body?.expiryDate || '').trim(),
      sku: String(req.body?.sku || '').trim(),
      barcode: String(req.body?.barcode || '').trim(),
      notes: String(req.body?.notes || '').trim(),
    };

    if (!payload.name || !(payload.volumeValue > 0) || Number.isNaN(payload.price) || !payload.expiryDate || !payload.barcode) {
      return res.status(400).json({ error: 'Please complete all required item specifications.' });
    }

    const dup = await Item.findOne({
      barcode: payload.barcode,
      _id: { $ne: req.params.id },
    });
    if (dup) {
      return res.status(409).json({
        error: `Barcode ${payload.barcode} is already assigned to "${dup.name}".`,
      });
    }

    const updated = await Item.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Item not found.' });
    }
    return res.json({ item: updated });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'That barcode is already registered to another item.' });
    }
    return res.status(500).json({ error: err.message || 'Failed to update item.' });
  }
});

app.delete('/api/items/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await Item.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Item not found.' });
    }
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to delete item.' });
  }
});

app.post('/api/items/reset', requireAdmin, async (_req, res) => {
  try {
    await Item.deleteMany({});
    const items = await Item.insertMany(buildDefaultItems());
    await PrintLog.findOneAndUpdate(
      { dateKey: getTodayKey() },
      { $set: { count: 0 } },
      { upsert: true }
    );
    return res.json({ items, labelsPrintedToday: 0 });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to reset sample data.' });
  }
});

// =========================================================
// STORE SETTINGS & KIOSK PIN
// =========================================================
app.get('/api/settings', async (req, res) => {
  try {
    let doc = await Setting.findOne({ key: 'store' });
    if (!doc) {
      doc = await Setting.create({ key: 'store' });
    }
    const data = doc.toJSON();
    if (req.auth?.role !== 'admin') {
      delete data.kioskPin;
    }
    return res.json({ settings: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load store settings.' });
  }
});

app.put('/api/settings', requireAdmin, async (req, res) => {
  try {
    const update = {
      storeName: String(req.body?.storeName || "Rodell's Store").trim() || "Rodell's Store",
      storeSubtitle: String(req.body?.storeSubtitle || 'Retail Pricing & Barcode System').trim(),
      currency: String(req.body?.currency || '$'),
      warningDays: Number(req.body?.warningDays) || 14,
      kioskPinEnabled: Boolean(req.body?.kioskPinEnabled),
    };
    if (typeof req.body?.kioskPin === 'string' && req.body.kioskPin.trim()) {
      update.kioskPin = req.body.kioskPin.trim();
    }

    const doc = await Setting.findOneAndUpdate(
      { key: 'store' },
      { $set: update },
      { new: true, upsert: true }
    );
    return res.json({ settings: doc });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to save store settings.' });
  }
});

app.post('/api/settings/verify-pin', async (req, res) => {
  try {
    const doc = await Setting.findOne({ key: 'store' });
    const expected = String(doc?.kioskPin || '1234').trim();
    const submitted = String(req.body?.pin || '').trim();
    if (submitted === expected) {
      return res.json({ ok: true });
    }
    return res.status(401).json({ ok: false, error: 'Incorrect PIN. Please try again.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'PIN check failed.' });
  }
});

// =========================================================
// DAILY PRINT COUNTER
// =========================================================
app.get('/api/prints/today', async (_req, res) => {
  try {
    const doc = await PrintLog.findOne({ dateKey: getTodayKey() });
    return res.json({ count: doc?.count || 0 });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load print counter.' });
  }
});

app.post('/api/prints', requireAdmin, async (req, res) => {
  try {
    const copies = Math.max(1, parseInt(req.body?.copies, 10) || 1);
    const doc = await PrintLog.findOneAndUpdate(
      { dateKey: getTodayKey() },
      { $inc: { count: copies } },
      { new: true, upsert: true }
    );
    return res.json({ count: doc.count });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to record print job.' });
  }
});

export default app;
