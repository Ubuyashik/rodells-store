import React from 'react';
import BarcodeSvg from './BarcodeSvg.jsx';
import StatusBadge from './StatusBadge.jsx';
import { formatPrice, formatVolume, getExpiryInfo } from '../data/store.js';

export default function ItemDetailDrawer({
  item,
  settings,
  onClose,
  onPrintSticker,
  onEditItem,
}) {
  if (!item) return null;

  const expiryInfo = getExpiryInfo(item.expiryDate, settings.warningDays);

  return (
    <>
      {/* Backdrop on mobile, tablet & smaller laptops (< xl) */}
      <div
        className="fixed inset-0 z-30 modal-backdrop xl:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Item Detail Drawer"
        className="fixed inset-y-0 right-0 z-40 w-full max-w-[360px] xl:static xl:z-auto xl:w-[340px] shrink-0 min-h-screen h-[100dvh] xl:h-screen xl:sticky xl:top-0 bg-surface-card border-l border-outline-variant flex flex-col justify-between drawer-elevation pt-safe"
      >
        <div className="p-gutter-xl flex flex-col gap-gutter-xl overflow-y-auto">
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-gutter-md pb-gutter-lg border-b border-outline-variant">
            <div className="flex flex-col gap-gutter-sm min-w-0">
              <span
                role="status"
                className="self-start inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-surface-subtle text-on-surface-subtle border border-outline-variant"
              >
                <span className="font-label text-label-sm">{item.category}</span>
              </span>
              <h2 className="font-headline text-title-lg text-on-surface text-balance">
                {item.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close item detail drawer"
              className="inline-flex items-center justify-center w-9 h-9 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Formal Specification Grid */}
          <section aria-label="Item Specifications" className="flex flex-col gap-gutter-md">
            <h3 className="font-label text-label-sm uppercase text-on-surface-variant">
              Specifications
            </h3>
            <dl className="grid grid-cols-2 gap-px bg-outline-variant border border-outline-variant rounded-md overflow-hidden">
              <div className="bg-surface-card p-gutter-md flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-md text-on-surface-variant">Volume / Size</dt>
                <dd className="font-mono text-mono-md text-on-surface tabular-nums">
                  {formatVolume(item.volumeValue, item.volumeUnit)}
                </dd>
              </div>
              <div className="bg-surface-card p-gutter-md flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-md text-on-surface-variant">Category</dt>
                <dd className="font-body text-body-sm text-on-surface">{item.category}</dd>
              </div>
              <div className="bg-surface-card p-gutter-md flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-md text-on-surface-variant">Retail Price</dt>
                <dd className="font-mono text-mono-lg text-on-surface tabular-nums">
                  {formatPrice(item.price, settings.currency)}
                </dd>
              </div>
              <div className="bg-surface-card p-gutter-md flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-md text-on-surface-variant">SKU / Code</dt>
                <dd className="font-mono text-mono-sm text-on-surface tabular-nums truncate">
                  {item.sku || '—'}
                </dd>
              </div>
              <div className="col-span-2 bg-surface-card p-gutter-md flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <dt className="font-label text-label-md text-on-surface-variant">
                    Expiration Date
                  </dt>
                  <dd className="font-mono text-mono-md text-on-surface tabular-nums">
                    {expiryInfo.formattedDate}
                  </dd>
                  <span className="font-label text-[11px] text-on-surface-variant">
                    {expiryInfo.relativeText}
                  </span>
                </div>
                <StatusBadge status={expiryInfo.status} />
              </div>
            </dl>

            {item.notes && (
              <div className="bg-surface-hover border border-outline-variant rounded p-gutter-md flex flex-col gap-1">
                <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                  Notes
                </span>
                <p className="font-body text-body-sm text-on-surface">{item.notes}</p>
              </div>
            )}
          </section>

          {/* Barcode Preview Card */}
          <section aria-label="Barcode Preview" className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-label text-label-sm uppercase text-on-surface-variant">
                Code-128 Barcode
              </h3>
              <span className="font-label text-label-md text-on-surface-variant">
                300 DPI Thermal
              </span>
            </div>

            <div className="bg-surface-card border border-outline-variant rounded-md p-gutter-lg flex flex-col items-center justify-center gap-gutter-md">
              <div className="barcode-svg-wrap w-full flex justify-center py-gutter-xs bg-surface-card">
                <BarcodeSvg
                  value={item.barcode}
                  height={56}
                  width={1.7}
                  className="w-full max-w-[232px]"
                />
              </div>
              <p className="font-mono text-mono-lg text-on-surface tracking-widest tabular-nums">
                {item.barcode}
              </p>
            </div>
          </section>
        </div>

        {/* Drawer Footer Actions */}
        <footer className="p-gutter-xl pb-safe xl:pb-gutter-xl border-t border-outline-variant bg-surface-hover flex flex-col gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => onPrintSticker(item)}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              print
            </span>
            <span className="font-label text-label-md">Print Barcode Sticker</span>
          </button>

          <button
            type="button"
            onClick={() => onEditItem(item)}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
          >
            <span className="font-label text-label-md">Edit Details</span>
          </button>
        </footer>
      </aside>
    </>
  );
}
