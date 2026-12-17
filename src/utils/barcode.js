import JsBarcode from 'jsbarcode';

/**
 * Renders a scannable ISO/IEC 15417 Code-128 SVG into the provided SVG element.
 */
export function renderBarcodeToSvg(svgEl, code, options = {}) {
  if (!svgEl) return;
  const value = String(code || '').trim() || '8801043000000';
  const height = options.height ?? 56;
  const width = options.width ?? 1.75;

  try {
    JsBarcode(svgEl, value, {
      format: 'CODE128',
      lineColor: '#111827',
      background: '#FFFFFF',
      width,
      height,
      margin: 6,
      displayValue: false,
    });
    svgEl.removeAttribute('style');
  } catch {
    JsBarcode(svgEl, '8801043000000', {
      format: 'CODE128',
      lineColor: '#111827',
      background: '#FFFFFF',
      width,
      height,
      margin: 6,
      displayValue: false,
    });
    svgEl.removeAttribute('style');
  }
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Exports a crisp, standalone printable retail sticker SVG file.
 */
export function downloadStickerSvg({
  storeName = "RODELL'S STORE",
  itemName = 'Unnamed Item',
  volume = '',
  priceText = '',
  expiryText = '',
  category = '',
  barcode = '8801043000000',
  showPrice = true,
  showExpiry = true,
}) {
  const tempSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  renderBarcodeToSvg(tempSvg, barcode, { height: 52, width: 1.75 });
  const innerBarcode = tempSvg.innerHTML;
  const vb = tempSvg.getAttribute('viewBox') || '0 0 240 64';

  const stickerW = 360;
  const stickerH = 220;
  const expLine = showExpiry && expiryText ? `EXP: ${expiryText.toUpperCase()}` : '';

  const svgDoc = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${stickerW}" height="${stickerH}" viewBox="0 0 ${stickerW} ${stickerH}">`,
    `  <rect x="0.5" y="0.5" width="${stickerW - 1}" height="${stickerH - 1}" rx="8" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="1"/>`,
    `  <text x="20" y="28" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600" letter-spacing="1.6" fill="#6B7280">${escapeXml(storeName.toUpperCase())}</text>`,
    `  <text x="340" y="28" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" font-weight="500" fill="#374151">${escapeXml(volume)}</text>`,
    `  <line x1="20" y1="38" x2="340" y2="38" stroke="#E5E7EB" stroke-width="1"/>`,
    `  <text x="20" y="64" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600" fill="#111827">${escapeXml(itemName.slice(0, 26))}</text>`,
    showPrice && priceText
      ? `  <text x="340" y="66" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="18" font-weight="700" fill="#0F2942">${escapeXml(priceText)}</text>`
      : '',
    `  <text x="20" y="84" font-family="JetBrains Mono, monospace" font-size="10" fill="#6B7280">${escapeXml(category.toUpperCase())}</text>`,
    expLine
      ? `  <text x="340" y="84" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#6B7280">${escapeXml(expLine)}</text>`
      : '',
    `  <svg x="30" y="98" width="300" height="74" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">${innerBarcode}</svg>`,
    `  <text x="180" y="196" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="600" letter-spacing="2.4" fill="#111827">${escapeXml(barcode)}</text>`,
    '</svg>',
  ]
    .filter(Boolean)
    .join('\n');

  const blob = new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rodells-store-label-${String(barcode).replace(/[^a-zA-Z0-9_-]/g, '')}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
