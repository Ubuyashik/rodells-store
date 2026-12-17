/**
 * Rodell's Store — Frontend REST API Client (MongoDB + Express)
 */

const TOKEN_LOCAL_KEY = 'rodells_auth_token_v1';
const TOKEN_SESSION_KEY = 'rodells_auth_token_temp_v1';

export function getAuthToken() {
  return (
    sessionStorage.getItem(TOKEN_SESSION_KEY) ||
    localStorage.getItem(TOKEN_LOCAL_KEY) ||
    ''
  );
}

export function setAuthToken(token, rememberMe = true) {
  sessionStorage.removeItem(TOKEN_SESSION_KEY);
  localStorage.removeItem(TOKEN_LOCAL_KEY);
  if (!token) return;
  if (rememberMe) {
    localStorage.setItem(TOKEN_LOCAL_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_SESSION_KEY, token);
  }
}

export function clearAuthToken() {
  sessionStorage.removeItem(TOKEN_SESSION_KEY);
  localStorage.removeItem(TOKEN_LOCAL_KEY);
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Cannot reach the database server. Please ensure the API server is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  // Health
  health: () => request('/api/health'),

  // Auth
  login: (username, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  getAuthLogs: () => request('/api/auth/logs'),

  // Users (Admin)
  getUsers: () => request('/api/users'),
  createUser: (payload) =>
    request('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUserPassword: (userId, password) =>
    request(`/api/users/${encodeURIComponent(userId)}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    }),
  deleteUser: (userId) =>
    request(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    }),

  // Items
  getItems: () => request('/api/items'),
  createItem: (payload) =>
    request('/api/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateItem: (id, payload) =>
    request(`/api/items/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteItem: (id) =>
    request(`/api/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  resetItems: () => request('/api/items/reset', { method: 'POST' }),

  // Settings & Kiosk PIN
  getSettings: () => request('/api/settings'),
  updateSettings: (payload) =>
    request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  verifyPin: (pin) =>
    request('/api/settings/verify-pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  // Print counter
  getPrintsToday: () => request('/api/prints/today'),
  recordPrint: (copies) =>
    request('/api/prints', {
      method: 'POST',
      body: JSON.stringify({ copies }),
    }),
};
