/**
 * Meridian Store Inventory — Persistence & Domain Logic Store
 */

const STORAGE_KEYS = {
  items: 'meridian_inventory_items_v1',
  settings: 'meridian_store_settings_v1',
  prints: 'meridian_print_log_v1',
};

export const CATEGORIES = [
  'Beverages',
  'Snacks',
  'Dairy',
  'Canned Goods',
  'Personal Care',
  'Pantry',
  'Household',
];

export const UNITS = ['mL', 'L', 'g', 'kg', 'pcs', 'pack'];

const CATEGORY_CODES = {
  Beverages: 'BEV',
  Snacks: 'SNK',
  Dairy: 'DAI',
  'Canned Goods': 'CAN',
  'Personal Care': 'PER',
  Pantry: 'PNT',
  Household: 'HSH',
};

export const DEFAULT_SETTINGS = {
  storeName: "Rodell's Store",
  storeSubtitle: 'Retail Pricing & Barcode System',
  currency: '$',
  warningDays: 14,
  kioskPinEnabled: false,
  kioskPin: '1234',
};

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(daysFromToday) {
  const dt = new Date();
  dt.setHours(12, 0, 0, 0);
  dt.setDate(dt.getDate() + daysFromToday);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildSeedItems() {
  return [
    {
      id: 'item-1',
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
      id: 'item-2',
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
      id: 'item-3',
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
      id: 'item-4',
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
      id: 'item-5',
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
      id: 'item-6',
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
      id: 'item-7',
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
      id: 'item-8',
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

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function loadSettings() {
  const stored = safeParse(localStorage.getItem(STORAGE_KEYS.settings), null);
  const merged = { ...DEFAULT_SETTINGS, ...(stored || {}) };
  if (merged.storeName && merged.storeName.trim().toUpperCase() === 'MERIDIAN') {
    merged.storeName = DEFAULT_SETTINGS.storeName;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(merged));
  }
  return merged;
}

export function persistSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

export function loadItems() {
  const stored = safeParse(localStorage.getItem(STORAGE_KEYS.items), null);
  if (Array.isArray(stored)) {
    return stored;
  }
  const seed = buildSeedItems();
  localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(seed));
  return seed;
}

export function persistItems(items) {
  localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
}

export function loadLabelsPrintedToday() {
  const log = safeParse(localStorage.getItem(STORAGE_KEYS.prints), {});
  return Number(log[getTodayKey()]) || 0;
}

export function recordLabelsPrinted(copies) {
  const log = safeParse(localStorage.getItem(STORAGE_KEYS.prints), {});
  const key = getTodayKey();
  const count = Math.max(1, parseInt(copies, 10) || 1);
  log[key] = (Number(log[key]) || 0) + count;
  localStorage.setItem(STORAGE_KEYS.prints, JSON.stringify(log));
  return log[key];
}

export function resetPrintLogToday() {
  const log = safeParse(localStorage.getItem(STORAGE_KEYS.prints), {});
  log[getTodayKey()] = 0;
  localStorage.setItem(STORAGE_KEYS.prints, JSON.stringify(log));
  return 0;
}

export function formatVolume(value, unit) {
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return '—';
  const formatted = Number.isInteger(num)
    ? String(num)
    : String(parseFloat(num.toFixed(2)));
  return `${formatted} ${unit || 'mL'}`;
}

export function formatPrice(amount, currency = '$') {
  const num = Number(amount);
  const safe = Number.isNaN(num) ? 0 : num;
  return `${currency}${safe.toFixed(2)}`;
}

export function formatDateDisplay(isoStr) {
  if (!isoStr) return '—';
  const parts = isoStr.split('-');
  if (parts.length !== 3) return isoStr;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return isoStr;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function getExpiryInfo(isoStr, warningDays = 14) {
  if (!isoStr) {
    return {
      status: 'Fresh',
      daysRemaining: 999,
      formattedDate: '—',
      relativeText: 'No expiry date',
    };
  }

  const parts = isoStr.split('-');
  const exp = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  exp.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysRemaining = Math.round((exp.getTime() - today.getTime()) / 86400000);
  const formattedDate = formatDateDisplay(isoStr);

  if (daysRemaining < 0) {
    const ago = Math.abs(daysRemaining);
    return {
      status: 'Expired',
      daysRemaining,
      formattedDate,
      relativeText: `Expired ${ago} ${ago === 1 ? 'day' : 'days'} ago`,
    };
  }

  if (daysRemaining <= warningDays) {
    return {
      status: 'Expiring Soon',
      daysRemaining,
      formattedDate,
      relativeText:
        daysRemaining === 0
          ? 'Expires today'
          : `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} left`,
    };
  }

  return {
    status: 'Fresh',
    daysRemaining,
    formattedDate,
    relativeText: `${daysRemaining} days left`,
  };
}

export function generateBarcodeId(existingItems = []) {
  const existing = new Set(existingItems.map((it) => it.barcode));
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let body = '8801043';
    for (let i = 0; i < 5; i += 1) {
      body += String(Math.floor(Math.random() * 10));
    }
    let sum = 0;
    for (let i = 0; i < 12; i += 1) {
      sum += parseInt(body[i], 10) * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    const code = `${body}${check}`;
    if (!existing.has(code)) return code;
  }
  return `8801043${String(Date.now()).slice(-6)}`;
}

export function generateSku(category, existingItems = []) {
  const prefix = CATEGORY_CODES[category] || 'GEN';
  const existing = new Set(existingItems.map((it) => it.sku));
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const num = String(Math.floor(100 + Math.random() * 8900)).padStart(4, '0');
    const sku = `MRD-${prefix}-${num}`;
    if (!existing.has(sku)) return sku;
  }
  return `MRD-${prefix}-${String(Date.now()).slice(-4)}`;
}
