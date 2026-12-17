import bcrypt from 'bcryptjs';
import Item from './models/Item.js';
import User from './models/User.js';
import Setting from './models/Setting.js';

function addDaysIso(daysFromToday) {
  const dt = new Date();
  dt.setHours(12, 0, 0, 0);
  dt.setDate(dt.getDate() + daysFromToday);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildDefaultItems() {
  return [
    {
      name: 'Artisan Cold Brew Coffee',
      category: 'Beverages',
      volumeValue: 350,
      volumeUnit: 'mL',
      price: 3.20,
      expiryDate: addDaysIso(92),
      sku: 'MRD-BEV-0412',
      barcode: '8801043015921',
      notes: 'Small-batch cold steeped arabica blend, unsweetened.',
    },
    {
      name: 'Alpine Sparkling Mineral Water',
      category: 'Beverages',
      volumeValue: 500,
      volumeUnit: 'mL',
      price: 2.40,
      expiryDate: addDaysIso(148),
      sku: 'MRD-BEV-0108',
      barcode: '8801043016204',
      notes: 'Naturally carbonated mineral water in glass bottle.',
    },
    {
      name: 'Organic Whole Milk',
      category: 'Dairy',
      volumeValue: 1.5,
      volumeUnit: 'L',
      price: 3.85,
      expiryDate: addDaysIso(6),
      sku: 'MRD-DAI-0219',
      barcode: '8801043028411',
      notes: 'Keep refrigerated at 2–4°C.',
    },
    {
      name: 'Sea Salt Kettle Chips',
      category: 'Snacks',
      volumeValue: 120,
      volumeUnit: 'g',
      price: 2.95,
      expiryDate: addDaysIso(112),
      sku: 'MRD-SNK-0341',
      barcode: '8801043031107',
      notes: 'Thick-cut hand-cooked potato chips.',
    },
    {
      name: 'Greek Strained Yogurt',
      category: 'Dairy',
      volumeValue: 250,
      volumeUnit: 'mL',
      price: 2.75,
      expiryDate: addDaysIso(-6),
      sku: 'MRD-DAI-0192',
      barcode: '8801043040994',
      notes: 'Plain full-cream strained yogurt.',
    },
    {
      name: 'San Marzano Plum Tomatoes',
      category: 'Canned Goods',
      volumeValue: 400,
      volumeUnit: 'g',
      price: 4.10,
      expiryDate: addDaysIso(540),
      sku: 'MRD-CAN-0084',
      barcode: '8801043055127',
      notes: 'Whole peeled Italian plum tomatoes in puree.',
    },
    {
      name: 'Botanical Hand Sanitizer',
      category: 'Personal Care',
      volumeValue: 60,
      volumeUnit: 'mL',
      price: 4.50,
      expiryDate: addDaysIso(395),
      sku: 'MRD-PER-0512',
      barcode: '8801043067849',
      notes: '70% alcohol gel with eucalyptus & aloe.',
    },
    {
      name: 'Roasted Almond Butter Cup',
      category: 'Snacks',
      volumeValue: 45,
      volumeUnit: 'g',
      price: 2.15,
      expiryDate: addDaysIso(10),
      sku: 'MRD-SNK-0610',
      barcode: '8801043079019',
      notes: 'Dark chocolate coated roasted almond butter.',
    },
  ];
}

export async function seedDatabaseIfEmpty() {
  const settingsCount = await Setting.countDocuments({ key: 'store' });
  if (settingsCount === 0) {
    await Setting.create({
      key: 'store',
      storeName: "Rodell's Store",
      storeSubtitle: 'Retail Pricing & Barcode System',
      currency: '$',
      warningDays: 14,
      kioskPinEnabled: false,
      kioskPin: '1234',
    });
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const adminHash = await bcrypt.hash('admin123', 10);
    const customerHash = await bcrypt.hash('customer123', 10);
    await User.insertMany([
      {
        username: 'admin',
        passwordHash: adminHash,
        fullName: 'Store Administrator',
        role: 'admin',
        protected: true,
      },
      {
        username: 'customer',
        passwordHash: customerHash,
        fullName: 'Store Customer',
        role: 'customer',
        protected: false,
      },
    ]);
  }

  const itemCount = await Item.countDocuments();
  if (itemCount === 0) {
    await Item.insertMany(buildDefaultItems());
  }
}
