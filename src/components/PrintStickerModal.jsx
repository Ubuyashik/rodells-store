import React, { useState } from 'react';
import StickerPreview from './StickerPreview.jsx';
import { formatDateDisplay, formatPrice, formatVolume } from '../data/store.js';
import { downloadStickerSvg } from '../utils/barcode.js';

export default function PrintStickerModal({
  item,
  settings,
  onClose,
  onConfirmPrint,
}) {
  const [format, setFormat] = useState('thermal');
  const [copies, setCopies] = useState(6);
  const [showPrice, setShowPrice] = useState(true);
  const [showExpiry, setShowExpiry] = useState(true);

  if (!item) return null;

  const formattedExpiry = formatDateDisplay(item.expiryDate);
  const formattedVolume = formatVolume(item.volumeValue, item.volumeUnit);
  const formattedPrice = formatPrice(item.price, settings.currency);

  const handlePrint = () => {
    onConfirmPrint({
      item,
      format,
      copies: Math.max(1, Math.min(60, Number(copies) || 1)),
      showPrice,
      showExpiry,
    });
    onClose();
  };

  const handleDownload = () => {
    downloadStickerSvg({
      storeName: settings.storeName || "Rodell's Store",
      itemName: item.name,
      category: item.category,
      volume: formattedVolume,
      priceText: formattedPrice,
      expiryText: formattedExpiry,
      barcode: item.barcode,
      showPrice,
      showExpiry,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-gutter-lg"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface-card border border-outline-variant rounded-lg shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant flex items-center justify-between">
          <div>
            <h2 id="print-modal-title" className="font-headline text-title-lg text-on-surface">
              Print Barcode Sticker
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Configure label stock and quantity before printing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print dialog"
            className="w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Preview Stage */}
        <div className="sticker-stage p-gutter-xl flex items-center justify-center border-b border-outline-variant">
          <StickerPreview
            storeName={settings.storeName}
            itemName={item.name}
            category={item.category}
            volumeText={formattedVolume}
            priceText={formattedPrice}
            expiryText={formattedExpiry}
            sku={item.sku}
            barcode={item.barcode}
            showPrice={showPrice}
            showExpiry={showExpiry}
          />
        </div>

        {/* Configuration */}
        <div className="p-gutter-xl flex flex-col gap-gutter-md">
          <div className="grid grid-cols-2 p-1 rounded bg-surface-subtle border border-outline-variant gap-1">
            <button
              type="button"
              onClick={() => setFormat('thermal')}
              className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                format === 'thermal'
                  ? 'bg-surface-card text-primary border border-outline-variant'
                  : 'text-on-surface-variant border border-transparent hover:text-on-surface'
              }`}
            >
              Thermal 50×30mm
            </button>
            <button
              type="button"
              onClick={() => setFormat('a4')}
              className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                format === 'a4'
                  ? 'bg-surface-card text-primary border border-outline-variant'
                  : 'text-on-surface-variant border border-transparent hover:text-on-surface'
              }`}
            >
              A4 Sheet Grid
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              Number of Copies
            </span>
            <div className="inline-flex items-center border border-outline-variant rounded bg-surface-card">
              <button
                type="button"
                onClick={() => setCopies((c) => Math.max(1, c - 1))}
                className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={60}
                value={copies}
                onChange={(e) =>
                  setCopies(Math.max(1, Math.min(60, parseInt(e.target.value, 10) || 1)))
                }
                className="w-12 h-8 text-center border-0 border-x border-outline-variant font-mono text-mono-md text-on-surface tabular-nums focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setCopies((c) => Math.min(60, c + 1))}
                className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center gap-gutter-lg">
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={showPrice}
                onChange={(e) => setShowPrice(e.target.checked)}
                className="rounded-sm border-outline text-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface">Show Price</span>
            </label>
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={showExpiry}
                onChange={(e) => setShowExpiry(e.target.checked)}
                className="rounded-sm border-outline text-primary focus:ring-primary"
              />
              <span className="font-body text-body-sm text-on-surface">Show Expiry Date</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-gutter-xl py-gutter-lg border-t border-outline-variant bg-surface-hover flex flex-wrap items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              download
            </span>
            <span>Download SVG</span>
          </button>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-gutter-sm rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                print
              </span>
              <span>Print Stickers</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
