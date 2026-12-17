import React from 'react';
import BarcodeSvg from './BarcodeSvg.jsx';

export default function StickerPreview({
  storeName,
  itemName,
  category,
  volumeText,
  priceText,
  expiryText,
  sku,
  barcode,
  showPrice = true,
  showExpiry = true,
}) {
  return (
    <div className="retail-sticker-preview w-full max-w-[330px] p-gutter-lg flex flex-col gap-gutter-sm">
      {/* Sticker Header */}
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-xs">
        <span className="font-label text-[10px] font-semibold tracking-[0.14em] uppercase text-on-surface-variant truncate">
          {storeName ? storeName.toUpperCase() : "RODELL'S STORE"}
        </span>
        <span className="font-mono text-mono-sm font-medium text-on-surface tabular-nums whitespace-nowrap">
          {volumeText || '—'}
        </span>
      </div>

      {/* Sticker Product & Price */}
      <div className="flex items-start justify-between gap-gutter-md">
        <div className="min-w-0">
          <p className="font-title text-title-md text-on-surface leading-snug break-words">
            {itemName || 'Item Name Preview'}
          </p>
          <p className="font-mono text-[11px] text-on-surface-variant uppercase mt-0.5">
            {category || 'CATEGORY'}
          </p>
        </div>
        {showPrice && (
          <p className="font-mono text-[19px] leading-6 font-bold text-primary tabular-nums shrink-0 whitespace-nowrap">
            {priceText}
          </p>
        )}
      </div>

      {/* Sticker SKU & Expiry Row */}
      <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant gap-gutter-sm">
        <span className="truncate">{sku || 'MRD-0000'}</span>
        {showExpiry && (
          <span className="whitespace-nowrap">
            {expiryText && expiryText !== '—' ? `EXP: ${expiryText.toUpperCase()}` : 'EXP: —'}
          </span>
        )}
      </div>

      {/* Sticker Scannable Barcode */}
      <div className="pt-gutter-xs flex flex-col items-center">
        <div className="barcode-svg-wrap w-full flex justify-center">
          <BarcodeSvg value={barcode || '8801043000000'} height={50} width={1.65} />
        </div>
        <p className="font-mono text-mono-sm font-semibold text-on-surface tracking-[0.18em] tabular-nums mt-1">
          {barcode || '8801043000000'}
        </p>
      </div>
    </div>
  );
}
