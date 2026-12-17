import React, { useEffect, useRef, useState } from 'react';

export default function PinUnlockModal({ onVerifyPin, onUnlock, onClose }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setChecking(true);
    setError(false);
    try {
      const ok = await onVerifyPin(pin.trim());
      if (ok) {
        onUnlock();
      } else {
        setError(true);
        setPin('');
        inputRef.current?.focus();
      }
    } catch {
      setError(true);
      setPin('');
      inputRef.current?.focus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-gutter-lg"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs bg-surface-card border border-outline-variant rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant">
          <h2 id="pin-modal-title" className="font-headline text-title-lg text-on-surface">
            Admin Access
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Enter your store PIN to open Admin Sign-In.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="p-gutter-xl flex flex-col gap-gutter-md">
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setError(false);
              setPin(e.target.value);
            }}
            placeholder="••••"
            autoComplete="off"
            className="w-full text-center px-gutter-md py-gutter-md bg-surface-card text-on-surface font-mono text-[20px] tracking-[0.4em] border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
          {error && (
            <p className="font-label text-label-md text-on-expired-bg text-center">
              Incorrect PIN. Please try again.
            </p>
          )}
          <div className="flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={checking}
              className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-md"
            >
              {checking ? 'Checking...' : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
