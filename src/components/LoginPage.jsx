import React, { useState } from 'react';

export default function LoginPage({
  settings,
  authNotice,
  onLoginSubmit,
  onOpenCustomerGuest,
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await onLoginSubmit(username, password, rememberMe);
      if (!result?.ok) {
        setError(result?.error || 'Unable to sign in. Please verify your credentials.');
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-between p-gutter-lg sm:p-page-margin pt-safe pb-safe">
      {/* Subtle Top Bar */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-2 h-5 rounded-sm bg-primary shrink-0" aria-hidden="true" />
          <span className="font-headline text-title-lg text-on-surface tracking-wider uppercase">
            {settings.storeName || "Rodell's Store"}
          </span>
        </div>

        <span className="font-mono text-mono-sm text-on-surface-variant">
          Portal Access · /login
        </span>
      </header>

      {/* Centered Formal Split Login Card */}
      <main className="flex-1 flex items-center justify-center py-gutter-xl">
        <div className="w-full max-w-4xl bg-surface-card border border-outline-variant rounded-lg overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-12">
          {/* Left Editorial Brand & Portal Overview Panel */}
          <section className="md:col-span-5 bg-primary text-on-primary p-gutter-xl sm:p-section flex flex-col justify-between gap-gutter-lg sm:gap-gutter-xl">
            <div className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col gap-gutter-xs pb-gutter-lg border-b border-white/15">
                <div className="flex items-center gap-gutter-sm">
                  <span className="w-2 h-5 rounded-sm bg-white shrink-0" aria-hidden="true" />
                  <span className="font-headline text-title-lg tracking-wider uppercase">
                    {settings.storeName || "Rodell's Store"}
                  </span>
                </div>
                <p className="font-label text-label-md text-white/70">
                  {settings.storeSubtitle || 'Retail Pricing & Barcode System'}
                </p>
              </div>

              <div className="flex flex-col gap-gutter-lg">
                <p className="font-label text-label-sm uppercase tracking-widest text-white/60">
                  Separated Workspaces
                </p>

                <div className="flex items-start gap-gutter-md">
                  <div className="w-8 h-8 rounded bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg text-white" aria-hidden="true">
                      admin_panel_settings
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <h2 className="font-title text-title-md text-white">
                      Admin Console <span className="font-mono text-mono-sm text-white/60">/admin</span>
                    </h2>
                    <p className="font-body text-body-sm text-white/75 leading-relaxed">
                      Register items with mL/L sizing, pricing, and expiry dates, generate Code-128 barcodes, and print retail stickers.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-gutter-md">
                  <div className="w-8 h-8 rounded bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg text-white" aria-hidden="true">
                      barcode_scanner
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <h2 className="font-title text-title-md text-white">
                      Customer Portal <span className="font-mono text-mono-sm text-white/60">/customer</span>
                    </h2>
                    <p className="font-body text-body-sm text-white/75 leading-relaxed">
                      Dedicated self-service price checker and read-only store catalog for walk-in shoppers.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-gutter-lg border-t border-white/15 flex items-center justify-between gap-gutter-sm">
              <div className="inline-flex items-center gap-gutter-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 scanner-dot-pulse" aria-hidden="true" />
                <span className="font-label text-label-md text-white/80">Code-128 Registry Online</span>
              </div>
              <span className="font-mono text-mono-sm text-white/50">v1.0</span>
            </div>
          </section>

          {/* Right Sign-In Form */}
          <section className="md:col-span-7 p-gutter-xl sm:p-section flex flex-col justify-center gap-gutter-xl">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-on-surface">
                  Sign In to Continue
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Sign in with an administrator account to open the Admin Console, or a customer account to view the store portal.
                </p>
              </div>

              {authNotice && (
                <div
                  role="status"
                  className="px-gutter-md py-gutter-sm rounded bg-expiring-bg border border-expiring-border text-on-expiring-bg font-body text-body-sm flex items-center gap-gutter-sm"
                >
                  <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                    lock
                  </span>
                  <span>{authNotice}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="login-username" className="font-label text-label-md text-on-surface">
                    Username
                  </label>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-title-lg text-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    >
                      person
                    </span>
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setError('');
                        setUsername(e.target.value);
                      }}
                      placeholder="Enter your username"
                      className="w-full pl-9 pr-gutter-md py-gutter-sm bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="login-password" className="font-label text-label-md text-on-surface">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-title-lg text-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    >
                      lock
                    </span>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setError('');
                        setPassword(e.target.value);
                      }}
                      placeholder="Enter your password"
                      className="w-full pl-9 pr-10 py-gutter-sm bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 text-on-surface-variant hover:text-on-surface p-1 rounded"
                    >
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-gutter-xs">
                  <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded-sm border-outline text-primary focus:ring-primary"
                    />
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Keep me signed in on this terminal
                    </span>
                  </label>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="px-gutter-md py-gutter-sm rounded bg-expired-bg border border-expired-border text-on-expired-bg font-body text-body-sm flex items-center gap-gutter-sm"
                  >
                    <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                      error_outline
                    </span>
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-gutter-xs w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    login
                  </span>
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </button>
              </form>

              {/* Hairline Divider */}
              <div className="flex items-center gap-gutter-md">
                <span className="flex-1 h-px bg-outline-variant" aria-hidden="true" />
                <span className="font-label text-label-md text-on-surface-variant uppercase">
                  Walk-In Customer Access
                </span>
                <span className="flex-1 h-px bg-outline-variant" aria-hidden="true" />
              </div>

              <button
                type="button"
                onClick={onOpenCustomerGuest}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">
                  barcode_scanner
                </span>
                <span>Continue to Customer Price Checker</span>
              </button>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full max-w-4xl mx-auto text-center font-label text-label-md text-on-surface-variant">
        {settings.storeName || "Rodell's Store"} — Retail Pricing &amp; Barcode System
      </footer>
    </div>
  );
}
