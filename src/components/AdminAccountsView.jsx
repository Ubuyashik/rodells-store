import React, { useState } from 'react';

function formatLogTime(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminAccountsView({
  users,
  authLogs,
  currentSession,
  onCreateAccount,
  onUpdatePassword,
  onDeleteAccount,
}) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [formError, setFormError] = useState('');

  const [editingPassId, setEditingPassId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [passError, setPassError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    const res = await onCreateAccount({ fullName, username, password, role });
    if (!res?.ok) {
      setFormError(res?.error || 'Failed to create account.');
      return;
    }
    setFullName('');
    setUsername('');
    setPassword('');
    setRole('customer');
  };

  const handlePasswordSave = async (userId) => {
    setPassError('');
    const res = await onUpdatePassword(userId, newPassword);
    if (!res?.ok) {
      setPassError(res?.error || 'Failed to update password.');
      return;
    }
    setEditingPassId(null);
    setNewPassword('');
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <header className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Access &amp; Account Administration
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Manage administrator and customer portal credentials and monitor terminal sign-in activity.
          </p>
        </div>

        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-primary-tint border border-outline-variant font-mono text-mono-sm text-primary">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            verified_user
          </span>
          <span>Signed in as {currentSession?.username}</span>
        </span>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Registered Accounts Table + Add New Account */}
        <div className="xl:col-span-7 flex flex-col gap-gutter-xl">
          {/* Existing Accounts */}
          <section className="bg-surface-card border border-outline-variant rounded-md overflow-hidden">
            <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant bg-surface-hover flex items-center justify-between">
              <div>
                <h2 className="font-title text-title-md text-on-surface">Registered Accounts</h2>
                <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                  Admin accounts unlock /admin; Customer accounts route to /customer.
                </p>
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {users.length} total
              </span>
            </div>

            <div className="divide-y divide-outline-variant">
              {users.map((user) => {
                const isSelf = currentSession?.userId === user.id;
                const isEditingPass = editingPassId === user.id;
                return (
                  <div key={user.id} className="p-gutter-lg flex flex-col gap-gutter-md">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-label text-label-md shrink-0 ${
                            user.role === 'admin'
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-subtle text-on-surface border border-outline-variant'
                          }`}
                        >
                          {user.fullName.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-gutter-sm">
                            <p className="font-title text-title-md text-on-surface truncate">
                              {user.fullName}
                            </p>
                            <span
                              className={`inline-flex items-center px-gutter-sm py-0.5 rounded-sm border font-label text-[11px] uppercase ${
                                user.role === 'admin'
                                  ? 'bg-primary-tint text-primary border-outline-variant'
                                  : 'bg-surface-subtle text-on-surface-variant border-outline-variant'
                              }`}
                            >
                              {user.role}
                            </span>
                            {isSelf && (
                              <span className="font-label text-[11px] text-on-fresh-bg">
                                (Current)
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-mono-sm text-on-surface-variant">
                            @{user.username}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setPassError('');
                            setNewPassword('');
                            setEditingPassId(isEditingPass ? null : user.id);
                          }}
                          className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                        >
                          {isEditingPass ? 'Cancel' : 'Change Password'}
                        </button>

                        {!user.protected && !isSelf && (
                          <button
                            type="button"
                            onClick={() => onDeleteAccount(user.id)}
                            title="Delete account"
                            className="inline-flex items-center justify-center w-8 h-7 rounded border border-expired-border bg-expired-bg text-on-expired-bg hover:opacity-90 transition-opacity duration-state-change"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditingPass && (
                      <div className="pt-gutter-sm border-t border-outline-variant flex flex-wrap items-center gap-gutter-sm">
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password (min 4 chars)"
                          className="flex-1 min-w-44 px-gutter-md py-gutter-xs bg-surface-card text-on-surface border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="button"
                          onClick={() => handlePasswordSave(user.id)}
                          className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
                        >
                          Update Password
                        </button>
                        {passError && (
                          <p className="w-full font-label text-label-md text-on-expired-bg">
                            {passError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Create New User Account */}
          <section className="bg-surface-card border border-outline-variant rounded-md overflow-hidden">
            <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant bg-surface-hover">
              <h2 className="font-title text-title-md text-on-surface">Create New Account</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Provision additional Admin or Customer portal credentials.
              </p>
            </div>

            <form onSubmit={handleCreate} className="p-gutter-xl flex flex-col gap-gutter-md" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="acc-name" className="font-label text-label-md text-on-surface">
                    Display Name
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Store Manager"
                    className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="acc-role" className="font-label text-label-md text-on-surface">
                    Assigned Portal Role
                  </label>
                  <select
                    id="acc-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="customer">Customer (/customer — Read-Only)</option>
                    <option value="admin">Admin (/admin — Full Control)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="acc-user" className="font-label text-label-md text-on-surface">
                    Username
                  </label>
                  <input
                    id="acc-user"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., manager01"
                    className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-sm border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="acc-pass" className="font-label text-label-md text-on-surface">
                    Password
                  </label>
                  <input
                    id="acc-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 4 characters"
                    className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="px-gutter-md py-gutter-sm rounded bg-expired-bg border border-expired-border text-on-expired-bg font-body text-body-sm"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end pt-gutter-xs">
                <button
                  type="submit"
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    person_add
                  </span>
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right: Recent Sign-In & Security Audit Log */}
        <section className="xl:col-span-5 bg-surface-card border border-outline-variant rounded-md overflow-hidden">
          <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant bg-surface-hover flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-md text-on-surface">Access Audit Log</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Recent sign-ins and credential changes
              </p>
            </div>
            <span className="material-symbols-outlined text-title-lg text-on-surface-variant" aria-hidden="true">
              history
            </span>
          </div>

          <div className="divide-y divide-outline-variant max-h-[540px] overflow-y-auto">
            {authLogs.length === 0 ? (
              <div className="p-gutter-xl text-center font-body text-body-sm text-on-surface-variant">
                No authentication events logged yet.
              </div>
            ) : (
              authLogs.map((entry) => {
                const isFailure = entry.action === 'Failed Sign-In';
                return (
                  <div key={entry.id} className="px-gutter-lg py-gutter-md flex items-start justify-between gap-gutter-md">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className={`font-label text-label-md ${
                            isFailure ? 'text-on-expired-bg' : 'text-on-surface'
                          }`}
                        >
                          {entry.action}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          @{entry.username}
                        </span>
                      </div>
                      {entry.detail && (
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {entry.detail}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-on-surface-variant whitespace-nowrap shrink-0">
                      {formatLogTime(entry.timestamp)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
