import React from 'react';
import BarcodeSvg from './BarcodeSvg.jsx';
import { formatDateDisplay, formatPrice, formatVolume } from '../data/store.js';

export default function PrintSheetPortal({ job, settings }) {
  if (!job || !job.item) return null;

  const { item, format, copies, showPrice, showExpiry } = job;
  const count = Math.max(1, Math.min(60, Number(copies) || 1));
  const storeTitle = (settings.storeName || "Rodell's Store").toUpperCase();
  const volumeText = formatVolume(item.volumeValue, item.volumeUnit);
  const priceText = formatPrice(item.price, settings.currency);
  const expiryText = formatDateDisplay(item.expiryDate);

  const cards = Array.from({ length: count }, (_, idx) => idx);

  return (
    <div className="print-only-sheet" aria-hidden="true">
      <div className={format === 'a4' ? 'print-grid-a4' : 'print-stack-thermal'}>
        {cards.map((index) => (
          <div key={index} className="print-label-card">
            <div className="print-label-top">
              <span>{storeTitle}</span>
              <span>{volumeText}</span>
            </div>
            <div className="print-label-mid">
              <div className="print-label-name">{item.name}</div>
              {showPrice && <div className="print-label-price">{priceText}</div>}
            </div>
            <div className="print-label-meta">
              <span>{(item.category || '').toUpperCase()}</span>
              {showExpiry && (
                <span>
                  {expiryText && expiryText !== '—' ? `EXP: ${expiryText.toUpperCase()}` : ''}
                </span>
              )}
            </div>
            <div className="print-label-barcode">
              <BarcodeSvg value={item.barcode} height={44} width={1.5} />
              <div className="print-label-code">{item.barcode}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
