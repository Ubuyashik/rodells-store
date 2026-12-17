import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import StatusBadge from './StatusBadge.jsx';
import CameraScannerModal from './CameraScannerModal.jsx';
import useHardwareScanner from '../hooks/useHardwareScanner.js';
import {
  CATEGORIES,
  formatPrice,
  formatVolume,
  getExpiryInfo,
} from '../data/store.js';

const RESET_SECONDS = 12;

export default function CustomerPortalPage({
  items,
  settings,
  session,
  onNavigateAdmin,
  onGoToLogin,
  onSignOut,
}) {
  const [activeTab, setActiveTab] = useState('checker'); // 'checker' | 'catalog'

  // Price Checker State
  const [query, setQuery] = useState('');
  const [scanState, setScanState] = useState('idle'); // 'idle' | 'found' | 'notfound'
  const [matchedItem, setMatchedItem] = useState(null);
  const [lastScannedCode, setLastScannedCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const inputRef = useRef(null);

  // Read-only Customer Catalog State
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('all');
  const [selectedCatalogId, setSelectedCatalogId] = useState(null);

  // Only auto-focus input on desktop/non-touch screens so iPhones don't pop up the keyboard immediately
  useEffect(() => {
    if (activeTab === 'checker' && !cameraOpen && window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus();
    }
  }, [activeTab, cameraOpen]);

  useEffect(() => {
    if (scanState === 'idle') return undefined;
    if (secondsLeft <= 0) {
      setScanState('idle');
      setMatchedItem(null);
      setLastScannedCode('');
      return undefined;
    }
    const timer = setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [scanState, secondsLeft]);

  const performLookup = useCallback(
    (rawCode) => {
      const clean = String(rawCode || '').trim();
      if (!clean) return;
      const lowered = clean.toLowerCase();

      const found =
        items.find((it) => String(it.barcode || '').trim().toLowerCase() === lowered) ||
        items.find((it) => String(it.sku || '').trim().toLowerCase() === lowered) ||
        items.find((it) => it.name.toLowerCase().includes(lowered)) ||
        null;

      setLastScannedCode(clean);
      if (found) {
        setMatchedItem(found);
        setScanState('found');
      } else {
        setMatchedItem(null);
        setScanState('notfound');
      }
      setSecondsLeft(RESET_SECONDS);
      setQuery('');
      if (window.matchMedia('(pointer: fine)').matches) {
        inputRef.current?.focus();
      }
    },
    [items]
  );

  // Global USB / Bluetooth keyboard-wedge scanner capture even when input is unfocused
  useHardwareScanner({
    enabled: activeTab === 'checker' && !cameraOpen,
    onScan: performLookup,
  });

  const handleScanSubmit = (e) => {
    e.preventDefault();
    performLookup(query);
  };

  const handleClear = () => {
    setScanState('idle');
    setMatchedItem(null);
    setLastScannedCode('');
    setSecondsLeft(0);
    setQuery('');
    if (window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus();
    }
  };

  const demoSamples = useMemo(() => {
    const withExpiry = items.map((it) => ({
      item: it,
      info: getExpiryInfo(it.expiryDate, settings.warningDays),
    }));
    const picked = [];
    const fresh = withExpiry.find((x) => x.info.status === 'Fresh');
    const soon = withExpiry.find((x) => x.info.status === 'Expiring Soon');
    const expired = withExpiry.find((x) => x.info.status === 'Expired');
    if (fresh) picked.push(fresh);
    if (soon) picked.push(soon);
    if (expired) picked.push(expired);
    for (const candidate of withExpiry) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.item.id === candidate.item.id)) {
        picked.push(candidate);
      }
    }
    return picked;
  }, [items, settings.warningDays]);

  const availableCategories = useMemo(() => {
    const set = new Set(CATEGORIES);
    items.forEach((it) => {
      if (it.category) set.add(it.category);
    });
    return Array.from(set);
  }, [items]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return items
      .map((it) => ({
        ...it,
        expiryInfo: getExpiryInfo(it.expiryDate, settings.warningDays),
      }))
      .filter((it) => {
        const matchesQuery =
          !q ||
          it.name.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q) ||
          String(it.barcode || '').toLowerCase().includes(q);
        const matchesCat = catalogCategory === 'all' || it.category === catalogCategory;
        return matchesQuery && matchesCat;
      });
  }, [items, catalogSearch, catalogCategory, settings.warningDays]);

  const selectedCatalogItem = useMemo(
    () => filteredCatalog.find((it) => it.id === selectedCatalogId) || null,
    [filteredCatalog, selectedCatalogId]
  );

  const matchedExpiry = matchedItem
    ? getExpiryInfo(matchedItem.expiryDate, settings.warningDays)
    : null;

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Customer Portal Top Navigation Bar */}
      <header className="bg-surface-card border-b border-outline-variant px-gutter-lg sm:px-page-margin py-gutter-md pt-safe sticky top-0 z-20 flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="w-2 h-5 rounded-sm bg-primary shrink-0" aria-hidden="true" />
              <span className="font-headline text-[15px] sm:text-title-lg font-semibold text-on-surface tracking-wider uppercase truncate">
                {settings.storeName || "Rodell's Store"}
              </span>
            </div>
            <span className="hidden md:inline-block h-4 w-px bg-outline-variant" aria-hidden="true" />
            <span className="hidden md:inline font-label text-label-md text-on-surface-variant whitespace-nowrap">
              Customer Store Portal
            </span>
          </div>

          {/* Desktop Tabs Inline */}
          <nav
            aria-label="Customer Portal Navigation"
            className="hidden lg:inline-flex p-1 rounded bg-surface-subtle border border-outline-variant gap-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab('checker')}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                activeTab === 'checker'
                  ? 'bg-surface-card text-primary border border-outline-variant'
                  : 'text-on-surface-variant border border-transparent hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                barcode_scanner
              </span>
              <span>Price Checker</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                activeTab === 'catalog'
                  ? 'bg-surface-card text-primary border border-outline-variant'
                  : 'text-on-surface-variant border border-transparent hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                storefront
              </span>
              <span>Browse Store Items</span>
            </button>
          </nav>

          {/* Right Role-Aware Actions */}
          <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
            {session?.role === 'admin' ? (
              <>
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    admin_panel_settings
                  </span>
                  <span className="hidden sm:inline">Return to Admin</span>
                  <span className="sm:hidden">Admin</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    logout
                  </span>
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : session ? (
              <>
                <span className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-surface-subtle border border-outline-variant font-label text-label-md text-on-surface">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
                    person
                  </span>
                  <span>{session.fullName}</span>
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    logout
                  </span>
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onGoToLogin}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  lock
                </span>
                <span className="hidden sm:inline">Admin Sign In</span>
                <span className="sm:hidden">Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Full-Width Tab Switcher */}
        <nav
          aria-label="Mobile Customer Navigation"
          className="grid grid-cols-2 lg:hidden p-1 rounded bg-surface-subtle border border-outline-variant gap-1"
        >
          <button
            type="button"
            onClick={() => setActiveTab('checker')}
            className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-2 rounded-sm font-label text-label-md transition-colors duration-state-change ${
              activeTab === 'checker'
                ? 'bg-surface-card text-primary border border-outline-variant'
                : 'text-on-surface-variant border border-transparent'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              barcode_scanner
            </span>
            <span>Price Checker</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-2 rounded-sm font-label text-label-md transition-colors duration-state-change ${
              activeTab === 'catalog'
                ? 'bg-surface-card text-primary border border-outline-variant'
                : 'text-on-surface-variant border border-transparent'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              storefront
            </span>
            <span>Browse Items</span>
          </button>
        </nav>
      </header>

      {/* =======================================================
          TAB 1: CUSTOMER PRICE CHECKER (WEBCAM + PHONE + USB)
          ======================================================= */}
      {activeTab === 'checker' && (
        <main className="flex-1 flex flex-col items-center justify-center p-gutter-lg sm:p-page-margin gap-gutter-lg sm:gap-gutter-xl pb-safe">
          <div className="w-full max-w-4xl bg-surface-card border border-outline-variant rounded-lg overflow-hidden shadow-sm">
            {/* Top Scan / Manual Code + Camera Strip */}
            <form
              onSubmit={handleScanSubmit}
              className="p-gutter-md sm:p-gutter-lg border-b border-outline-variant bg-surface-hover flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm sm:gap-gutter-md"
            >
              <label className="relative flex items-center flex-1 min-w-0">
                <span className="sr-only">Scan item barcode or enter code manually</span>
                <span
                  className="material-symbols-outlined text-[22px] text-primary absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                >
                  barcode_scanner
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Scan barcode or enter code / item name..."
                  className="w-full pl-11 pr-gutter-md py-gutter-md bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-mono text-mono-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="grid grid-cols-2 sm:flex items-center gap-gutter-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md sm:px-gutter-lg py-gutter-md rounded bg-surface-card text-primary border border-primary/30 hover:bg-primary-tint font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>Camera Scan</span>
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg sm:px-gutter-xl py-gutter-md rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    search
                  </span>
                  <span>Check Price</span>
                </button>
              </div>
            </form>

            {/* IDLE STATE */}
            {scanState === 'idle' && (
              <div className="px-gutter-lg sm:px-gutter-xl py-12 sm:py-16 flex flex-col items-center text-center gap-gutter-md">
                <div className="w-16 h-16 rounded-full bg-primary-tint border border-outline-variant flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                    barcode_scanner
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs max-w-md">
                  <h1 className="font-headline text-headline-lg text-on-surface">
                    Scan Any Item to Check Its Price
                  </h1>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Use a USB barcode scanner, tap Camera Scan with your webcam or phone, or type the barcode number above.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>Scan Barcode with Camera</span>
                </button>
              </div>
            )}

            {/* FOUND RESULT STATE */}
            {scanState === 'found' && matchedItem && matchedExpiry && (
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-7 p-gutter-xl sm:p-section flex flex-col justify-between gap-gutter-lg sm:gap-gutter-xl">
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
                      {matchedItem.category}
                    </span>
                    <h1 className="font-display text-headline-lg sm:text-display-md text-on-surface">
                      {matchedItem.name}
                    </h1>
                    {matchedItem.notes && (
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        {matchedItem.notes}
                      </p>
                    )}
                  </div>

                  {matchedExpiry.status === 'Expired' && (
                    <div
                      role="alert"
                      className="px-gutter-md py-gutter-sm rounded bg-expired-bg border border-expired-border text-on-expired-bg flex items-center gap-gutter-sm"
                    >
                      <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                        warning
                      </span>
                      <span className="font-body text-body-sm font-medium">
                        This item is past its expiration date. Please consult store staff before purchase.
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-surface-subtle border border-outline-variant font-mono text-mono-sm text-on-surface">
                      <span className="text-on-surface-variant font-label">Size:</span>
                      <span>{formatVolume(matchedItem.volumeValue, matchedItem.volumeUnit)}</span>
                    </span>

                    <StatusBadge
                      status={matchedExpiry.status}
                      label={`Exp: ${matchedExpiry.formattedDate} — ${matchedExpiry.status}`}
                    />

                    <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded bg-surface-subtle border border-outline-variant font-mono text-mono-sm text-on-surface-variant">
                      {matchedItem.barcode}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-5 p-gutter-xl sm:p-section border-t md:border-t-0 md:border-l border-outline-variant bg-surface-hover flex flex-col items-center justify-center text-center gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-[0.16em] text-on-surface-variant">
                    Retail Price
                  </span>
                  <p className="font-mono text-[44px] sm:text-[54px] leading-none font-bold text-primary tabular-nums tracking-tight">
                    {formatPrice(matchedItem.price, settings.currency)}
                  </p>
                  <span className="font-mono text-mono-sm text-on-surface-variant mt-gutter-xs">
                    per {formatVolume(matchedItem.volumeValue, matchedItem.volumeUnit)}
                  </span>
                </div>
              </div>
            )}

            {/* NOT FOUND STATE */}
            {scanState === 'notfound' && (
              <div className="px-gutter-lg sm:px-gutter-xl py-12 sm:py-16 flex flex-col items-center text-center gap-gutter-md">
                <div className="w-14 h-14 rounded-full bg-expired-bg border border-expired-border flex items-center justify-center text-on-expired-bg">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    search_off
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs max-w-md">
                  <h2 className="font-headline text-headline-lg text-on-surface">
                    Item Not Found in Registry
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    No product matches{' '}
                    <span className="font-mono text-on-surface font-semibold px-1.5 py-0.5 rounded bg-surface-subtle border border-outline-variant">
                      {lastScannedCode}
                    </span>
                    . Please ask a store associate for assistance.
                  </p>
                </div>
              </div>
            )}

            {/* Kiosk Footer Strip */}
            <div className="px-gutter-md sm:px-gutter-lg py-gutter-md border-t border-outline-variant bg-surface-hover flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-on-surface-variant">
                Scan another barcode or use your camera anytime
              </span>
              <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
                {scanState !== 'idle' && (
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    Resetting in {secondsLeft}s
                  </span>
                )}
                {scanState !== 'idle' && (
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded border border-primary/30 bg-surface-card text-primary hover:bg-primary-tint font-label text-label-md transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      photo_camera
                    </span>
                    <span>Scan Another</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>

          {/* Quick Demo Scan Chips */}
          {demoSamples.length > 0 && (
            <div className="w-full max-w-4xl flex flex-wrap items-center justify-center gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant mr-gutter-xs">
                Quick Demo Scan:
              </span>
              {demoSamples.map(({ item, info }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => performLookup(item.barcode)}
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-surface-card border border-outline-variant hover:border-primary hover:text-primary text-on-surface-variant font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="font-mono text-[11px] hidden sm:inline">{item.barcode}</span>
                  <span className="text-on-surface truncate max-w-[150px]">{item.name}</span>
                  {info.status !== 'Fresh' && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        info.status === 'Expired' ? 'bg-on-expired-bg' : 'bg-on-expiring-bg'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </main>
      )}

      {/* =======================================================
          TAB 2: READ-ONLY STORE CATALOG FOR CUSTOMERS
          ======================================================= */}
      {activeTab === 'catalog' && (
        <div className="flex-1 flex min-h-0">
          <main className="flex-1 min-w-0 max-w-6xl mx-auto p-gutter-lg sm:p-page-margin flex flex-col gap-gutter-lg sm:gap-gutter-xl pb-safe">
            <header className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-on-surface">
                Store Item Catalog
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Search available products and tap any item to view its retail price, size, and freshness details.
              </p>
            </header>

            <section className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm sm:gap-gutter-md">
              <label className="relative flex items-center flex-1 min-w-0">
                <span className="sr-only">Search store catalog</span>
                <span
                  className="material-symbols-outlined text-title-lg text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search by item name, barcode, or category..."
                  className="w-full pl-9 pr-3 py-gutter-sm bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <select
                aria-label="Filter by category"
                value={catalogCategory}
                onChange={(e) => setCatalogCategory(e.target.value)}
                className="bg-surface-card text-on-surface border border-outline-variant rounded pl-gutter-md pr-8 py-gutter-sm font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </section>

            {/* Mobile Card List (< md) */}
            <section className="md:hidden flex flex-col gap-gutter-sm">
              {filteredCatalog.map((item) => {
                const isSelected = item.id === selectedCatalogId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedCatalogId(item.id)}
                    className={`w-full text-left bg-surface-card border rounded-md p-gutter-lg flex flex-col gap-gutter-sm transition-colors duration-state-change ${
                      isSelected ? 'border-primary bg-surface-selected' : 'border-outline-variant'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-gutter-md">
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-on-surface leading-snug">
                          {item.name}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                          {item.category} ·{' '}
                          <span className="font-mono">
                            {formatVolume(item.volumeValue, item.volumeUnit)}
                          </span>
                        </p>
                      </div>
                      <span className="font-mono text-title-lg font-semibold text-primary tabular-nums shrink-0">
                        {formatPrice(item.price, settings.currency)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {item.barcode}
                      </span>
                      <StatusBadge status={item.expiryInfo.status} />
                    </div>
                  </button>
                );
              })}
            </section>

            {/* Desktop Formal Data Table (md+) */}
            <section className="hidden md:block bg-surface-card border border-outline-variant rounded-md overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface-hover">
                      <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                        <span className="font-label text-label-sm uppercase">Item Name</span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                        <span className="font-label text-label-sm uppercase">Category</span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                        <span className="font-label text-label-sm uppercase">Volume / Size</span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-md text-right text-on-surface-variant whitespace-nowrap">
                        <span className="font-label text-label-sm uppercase">Retail Price</span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                        <span className="font-label text-label-sm uppercase">Freshness</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {filteredCatalog.map((item) => {
                      const isSelected = item.id === selectedCatalogId;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedCatalogId(item.id)}
                          className={`cursor-pointer transition-colors duration-state-change ${
                            isSelected ? 'bg-surface-selected' : 'hover:bg-surface-hover'
                          }`}
                        >
                          <td className="px-gutter-md py-gutter-md">
                            <span
                              className={`font-title text-title-md ${
                                isSelected ? 'text-primary' : 'text-on-surface'
                              }`}
                            >
                              {item.name}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {item.category}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                              {formatVolume(item.volumeValue, item.volumeUnit)}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                            <span className="font-mono text-mono-lg text-primary tabular-nums">
                              {formatPrice(item.price, settings.currency)}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                            <StatusBadge status={item.expiryInfo.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-gutter-md py-gutter-sm border-t border-outline-variant bg-surface-hover flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface-variant">
                  Showing {filteredCatalog.length} of {items.length} store items
                </span>
                <span className="font-label text-label-md text-on-surface-variant">
                  Click an item to inspect details
                </span>
              </div>
            </section>
          </main>

          {/* Read-Only Customer Item Detail Panel (Responsive Overlay on Mobile/Tablet, Right Column on lg+) */}
          {selectedCatalogItem && (
            <>
              <div
                className="fixed inset-0 z-30 modal-backdrop lg:hidden"
                onClick={() => setSelectedCatalogId(null)}
                aria-hidden="true"
              />
              <aside
                aria-label="Customer Item Details"
                className="fixed inset-y-0 right-0 z-40 w-full max-w-[360px] lg:static lg:z-auto lg:w-[340px] shrink-0 bg-surface-card border-l border-outline-variant p-gutter-xl pb-safe flex flex-col justify-between drawer-elevation overflow-y-auto"
              >
                <div className="flex flex-col gap-gutter-xl">
                  <div className="flex items-start justify-between gap-gutter-md pb-gutter-lg border-b border-outline-variant">
                    <div className="flex flex-col gap-gutter-sm min-w-0">
                      <span className="self-start inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-surface-subtle text-on-surface-subtle border border-outline-variant font-label text-label-sm">
                        {selectedCatalogItem.category}
                      </span>
                      <h2 className="font-headline text-title-lg text-on-surface">
                        {selectedCatalogItem.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCatalogId(null)}
                      aria-label="Close details"
                      className="w-9 h-9 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle shrink-0"
                    >
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>

                  {/* Big Price Card */}
                  <div className="bg-surface-hover border border-outline-variant rounded-md p-gutter-lg text-center flex flex-col items-center gap-1">
                    <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
                      Retail Price
                    </span>
                    <p className="font-mono text-[34px] leading-tight font-bold text-primary tabular-nums">
                      {formatPrice(selectedCatalogItem.price, settings.currency)}
                    </p>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {formatVolume(selectedCatalogItem.volumeValue, selectedCatalogItem.volumeUnit)}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-px bg-outline-variant border border-outline-variant rounded-md overflow-hidden">
                    <div className="bg-surface-card p-gutter-md flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-md text-on-surface-variant">Volume / Size</dt>
                      <dd className="font-mono text-mono-md text-on-surface">
                        {formatVolume(selectedCatalogItem.volumeValue, selectedCatalogItem.volumeUnit)}
                      </dd>
                    </div>
                    <div className="bg-surface-card p-gutter-md flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-md text-on-surface-variant">Barcode ID</dt>
                      <dd className="font-mono text-mono-sm text-on-surface truncate">
                        {selectedCatalogItem.barcode}
                      </dd>
                    </div>
                    <div className="col-span-2 bg-surface-card p-gutter-md flex items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <dt className="font-label text-label-md text-on-surface-variant">Expiration Date</dt>
                        <dd className="font-mono text-mono-md text-on-surface">
                          {selectedCatalogItem.expiryInfo.formattedDate}
                        </dd>
                      </div>
                      <StatusBadge status={selectedCatalogItem.expiryInfo.status} />
                    </div>
                  </dl>

                  {selectedCatalogItem.notes && (
                    <p className="font-body text-body-sm text-on-surface-variant bg-surface-hover border border-outline-variant rounded p-gutter-md">
                      {selectedCatalogItem.notes}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCatalogId(null);
                    setActiveTab('checker');
                    performLookup(selectedCatalogItem.barcode);
                  }}
                  className="mt-gutter-xl w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change shrink-0"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    barcode_scanner
                  </span>
                  <span>Open in Price Checker</span>
                </button>
              </aside>
            </>
          )}
        </div>
      )}

      {/* Live Webcam / Smartphone Camera Barcode Scanner Modal */}
      <CameraScannerModal
        open={cameraOpen}
        title="Scan Item Barcode"
        subtitle="Hold any printed Code-128 or product barcode horizontally in front of the camera."
        onDetected={(code) => {
          setCameraOpen(false);
          performLookup(code);
        }}
        onClose={() => setCameraOpen(false)}
      />
    </div>
  );
}
