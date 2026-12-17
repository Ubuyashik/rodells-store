import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ItemDirectoryView from './components/ItemDirectoryView.jsx';
import ItemDetailDrawer from './components/ItemDetailDrawer.jsx';
import BarcodeGeneratorView from './components/BarcodeGeneratorView.jsx';
import ExpiringItemsView from './components/ExpiringItemsView.jsx';
import AdminAccountsView from './components/AdminAccountsView.jsx';
import CustomerPortalPage from './components/CustomerPortalPage.jsx';
import LoginPage from './components/LoginPage.jsx';
import PrintStickerModal from './components/PrintStickerModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import PinUnlockModal from './components/PinUnlockModal.jsx';
import PrintSheetPortal from './components/PrintSheetPortal.jsx';
import CameraScannerModal from './components/CameraScannerModal.jsx';
import useHardwareScanner from './hooks/useHardwareScanner.js';
import { DEFAULT_SETTINGS, getExpiryInfo } from './data/store.js';
import {
  api,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from './api/client.js';

function normalizePath(rawPath) {
  const clean = (rawPath || '/').replace(/\/+$/, '') || '/';
  return clean;
}

function getAdminSubView(path) {
  if (path === '/admin/generator') return 'generator';
  if (path === '/admin/expiring') return 'expiring';
  if (path === '/admin/accounts') return 'accounts';
  return 'directory';
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState('');

  const [items, setItems] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [labelsPrintedToday, setLabelsPrintedToday] = useState(0);

  // Auth & Users state (backed by MongoDB)
  const [session, setSession] = useState(null);
  const [users, setUsers] = useState([]);
  const [authLogs, setAuthLogs] = useState([]);
  const [authNotice, setAuthNotice] = useState('');

  // Client-side route path
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));

  // Admin workspace UI state
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [adminCameraOpen, setAdminCameraOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);

  // Directory filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals & print job
  const [printModalItem, setPrintModalItem] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [printJob, setPrintJob] = useState(null);

  const navigate = useCallback((nextPath, { replace = false } = {}) => {
    const normalized = normalizePath(nextPath);
    if (window.location.pathname !== normalized) {
      if (replace) {
        window.history.replaceState({}, '', normalized);
      } else {
        window.history.pushState({}, '', normalized);
      }
    }
    setPathname(normalized);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshAdminSecurityData = useCallback(async () => {
    try {
      const [usersRes, logsRes, settingsRes] = await Promise.all([
        api.getUsers(),
        api.getAuthLogs(),
        api.getSettings(),
      ]);
      setUsers(usersRes.users || []);
      setAuthLogs(logsRes.logs || []);
      if (settingsRes.settings) setSettings(settingsRes.settings);
    } catch {
      // Non-fatal if session expired
    }
  }, []);

  // Initial load from MongoDB API
  const loadInitialData = useCallback(async () => {
    setBooting(true);
    setBootError('');
    try {
      const [itemsRes, settingsRes, printsRes] = await Promise.all([
        api.getItems(),
        api.getSettings(),
        api.getPrintsToday(),
      ]);

      const fetchedItems = itemsRes.items || [];
      setItems(fetchedItems);
      setSelectedItemId((prev) => prev || fetchedItems[0]?.id || null);
      if (settingsRes.settings) setSettings(settingsRes.settings);
      setLabelsPrintedToday(Number(printsRes.count) || 0);

      if (getAuthToken()) {
        try {
          const meRes = await api.me();
          if (meRes?.session) {
            setSession(meRes.session);
            if (meRes.session.role === 'admin') {
              await refreshAdminSecurityData();
            }
          }
        } catch {
          clearAuthToken();
          setSession(null);
        }
      }
    } catch (err) {
      setBootError(err?.message || 'Unable to connect to the MongoDB backend.');
    } finally {
      setBooting(false);
    }
  }, [refreshAdminSecurityData]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Route Guard & Default Entry Redirection (runs once initial auth check completes)
  useEffect(() => {
    if (booting) return;
    const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');

    if (pathname === '/') {
      if (session?.role === 'admin') {
        navigate('/admin/directory', { replace: true });
      } else if (session?.role === 'customer') {
        navigate('/customer', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
      return;
    }

    if (isAdminPath) {
      if (!session || session.role !== 'admin') {
        setAuthNotice('Administrator sign-in is required to access the Admin Console (/admin).');
        navigate('/login', { replace: true });
        return;
      }
      if (pathname === '/admin') {
        navigate('/admin/directory', { replace: true });
      }
    }
  }, [booting, pathname, session, navigate]);

  // Update browser document title dynamically per page
  useEffect(() => {
    const brand = settings.storeName || "Rodell's Store";
    if (pathname === '/login') {
      document.title = `Sign In — ${brand}`;
    } else if (pathname === '/customer') {
      document.title = `Customer Price Checker — ${brand}`;
    } else if (pathname.startsWith('/admin')) {
      document.title = `Admin Console — ${brand}`;
    }
  }, [pathname, settings.storeName]);

  // Trigger browser print dialog after PrintSheetPortal mounts
  useEffect(() => {
    if (!printJob) return undefined;
    const frame = requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 80);
    });
    return () => cancelAnimationFrame(frame);
  }, [printJob]);

  // Auth Handlers
  const handleLoginSubmit = async (username, password, rememberMe) => {
    try {
      const res = await api.login(username, password);
      setAuthToken(res.token, rememberMe);
      setSession(res.session);
      setAuthNotice('');

      if (res.session.role === 'admin') {
        await refreshAdminSecurityData();
        navigate('/admin/directory');
      } else {
        navigate('/customer');
      }
      return { ok: true, session: res.session };
    } catch (err) {
      return { ok: false, error: err?.message || 'Invalid username or password.' };
    }
  };

  const handleSignOut = async () => {
    try {
      await api.logout();
    } catch {
      // Proceed with local sign-out regardless
    }
    clearAuthToken();
    setSession(null);
    setUsers([]);
    setAuthLogs([]);
    setAuthNotice('');
    navigate('/login');
  };

  const handleCustomerRequestLogin = () => {
    if (settings.kioskPinEnabled) {
      setPinModalOpen(true);
    } else {
      setAuthNotice('');
      navigate('/login');
    }
  };

  // Account Management Handlers (Admin Only -> MongoDB)
  const handleCreateAccount = async (payload) => {
    try {
      const res = await api.createUser(payload);
      setUsers(res.users || []);
      const logsRes = await api.getAuthLogs();
      setAuthLogs(logsRes.logs || []);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Failed to create account.' };
    }
  };

  const handleUpdatePassword = async (userId, newPass) => {
    try {
      const res = await api.updateUserPassword(userId, newPass);
      setUsers(res.users || []);
      const logsRes = await api.getAuthLogs();
      setAuthLogs(logsRes.logs || []);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Failed to update password.' };
    }
  };

  const handleDeleteAccount = async (userId) => {
    try {
      const res = await api.deleteUser(userId);
      setUsers(res.users || []);
      const logsRes = await api.getAuthLogs();
      setAuthLogs(logsRes.logs || []);
    } catch {
      // Protected or invalid deletion ignored
    }
  };

  // Derived Admin Data
  const activeAdminView = getAdminSubView(pathname);

  const selectedItem = useMemo(
    () => items.find((it) => it.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  const editingItem = useMemo(
    () => items.find((it) => it.id === editingItemId) || null,
    [items, editingItemId]
  );

  const expiringAlertCount = useMemo(() => {
    return items.filter((item) => {
      const info = getExpiryInfo(item.expiryDate, settings.warningDays);
      return info.status === 'Expired' || info.status === 'Expiring Soon';
    }).length;
  }, [items, settings.warningDays]);

  const handleSelectAdminView = (view) => {
    if (view === 'generator') {
      setEditingItemId(null);
    }
    if (view === 'accounts') {
      refreshAdminSecurityData();
    }
    navigate(`/admin/${view}`);
  };

  const handleSelectItem = (id) => {
    setSelectedItemId(id);
    setDrawerOpen(true);
  };

  const handleAddNewItem = () => {
    setEditingItemId(null);
    navigate('/admin/generator');
  };

  const handleEditItem = (item) => {
    setEditingItemId(item.id);
    setSelectedItemId(item.id);
    navigate('/admin/generator');
  };

  const handleSaveItem = async (itemData) => {
    const isUpdate = Boolean(itemData.id);
    const res = isUpdate
      ? await api.updateItem(itemData.id, itemData)
      : await api.createItem(itemData);

    const saved = res.item;
    setItems((prev) =>
      isUpdate ? prev.map((it) => (it.id === saved.id ? saved : it)) : [saved, ...prev]
    );
    setSelectedItemId(saved.id);
    setEditingItemId(saved.id);
    setDrawerOpen(true);
    return saved;
  };

  const handleDeleteItem = async (id) => {
    await api.deleteItem(id);
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      if (selectedItemId === id) {
        setSelectedItemId(next[0]?.id || null);
      }
      return next;
    });
    setEditingItemId(null);
    navigate('/admin/directory');
  };

  const handlePrintStickers = async ({ item, format, copies, showPrice, showExpiry }) => {
    setPrintJob({
      id: Date.now(),
      item,
      format,
      copies,
      showPrice,
      showExpiry,
    });
    try {
      const res = await api.recordPrint(copies);
      setLabelsPrintedToday(Number(res.count) || 0);
    } catch {
      // Print still proceeds even if counter increment fails
    }
  };

  const handleSaveSettings = async (nextSettings) => {
    const res = await api.updateSettings(nextSettings);
    if (res?.settings) {
      setSettings(res.settings);
    }
  };

  const handleResetDemo = async () => {
    const res = await api.resetItems();
    const resetList = res.items || [];
    setItems(resetList);
    setLabelsPrintedToday(Number(res.labelsPrintedToday) || 0);
    setSelectedItemId(resetList[0]?.id || null);
    setDrawerOpen(window.innerWidth >= 1280);
    setEditingItemId(null);
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  const handleVerifyPin = async (pin) => {
    try {
      const res = await api.verifyPin(pin);
      return Boolean(res?.ok);
    } catch {
      return false;
    }
  };

  const handleAdminBarcodeScan = useCallback(
    (rawCode) => {
      const clean = String(rawCode || '').trim();
      if (!clean) return;
      const lowered = clean.toLowerCase();
      const matched = items.find(
        (it) =>
          String(it.barcode || '').trim().toLowerCase() === lowered ||
          String(it.sku || '').trim().toLowerCase() === lowered
      );
      if (matched) {
        setSelectedItemId(matched.id);
        setDrawerOpen(true);
        setSearchQuery('');
      } else {
        setSearchQuery(clean);
      }
    },
    [items]
  );

  const isAdminRoute =
    (pathname === '/admin' || pathname.startsWith('/admin/')) &&
    session?.role === 'admin';
  const isCustomerRoute = pathname === '/customer';

  useHardwareScanner({
    enabled:
      isAdminRoute &&
      activeAdminView === 'directory' &&
      !adminCameraOpen &&
      !printModalItem &&
      !settingsOpen,
    onScan: handleAdminBarcodeScan,
  });

  const showDetailDrawer =
    isAdminRoute &&
    (activeAdminView === 'directory' || activeAdminView === 'expiring') &&
    drawerOpen &&
    Boolean(selectedItem);

  if (booting) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-gutter-xl">
        <div className="bg-surface-card border border-outline-variant rounded-md px-gutter-xl py-gutter-lg flex items-center gap-gutter-md shadow-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface">
            Connecting to store database...
          </span>
        </div>
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-gutter-xl">
        <div className="w-full max-w-md bg-surface-card border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md shadow-sm">
          <div className="flex items-center gap-gutter-sm text-on-expired-bg">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              database_off
            </span>
            <h1 className="font-headline text-title-lg text-on-surface">
              Database Connection Unavailable
            </h1>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
            {bootError}
          </p>
          <button
            type="button"
            onClick={loadInitialData}
            className="self-start px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="no-print">
        {/* PAGE 1: CUSTOMER PORTAL (/customer) */}
        {isCustomerRoute && (
          <CustomerPortalPage
            items={items}
            settings={settings}
            session={session}
            onNavigateAdmin={() => navigate('/admin/directory')}
            onGoToLogin={handleCustomerRequestLogin}
            onSignOut={handleSignOut}
          />
        )}

        {/* PAGE 2: PROTECTED ADMIN CONSOLE (/admin/*) */}
        {isAdminRoute && (
          <div className="min-h-screen flex flex-col lg:flex-row bg-surface">
            {/* Mobile / Tablet Admin Top Bar (< lg) */}
            <header className="lg:hidden sticky top-0 z-20 bg-surface-card border-b border-outline-variant px-gutter-lg py-gutter-md pt-safe flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Open navigation menu"
                  className="w-9 h-9 -ml-1 rounded flex items-center justify-center text-on-surface hover:bg-surface-subtle shrink-0"
                >
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    menu
                  </span>
                </button>
                <span className="w-1.5 h-4 rounded-sm bg-primary shrink-0" aria-hidden="true" />
                <span className="font-headline text-[15px] font-semibold text-on-surface tracking-wider uppercase truncate">
                  {settings.storeName || "Rodell's Store"}
                </span>
              </div>

              <div className="flex items-center gap-gutter-xs shrink-0">
                {activeAdminView === 'directory' && (
                  <button
                    type="button"
                    onClick={() => setAdminCameraOpen(true)}
                    aria-label="Scan barcode with camera"
                    className="w-9 h-9 rounded border border-outline-variant bg-surface-card text-primary hover:bg-primary-tint flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      photo_camera
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/customer')}
                  className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    barcode_scanner
                  </span>
                  <span>Checker</span>
                </button>
              </div>
            </header>

            <Sidebar
              activeView={activeAdminView}
              onSelectView={handleSelectAdminView}
              onOpenCustomerPortal={() => navigate('/customer')}
              onOpenSettings={() => setSettingsOpen(true)}
              onSignOut={handleSignOut}
              expiringAlertCount={expiringAlertCount}
              settings={settings}
              session={session}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />

            <main className="flex-1 min-w-0 p-gutter-lg sm:p-gutter-xl pb-safe flex flex-col">
              {activeAdminView === 'directory' && (
                <ItemDirectoryView
                  items={items}
                  selectedItemId={drawerOpen ? selectedItemId : null}
                  onSelectItem={handleSelectItem}
                  onAddNewItem={handleAddNewItem}
                  onOpenCameraLookup={() => setAdminCameraOpen(true)}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  categoryFilter={categoryFilter}
                  onCategoryChange={setCategoryFilter}
                  statusFilter={statusFilter}
                  onStatusChange={setStatusFilter}
                  labelsPrintedToday={labelsPrintedToday}
                  settings={settings}
                />
              )}

              {activeAdminView === 'generator' && (
                <BarcodeGeneratorView
                  editingItem={editingItem}
                  items={items}
                  settings={settings}
                  onSaveItem={handleSaveItem}
                  onDeleteItem={handleDeleteItem}
                  onCancelEdit={() => setEditingItemId(null)}
                  onLoadExistingItem={handleEditItem}
                  onBackToDirectory={() => navigate('/admin/directory')}
                  onPrintStickers={handlePrintStickers}
                />
              )}

              {activeAdminView === 'expiring' && (
                <ExpiringItemsView
                  items={items}
                  selectedItemId={drawerOpen ? selectedItemId : null}
                  onSelectItem={handleSelectItem}
                  onEditItem={handleEditItem}
                  onPrintSticker={(item) => setPrintModalItem(item)}
                  settings={settings}
                />
              )}

              {activeAdminView === 'accounts' && (
                <AdminAccountsView
                  users={users}
                  authLogs={authLogs}
                  currentSession={session}
                  onCreateAccount={handleCreateAccount}
                  onUpdatePassword={handleUpdatePassword}
                  onDeleteAccount={handleDeleteAccount}
                />
              )}
            </main>

            {showDetailDrawer && (
              <ItemDetailDrawer
                item={selectedItem}
                settings={settings}
                onClose={() => setDrawerOpen(false)}
                onPrintSticker={(item) => setPrintModalItem(item)}
                onEditItem={handleEditItem}
              />
            )}
          </div>
        )}

        {/* PAGE 3: LOGIN PAGE (/login or fallback) */}
        {!isCustomerRoute && !isAdminRoute && (
          <LoginPage
            settings={settings}
            authNotice={authNotice}
            onLoginSubmit={handleLoginSubmit}
            onOpenCustomerGuest={() => {
              setAuthNotice('');
              navigate('/customer');
            }}
          />
        )}

        {/* Print Sticker Quick Modal */}
        {printModalItem && (
          <PrintStickerModal
            item={printModalItem}
            settings={settings}
            onClose={() => setPrintModalItem(null)}
            onConfirmPrint={handlePrintStickers}
          />
        )}

        {/* Store Settings Modal */}
        {settingsOpen && (
          <SettingsModal
            settings={settings}
            onSave={handleSaveSettings}
            onResetDemo={handleResetDemo}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {/* Admin Camera Lookup Modal */}
        <CameraScannerModal
          open={adminCameraOpen}
          title="Scan Item to Locate in Directory"
          subtitle="Point your webcam or phone camera at an item's barcode to open its details."
          onDetected={(code) => {
            setAdminCameraOpen(false);
            handleAdminBarcodeScan(code);
          }}
          onClose={() => setAdminCameraOpen(false)}
        />

        {/* Kiosk Admin Unlock PIN Modal */}
        {pinModalOpen && (
          <PinUnlockModal
            onVerifyPin={handleVerifyPin}
            onUnlock={() => {
              setPinModalOpen(false);
              setAuthNotice('');
              navigate('/login');
            }}
            onClose={() => setPinModalOpen(false)}
          />
        )}
      </div>

      {/* Dedicated Printable Stickers Sheet (Visible only on @media print) */}
      <PrintSheetPortal job={printJob} settings={settings} />
    </>
  );
}
