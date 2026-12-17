import React from 'react';

export default function Sidebar({
  activeView,
  onSelectView,
  onOpenCustomerPortal,
  onOpenSettings,
  onSignOut,
  expiringAlertCount,
  settings,
  session,
  mobileOpen = false,
  onCloseMobile,
}) {
  const navItems = [
    { id: 'directory', label: 'Item Directory', icon: 'inventory_2' },
    { id: 'generator', label: 'Barcode Generator', icon: 'qr_code_2' },
    {
      id: 'expiring',
      label: 'Expiring Items',
      icon: 'event_upcoming',
      badgeCount: expiringAlertCount,
    },
    { id: 'accounts', label: 'Access & Accounts', icon: 'manage_accounts' },
  ];

  const displayName = session?.fullName || 'Store Ops';
  const initial = displayName.charAt(0).toUpperCase() || 'A';

  const handleNavClick = (id) => {
    onSelectView(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 modal-backdrop lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 fixed inset-y-0 left-0 z-40 lg:static lg:z-auto w-64 lg:w-56 shrink-0 min-h-screen h-[100dvh] lg:h-screen lg:sticky lg:top-0 bg-surface-card border-r border-outline-variant flex flex-col justify-between transition-transform duration-surface-enter ease-surface-enter pt-safe pb-safe lg:pb-0`}
      >
        <div className="p-gutter-lg flex flex-col gap-gutter-xl overflow-y-auto">
          {/* Brand Wordmark */}
          <div className="px-gutter-sm pt-gutter-xs pb-gutter-md border-b border-outline-variant flex items-start justify-between gap-gutter-sm">
            <div className="min-w-0">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-2 h-5 rounded-sm bg-primary shrink-0" aria-hidden="true" />
                <span className="font-headline text-[15px] leading-5 font-semibold text-on-surface tracking-wider uppercase">
                  {settings.storeName || "Rodell's Store"}
                </span>
              </div>
              <p className="font-label text-label-md text-on-surface-variant mt-gutter-xs">
                Admin Console · <span className="font-mono">/admin</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Admin Navigation" className="flex flex-col gap-gutter-xs">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-left flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 lg:py-gutter-sm rounded border transition-colors duration-state-change ${
                    isActive
                      ? 'bg-primary-tint text-primary border-outline-variant'
                      : 'text-on-surface-variant border-transparent hover:bg-surface-hover hover:text-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-gutter-md min-w-0">
                    <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className={`${isActive ? 'font-title text-title-md' : 'font-body text-body-sm'} truncate`}>
                      {item.label}
                    </span>
                  </span>
                  {item.badgeCount > 0 && (
                    <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-expiring-bg text-on-expiring-bg border border-expiring-border tabular-nums shrink-0">
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility, Profile & Sign Out */}
        <div className="p-gutter-lg border-t border-outline-variant flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenCustomerPortal();
            }}
            className="w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded text-on-surface-variant hover:bg-surface-hover hover:text-on-surface transition-colors duration-state-change"
          >
            <span className="flex items-center gap-gutter-sm min-w-0">
              <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                barcode_scanner
              </span>
              <span className="font-label text-label-md text-left leading-tight">
                Customer Portal
              </span>
            </span>
            <span className="material-symbols-outlined text-body-md shrink-0" aria-hidden="true">
              open_in_new
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenSettings();
            }}
            title="Store Preferences & Kiosk PIN"
            className="w-full flex items-center justify-between px-gutter-md py-gutter-sm bg-surface-subtle hover:bg-primary-tint rounded border border-outline-variant transition-colors duration-state-change"
          >
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-sm shrink-0">
                {initial}
              </span>
              <span className="font-label text-label-md text-on-surface-subtle truncate">
                {displayName}
              </span>
            </div>
            <span
              role="status"
              className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-surface-card text-on-surface-card border border-outline-variant shrink-0"
            >
              <span className="font-label text-label-sm">Admin</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onSignOut();
            }}
            className="w-full flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-expired-bg hover:border-expired-border hover:bg-expired-bg font-label text-label-md transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
