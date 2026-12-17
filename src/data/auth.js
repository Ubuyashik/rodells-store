/**
 * Meridian Store Inventory — Authentication, Accounts & Access Log Store
 */

const AUTH_KEYS = {
  users: 'meridian_auth_users_v1',
  sessionLocal: 'meridian_auth_session_v1',
  sessionTemp: 'meridian_auth_session_temp_v1',
  logs: 'meridian_auth_logs_v1',
};

export const DEFAULT_USERS = [
  {
    id: 'usr-admin-1',
    username: 'admin',
    password: 'admin123',
    fullName: 'Store Administrator',
    role: 'admin',
    createdAt: new Date().toISOString(),
    protected: true,
  },
  {
    id: 'usr-cust-1',
    username: 'customer',
    password: 'customer123',
    fullName: 'Store Customer',
    role: 'customer',
    createdAt: new Date().toISOString(),
    protected: false,
  },
];

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function loadUsers() {
  const stored = safeParse(localStorage.getItem(AUTH_KEYS.users), null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  localStorage.setItem(AUTH_KEYS.users, JSON.stringify(DEFAULT_USERS));
  return DEFAULT_USERS;
}

export function persistUsers(users) {
  localStorage.setItem(AUTH_KEYS.users, JSON.stringify(users));
}

export function loadAuthLogs() {
  const stored = safeParse(localStorage.getItem(AUTH_KEYS.logs), []);
  return Array.isArray(stored) ? stored : [];
}

export function appendAuthLog({ username, role, action, detail = '' }) {
  const existing = loadAuthLogs();
  const entry = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    username: username || 'system',
    role: role || 'guest',
    action,
    detail,
  };
  const updated = [entry, ...existing].slice(0, 40);
  localStorage.setItem(AUTH_KEYS.logs, JSON.stringify(updated));
  return updated;
}

export function loadSession() {
  const temp = safeParse(sessionStorage.getItem(AUTH_KEYS.sessionTemp), null);
  if (temp && temp.username && temp.role) return temp;

  const persisted = safeParse(localStorage.getItem(AUTH_KEYS.sessionLocal), null);
  if (persisted && persisted.username && persisted.role) return persisted;

  return null;
}

export function authenticateUser(username, password, rememberMe = true) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '');

  if (!cleanUser || !cleanPass) {
    return { ok: false, error: 'Please enter both username and password.' };
  }

  const users = loadUsers();
  const matched = users.find(
    (u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass
  );

  if (!matched) {
    appendAuthLog({
      username: cleanUser,
      role: 'unknown',
      action: 'Failed Sign-In',
      detail: 'Invalid credentials submitted',
    });
    return { ok: false, error: 'Invalid username or password. Please try again.' };
  }

  const session = {
    userId: matched.id,
    username: matched.username,
    fullName: matched.fullName,
    role: matched.role,
    signedInAt: new Date().toISOString(),
  };

  sessionStorage.removeItem(AUTH_KEYS.sessionTemp);
  localStorage.removeItem(AUTH_KEYS.sessionLocal);

  if (rememberMe) {
    localStorage.setItem(AUTH_KEYS.sessionLocal, JSON.stringify(session));
  } else {
    sessionStorage.setItem(AUTH_KEYS.sessionTemp, JSON.stringify(session));
  }

  appendAuthLog({
    username: matched.username,
    role: matched.role,
    action: 'Signed In',
    detail: matched.role === 'admin' ? 'Accessed Admin Console' : 'Accessed Customer Portal',
  });

  return { ok: true, session };
}

export function clearSession(currentSession) {
  if (currentSession) {
    appendAuthLog({
      username: currentSession.username,
      role: currentSession.role,
      action: 'Signed Out',
      detail: 'Session ended',
    });
  }
  sessionStorage.removeItem(AUTH_KEYS.sessionTemp);
  localStorage.removeItem(AUTH_KEYS.sessionLocal);
}

export function createUserAccount({ username, password, fullName, role }, actorUsername) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanName = String(fullName || '').trim();
  const cleanPass = String(password || '');

  if (!cleanUser || cleanUser.length < 3) {
    return { ok: false, error: 'Username must be at least 3 characters.' };
  }
  if (!/^[a-z0-9._-]+$/.test(cleanUser)) {
    return { ok: false, error: 'Username may only contain letters, numbers, dots, hyphens, or underscores.' };
  }
  if (!cleanName) {
    return { ok: false, error: 'Please provide a display name.' };
  }
  if (cleanPass.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const users = loadUsers();
  if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
    return { ok: false, error: `Username "${cleanUser}" is already taken.` };
  }

  const created = {
    id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    username: cleanUser,
    password: cleanPass,
    fullName: cleanName,
    role: role === 'admin' ? 'admin' : 'customer',
    createdAt: new Date().toISOString(),
    protected: false,
  };

  const nextUsers = [...users, created];
  persistUsers(nextUsers);
  appendAuthLog({
    username: actorUsername || 'admin',
    role: 'admin',
    action: 'Account Created',
    detail: `Added ${created.role} account "${created.username}"`,
  });

  return { ok: true, users: nextUsers, created };
}

export function updateUserPassword(userId, newPassword, actorUsername) {
  const cleanPass = String(newPassword || '');
  if (cleanPass.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters.' };
  }

  const users = loadUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, error: 'Account not found.' };
  }

  const nextUsers = users.map((u) =>
    u.id === userId ? { ...u, password: cleanPass } : u
  );
  persistUsers(nextUsers);
  appendAuthLog({
    username: actorUsername || 'admin',
    role: 'admin',
    action: 'Password Updated',
    detail: `Updated credentials for "${target.username}"`,
  });

  return { ok: true, users: nextUsers };
}

export function deleteUserAccount(userId, actorUsername) {
  const users = loadUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, error: 'Account not found.' };
  }
  if (target.protected) {
    return { ok: false, error: 'The primary administrator account cannot be removed.' };
  }

  const nextUsers = users.filter((u) => u.id !== userId);
  persistUsers(nextUsers);
  appendAuthLog({
    username: actorUsername || 'admin',
    role: 'admin',
    action: 'Account Removed',
    detail: `Deleted account "${target.username}"`,
  });

  return { ok: true, users: nextUsers };
}
