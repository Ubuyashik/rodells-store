import React, { useMemo, useState } from 'react';
import StatusBadge from './StatusBadge.jsx';
import { formatPrice, formatVolume, getExpiryInfo } from '../data/store.js';

export default function ExpiringItemsView({
  items,
  selectedItemId,
  onSelectItem,
  onEditItem,
  onPrintSticker,
  settings,
}) {
  const [tab, setTab] = useState('alerts');

  const rows = useMemo(() => {
    const enriched = items
      .map((item) => ({
        ...item,
        expiryInfo: getExpiryInfo(item.expiryDate, settings.warningDays),
      }))
      .sort((a, b) => a.expiryInfo.daysRemaining - b.expiryInfo.daysRemaining);

    if (tab === 'expired') {
      return enriched.filter((it) => it.expiryInfo.status === 'Expired');
    }
    if (tab === 'soon') {
      return enriched.filter((it) => it.expiryInfo.status === 'Expiring Soon');
    }
    if (tab === '30days') {
      return enriched.filter((it) => it.expiryInfo.daysRemaining <= 30);
    }
    return enriched.filter(
      (it) =>
        it.expiryInfo.status === 'Expired' || it.expiryInfo.status === 'Expiring Soon'
    );
  }, [items, tab, settings.warningDays]);

  const tabs = [
    { id: 'alerts', label: 'All Alerts' },
    { id: 'expired', label: 'Expired' },
    { id: 'soon', label: `Within ${settings.warningDays}d` },
    { id: '30days', label: 'Within 30d' },
  ];

  return (
    <div className="flex flex-col gap-gutter-xl">
      <header className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Expiring &amp; Shelf-Life Monitor
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Prioritized audit of expired stock and items approaching their shelf-life threshold.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap p-1 rounded bg-surface-card border border-outline-variant gap-1"
          role="tablist"
          aria-label="Expiry threshold filter"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                  active
                    ? 'bg-primary-tint text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Mobile Expiry Cards (< md) */}
      <section aria-label="Expiring Items Mobile" className="md:hidden flex flex-col gap-gutter-sm">
        {rows.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectItem(item.id)}
            className={`bg-surface-card border rounded-md p-gutter-lg flex flex-col gap-gutter-sm cursor-pointer ${
              item.id === selectedItemId ? 'border-primary bg-surface-selected' : 'border-outline-variant'
            }`}
          >
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">{item.name}</p>
                <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                  {item.category} · <span className="font-mono">{formatVolume(item.volumeValue, item.volumeUnit)}</span>
                </p>
              </div>
              <span className="font-mono text-mono-lg text-primary shrink-0">
                {formatPrice(item.price, settings.currency)}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <StatusBadge status={item.expiryInfo.status} />
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {item.expiryInfo.relativeText}
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onEditItem(item)}
                  className="px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-md"
                >
                  Update
                </button>
                <button
                  type="button"
                  onClick={() => onPrintSticker(item)}
                  aria-label="Print sticker"
                  className="w-8 h-7 rounded border border-outline-variant bg-surface-card text-on-surface-variant flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    print
                  </span>
                </button>
              </div>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="bg-surface-card border border-outline-variant rounded-md py-10 px-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[32px] text-on-fresh-bg" aria-hidden="true">
              verified
            </span>
            <p className="font-title text-title-md text-on-surface">
              All monitored inventory is within safe shelf life
            </p>
          </div>
        )}
      </section>

      <section
        aria-label="Expiring Items Table"
        className="hidden md:block bg-surface-card border border-outline-variant rounded-md overflow-hidden"
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-hover">
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Item Name</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Volume / Size</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Expiration Date</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Shelf-Life Status</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-right text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Price</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-right text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {rows.map((item) => {
                const isSelected = item.id === selectedItemId;
                return (
                  <tr
                    key={item.id}
                    aria-selected={isSelected}
                    onClick={() => onSelectItem(item.id)}
                    className={`cursor-pointer transition-colors duration-state-change ${
                      isSelected ? 'bg-surface-selected' : 'hover:bg-surface-hover'
                    }`}
                  >
                    <td className="px-gutter-md py-gutter-md">
                      <div className="flex flex-col">
                        <span
                          className={`font-title text-title-md ${
                            isSelected ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {item.name}
                        </span>
                        <span className="font-body text-label-md text-on-surface-variant">
                          {item.category} · <span className="font-mono">{item.barcode}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                        {formatVolume(item.volumeValue, item.volumeUnit)}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                        {item.expiryInfo.formattedDate}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <div className="flex items-center gap-gutter-sm">
                        <StatusBadge status={item.expiryInfo.status} />
                        <span className="font-mono text-mono-sm text-on-surface-variant">
                          {item.expiryInfo.relativeText}
                        </span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                      <span className="font-mono text-mono-lg text-on-surface tabular-nums">
                        {formatPrice(item.price, settings.currency)}
                      </span>
                    </td>
                    <td
                      className="px-gutter-md py-gutter-md text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintSticker(item)}
                          title="Print Barcode Sticker"
                          className="inline-flex items-center justify-center w-8 h-7 rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            print
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && (
          <div className="py-12 px-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[32px] text-on-fresh-bg" aria-hidden="true">
              verified
            </span>
            <p className="font-title text-title-md text-on-surface">
              All monitored inventory is within safe shelf life
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              No items currently match this expiration threshold.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
