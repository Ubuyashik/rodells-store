import React, { useState } from 'react';

export default function SettingsModal({
  settings,
  onSave,
  onResetDemo,
  onClose,
}) {
  const [storeName, setStoreName] = useState(settings.storeName || "Rodell's Store");
  const [currency, setCurrency] = useState(settings.currency || '$');
  const [warningDays, setWarningDays] = useState(String(settings.warningDays || 14));
  const [kioskPinEnabled, setKioskPinEnabled] = useState(Boolean(settings.kioskPinEnabled));
  const [kioskPin, setKioskPin] = useState(settings.kioskPin || '1234');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...settings,
      storeName: storeName.trim() || "Rodell's Store",
      currency,
      warningDays: Number(warningDays) || 14,
      kioskPinEnabled,
      kioskPin: kioskPin.trim() || '1234',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-gutter-lg"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface-card border border-outline-variant rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant flex items-center justify-between">
          <div>
            <h2 id="settings-modal-title" className="font-headline text-title-lg text-on-surface">
              Store Preferences
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Configure store identity, currency, and kiosk access.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="set-store-name" className="font-label text-label-md text-on-surface">
              Store Brand Name
            </label>
            <input
              id="set-store-name"
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="set-currency" className="font-label text-label-md text-on-surface">
                Currency Symbol
              </label>
              <select
                id="set-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-mono text-mono-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="$">$ — USD</option>
                <option value="₱">₱ — PHP</option>
                <option value="€">€ — EUR</option>
                <option value="£">£ — GBP</option>
                <option value="¥">¥ — JPY</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="set-warning-days" className="font-label text-label-md text-on-surface">
                Expiry Alert Window
              </label>
              <select
                id="set-warning-days"
                value={warningDays}
                onChange={(e) => setWarningDays(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-mono text-mono-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="7">7 Days</option>
                <option value="14">14 Days</option>
                <option value="30">30 Days</option>
              </select>
            </div>
          </div>

          <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-sm">
            <label className="inline-flex items-center justify-between cursor-pointer">
              <span className="font-label text-label-md text-on-surface">
                Require PIN to Exit Price Checker
              </span>
              <input
                type="checkbox"
                checked={kioskPinEnabled}
                onChange={(e) => setKioskPinEnabled(e.target.checked)}
                className="rounded-sm border-outline text-primary focus:ring-primary"
              />
            </label>

            {kioskPinEnabled && (
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="set-pin-code"
                  className="font-label text-label-md text-on-surface-variant"
                >
                  Admin Unlock PIN (4–6 digits)
                </label>
                <input
                  id="set-pin-code"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={kioskPin}
                  onChange={(e) => setKioskPin(e.target.value)}
                  placeholder="1234"
                  className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-md tracking-widest border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            )}
          </div>

          <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="font-label text-label-md text-on-expired-bg hover:underline"
            >
              Reset Sample Data
            </button>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={onClose}
                className="px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
