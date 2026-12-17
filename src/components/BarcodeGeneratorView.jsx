import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import StickerPreview from './StickerPreview.jsx';
import StatusBadge from './StatusBadge.jsx';
import CameraScannerModal from './CameraScannerModal.jsx';
import useHardwareScanner from '../hooks/useHardwareScanner.js';
import {
  CATEGORIES,
  UNITS,
  addDaysIso,
  formatPrice,
  formatVolume,
  generateBarcodeId,
  generateSku,
  getExpiryInfo,
} from '../data/store.js';
import { downloadStickerSvg } from '../utils/barcode.js';

function createEmptyDraft(items) {
  return {
    id: '',
    name: '',
    category: 'Beverages',
    volumeValue: '500',
    volumeUnit: 'mL',
    price: '',
    expiryDate: addDaysIso(180),
    sku: generateSku('Beverages', items),
    barcode: generateBarcodeId(items),
    notes: '',
  };
}

export default function BarcodeGeneratorView({
  editingItem,
  items,
  settings,
  onSaveItem,
  onDeleteItem,
  onCancelEdit,
  onLoadExistingItem,
  onBackToDirectory,
  onPrintStickers,
}) {
  const [form, setForm] = useState(() =>
    editingItem
      ? {
          id: editingItem.id,
          name: editingItem.name,
          category: editingItem.category,
          volumeValue: String(editingItem.volumeValue),
          volumeUnit: editingItem.volumeUnit,
          price: Number(editingItem.price).toFixed(2),
          expiryDate: editingItem.expiryDate || '',
          sku: editingItem.sku || '',
          barcode: editingItem.barcode || '',
          notes: editingItem.notes || '',
        }
      : createEmptyDraft(items)
  );

  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [printFormat, setPrintFormat] = useState('thermal');
  const [copies, setCopies] = useState(6);
  const [showPrice, setShowPrice] = useState(true);
  const [showExpiry, setShowExpiry] = useState(true);
  const [scanBarcodeOpen, setScanBarcodeOpen] = useState(false);
  const [barcodeSource, setBarcodeSource] = useState(editingItem ? 'registered' : 'generated');
  const nameInputRef = useRef(null);

  useEffect(() => {
    setErrorMsg('');
    if (editingItem) {
      setBarcodeSource('registered');
      setForm({
        id: editingItem.id,
        name: editingItem.name,
        category: editingItem.category,
        volumeValue: String(editingItem.volumeValue),
        volumeUnit: editingItem.volumeUnit,
        price: Number(editingItem.price).toFixed(2),
        expiryDate: editingItem.expiryDate || '',
        sku: editingItem.sku || '',
        barcode: editingItem.barcode || '',
        notes: editingItem.notes || '',
      });
    } else {
      setBarcodeSource('generated');
      setForm(createEmptyDraft(items));
    }
  }, [editingItem]);

  const applyScannedBarcode = useCallback((code, sourceLabel) => {
    const clean = String(code || '').trim();
    if (!clean) return;
    setErrorMsg('');
    setBarcodeSource(sourceLabel);
    setForm((prev) => ({ ...prev, barcode: clean }));
    if (!form.name.trim()) {
      nameInputRef.current?.focus();
    }
  }, [form.name]);

  // Global USB / Bluetooth barcode scanner auto-capture on the Add Item screen
  useHardwareScanner({
    enabled: !scanBarcodeOpen,
    onScan: (code) => applyScannedBarcode(code, 'usb'),
  });

  const matchingExistingItem = useMemo(() => {
    const clean = String(form.barcode || '').trim().toLowerCase();
    if (!clean) return null;
    return (
      items.find(
        (it) =>
          it.id !== form.id &&
          String(it.barcode || '').trim().toLowerCase() === clean
      ) || null
    );
  }, [form.barcode, form.id, items]);

  const isEditing = Boolean(form.id);

  const expiryPreview = useMemo(
    () => (form.expiryDate ? getExpiryInfo(form.expiryDate, settings.warningDays) : null),
    [form.expiryDate, settings.warningDays]
  );

  const isComplete = useMemo(() => {
    return (
      form.name.trim().length > 0 &&
      Number(form.volumeValue) > 0 &&
      form.price !== '' &&
      !Number.isNaN(Number(form.price)) &&
      Number(form.price) >= 0 &&
      form.expiryDate.trim().length > 0 &&
      form.barcode.trim().length > 0
    );
  }, [form]);

  const updateField = (key, value) => {
    setErrorMsg('');
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCategoryChange = (newCat) => {
    setErrorMsg('');
    setForm((prev) => ({
      ...prev,
      category: newCat,
      sku: isEditing ? prev.sku : generateSku(newCat, items),
    }));
  };

  const handleClear = () => {
    setErrorMsg('');
    if (isEditing) {
      onCancelEdit();
    } else {
      setForm(createEmptyDraft(items));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrorMsg('Please enter the item name.');
      return;
    }
    if (!(Number(form.volumeValue) > 0)) {
      setErrorMsg('Please enter a valid volume, weight, or quantity greater than 0.');
      return;
    }
    if (form.price === '' || Number.isNaN(Number(form.price)) || Number(form.price) < 0) {
      setErrorMsg('Please enter a valid retail price.');
      return;
    }
    if (!form.expiryDate) {
      setErrorMsg('Please select an expiration date for this item.');
      return;
    }
    if (!form.barcode.trim()) {
      setErrorMsg('Please enter or generate a barcode ID.');
      return;
    }

    const duplicate = items.find(
      (it) =>
        it.id !== form.id &&
        String(it.barcode).trim().toLowerCase() === form.barcode.trim().toLowerCase()
    );
    if (duplicate) {
      setErrorMsg(`Barcode ${form.barcode.trim()} is already assigned to "${duplicate.name}".`);
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const saved = await onSaveItem({
        id: form.id || undefined,
        name: form.name.trim(),
        category: form.category,
        volumeValue: Number(form.volumeValue),
        volumeUnit: form.volumeUnit,
        price: Number(form.price),
        expiryDate: form.expiryDate,
        sku: form.sku.trim() || generateSku(form.category, items),
        barcode: form.barcode.trim(),
        notes: form.notes.trim(),
      });

      if (saved) {
        setForm({
          id: saved.id,
          name: saved.name,
          category: saved.category,
          volumeValue: String(saved.volumeValue),
          volumeUnit: saved.volumeUnit,
          price: Number(saved.price).toFixed(2),
          expiryDate: saved.expiryDate,
          sku: saved.sku,
          barcode: saved.barcode,
          notes: saved.notes,
        });
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to save item to MongoDB.');
    } finally {
      setSaving(false);
    }
  };

  const buildStickerPayload = () => ({
    name: form.name.trim() || 'Unnamed Item',
    category: form.category,
    volumeValue: Number(form.volumeValue) || 0,
    volumeUnit: form.volumeUnit,
    price: Number(form.price) || 0,
    expiryDate: form.expiryDate,
    sku: form.sku.trim() || 'MRD-0000',
    barcode: form.barcode.trim() || '8801043000000',
  });

  const handlePrintNow = () => {
    if (!isComplete) {
      setErrorMsg('Complete all required item specifications before printing stickers.');
      return;
    }
    onPrintStickers({
      item: buildStickerPayload(),
      format: printFormat,
      copies: Math.max(1, Math.min(60, Number(copies) || 1)),
      showPrice,
      showExpiry,
    });
  };

  const handleDownloadSvg = () => {
    const payload = buildStickerPayload();
    downloadStickerSvg({
      storeName: settings.storeName || "Rodell's Store",
      itemName: payload.name,
      category: payload.category,
      volume: formatVolume(payload.volumeValue, payload.volumeUnit),
      priceText: formatPrice(payload.price, settings.currency),
      expiryText: expiryPreview ? expiryPreview.formattedDate : '',
      barcode: payload.barcode,
      showPrice,
      showExpiry,
    });
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-on-surface">
              {isEditing ? 'Edit Item & Barcode Studio' : 'Add Item & Barcode Generator'}
            </h1>
            {isEditing && (
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-primary-tint text-primary border border-outline-variant font-label text-label-sm">
                Editing Registered Item
              </span>
            )}
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Complete all product attributes to generate a scannable Code-128 barcode and print retail shelf stickers.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToDirectory}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle transition-colors duration-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            arrow_back
          </span>
          <span className="font-label text-label-md">Back to Directory</span>
        </button>
      </header>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Specification Form */}
        <section
          aria-label="Item Specification Form"
          className="lg:col-span-7 bg-surface-card border border-outline-variant rounded-md overflow-hidden"
        >
          <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant bg-surface-hover flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-md text-on-surface">Item Specifications</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Required fields populate both the retail sticker and customer price checker.
              </p>
            </div>
            <span className="material-symbols-outlined text-title-lg text-on-surface-variant" aria-hidden="true">
              edit_note
            </span>
          </div>

          <form onSubmit={handleSubmit} className="p-gutter-xl flex flex-col gap-gutter-lg" noValidate>
            {/* Item Name */}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="form-name" className="font-label text-label-md text-on-surface">
                Item Name <span className="text-on-expired-bg">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="form-name"
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g., Sparkling Mineral Water"
                className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Category & SKU */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="form-category" className="font-label text-label-md text-on-surface">
                  Kind / Category <span className="text-on-expired-bg">*</span>
                </label>
                <select
                  id="form-category"
                  value={form.category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="form-sku" className="font-label text-label-md text-on-surface">
                  SKU / Internal Code
                </label>
                <div className="flex gap-gutter-xs">
                  <input
                    id="form-sku"
                    type="text"
                    value={form.sku}
                    onChange={(e) => updateField('sku', e.target.value)}
                    placeholder="MRD-BEV-0419"
                    className="flex-1 min-w-0 px-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-sm border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('sku', generateSku(form.category, items))}
                    title="Auto-generate SKU"
                    className="px-gutter-sm py-gutter-sm rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      refresh
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Volume/Size & Retail Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="form-volume-val" className="font-label text-label-md text-on-surface">
                  Volume / Weight / Qty <span className="text-on-expired-bg">*</span>
                </label>
                <div className="flex">
                  <input
                    id="form-volume-val"
                    type="number"
                    step="any"
                    min="0.01"
                    value={form.volumeValue}
                    onChange={(e) => updateField('volumeValue', e.target.value)}
                    placeholder="500"
                    className="flex-1 min-w-0 px-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-md border border-outline-variant rounded-l focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary focus:z-10"
                  />
                  <select
                    aria-label="Measurement unit"
                    value={form.volumeUnit}
                    onChange={(e) => updateField('volumeUnit', e.target.value)}
                    className="w-24 px-gutter-sm py-gutter-sm bg-surface-subtle text-on-surface font-mono text-mono-sm border border-l-0 border-outline-variant rounded-r focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="form-price" className="font-label text-label-md text-on-surface">
                  Retail Price <span className="text-on-expired-bg">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 font-mono text-mono-md text-on-surface-variant pointer-events-none">
                    {settings.currency}
                  </span>
                  <input
                    id="form-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) => updateField('price', e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-7 pr-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-md tabular-nums border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            {/* Expiration Date */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <label htmlFor="form-expiry" className="font-label text-label-md text-on-surface">
                  Expiration Date <span className="text-on-expired-bg">*</span>
                </label>
                {expiryPreview && (
                  <span className="font-label text-[11px] text-on-surface-variant">
                    {expiryPreview.status}
                  </span>
                )}
              </div>
              <input
                id="form-expiry"
                type="date"
                value={form.expiryDate}
                onChange={(e) => updateField('expiryDate', e.target.value)}
                className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-sm border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Barcode Assignment Box (Auto-Generate, USB Scanner, Camera Scanner, or Manual) */}
            <div className="bg-surface-hover border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <label htmlFor="form-barcode" className="font-label text-label-md text-on-surface">
                  Barcode ID (Code-128 / Product Barcode) <span className="text-on-expired-bg">*</span>
                </label>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {barcodeSource === 'usb' && 'Captured via USB Scanner'}
                  {barcodeSource === 'camera' && 'Captured via Camera'}
                  {barcodeSource === 'generated' && 'Auto-Generated Store Code'}
                  {barcodeSource === 'manual' && 'Manual Entry'}
                  {barcodeSource === 'registered' && 'Registered Barcode'}
                </span>
              </div>

              <input
                id="form-barcode"
                type="text"
                value={form.barcode}
                onChange={(e) => {
                  setBarcodeSource('manual');
                  updateField('barcode', e.target.value);
                }}
                onKeyDown={(e) => {
                  // Prevent USB barcode scanner Enter suffix from submitting an incomplete form
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setBarcodeSource('usb');
                    if (!form.name.trim()) {
                      nameInputRef.current?.focus();
                    }
                  }
                }}
                placeholder="Scan with USB scanner, use Camera, type manually, or generate..."
                className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface font-mono text-mono-md tracking-wider border border-outline-variant rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    setBarcodeSource('generated');
                    updateField('barcode', generateBarcodeId(items));
                  }}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    autorenew
                  </span>
                  <span>Generate Store Barcode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setScanBarcodeOpen(true)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-primary/30 bg-surface-card text-primary hover:bg-primary-tint font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>Scan with Camera</span>
                </button>
              </div>

              <p className="font-body text-[12px] text-on-surface-variant">
                Have a USB barcode scanner? Simply scan the product anytime on this page to fill the Barcode ID automatically.
              </p>

              {matchingExistingItem && (
                <div className="mt-gutter-xs px-gutter-md py-gutter-sm rounded bg-expiring-bg border border-expiring-border text-on-expiring-bg flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm">
                    Already assigned to <strong>{matchingExistingItem.name}</strong>.
                  </span>
                  {onLoadExistingItem && (
                    <button
                      type="button"
                      onClick={() => onLoadExistingItem(matchingExistingItem)}
                      className="px-gutter-sm py-gutter-xs rounded bg-surface-card border border-expiring-border text-on-expiring-bg hover:bg-surface-hover font-label text-label-sm"
                    >
                      Load Item to Edit
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Optional Notes */}
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="form-notes" className="font-label text-label-md text-on-surface">
                Storage / Item Notes{' '}
                <span className="text-on-surface-variant font-normal">(Optional)</span>
              </label>
              <input
                id="form-notes"
                type="text"
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="e.g., Keep refrigerated at 2–4°C or aisle shelf reference"
                className="w-full px-gutter-md py-gutter-sm bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="px-gutter-md py-gutter-sm rounded bg-expired-bg border border-expired-border text-on-expired-bg font-body text-body-sm flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                  error_outline
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Form Actions */}
            <div className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-gutter-md py-gutter-sm rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
                >
                  {isEditing ? 'New Blank Item' : 'Clear Form'}
                </button>

                {isEditing && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(form.id)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-expired-bg text-on-expired-bg border border-expired-border hover:opacity-90 font-label text-label-md transition-opacity duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      delete
                    </span>
                    <span>Delete Item</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  check
                </span>
                <span>
                  {saving
                    ? 'Saving...'
                    : isEditing
                    ? 'Save Item Changes'
                    : 'Save Item to Catalog'}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Live Sticker Label Preview & Print Controls */}
        <section
          aria-label="Sticker Label Preview"
          className="lg:col-span-5 bg-surface-card border border-outline-variant rounded-md overflow-hidden flex flex-col"
        >
          <div className="px-gutter-xl py-gutter-lg border-b border-outline-variant bg-surface-hover flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-on-surface">Sticker Label Preview</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                Live 300 DPI adhesive shelf tag layout
              </p>
            </div>
            {isComplete ? (
              <StatusBadge status="Fresh" label="Ready to Print" />
            ) : (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-subtle text-on-surface-variant border border-outline-variant font-label text-label-sm whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-outline" aria-hidden="true" />
                <span>Incomplete</span>
              </span>
            )}
          </div>

          {/* Architectural Dot-Grid Stage */}
          <div className="sticker-stage p-gutter-xl flex items-center justify-center border-b border-outline-variant min-h-[252px]">
            <StickerPreview
              storeName={settings.storeName}
              itemName={form.name.trim() || 'Item Name Preview'}
              category={form.category}
              volumeText={formatVolume(form.volumeValue, form.volumeUnit)}
              priceText={formatPrice(form.price || 0, settings.currency)}
              expiryText={expiryPreview ? expiryPreview.formattedDate : '—'}
              sku={form.sku}
              barcode={form.barcode}
              showPrice={showPrice}
              showExpiry={showExpiry}
            />
          </div>

          {/* Print Controls */}
          <div className="p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                Label Print Format
              </span>
              <div
                className="grid grid-cols-2 p-1 rounded bg-surface-subtle border border-outline-variant gap-1"
                role="radiogroup"
                aria-label="Label print format"
              >
                <button
                  type="button"
                  onClick={() => setPrintFormat('thermal')}
                  className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                    printFormat === 'thermal'
                      ? 'bg-surface-card text-primary border border-outline-variant'
                      : 'text-on-surface-variant border border-transparent hover:text-on-surface'
                  }`}
                >
                  Thermal 50×30mm
                </button>
                <button
                  type="button"
                  onClick={() => setPrintFormat('a4')}
                  className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                    printFormat === 'a4'
                      ? 'bg-surface-card text-primary border border-outline-variant'
                      : 'text-on-surface-variant border border-transparent hover:text-on-surface'
                  }`}
                >
                  A4 Sheet Grid
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-label text-label-md text-on-surface-variant">
                Sticker Copies
              </span>
              <div className="inline-flex items-center border border-outline-variant rounded bg-surface-card">
                <button
                  type="button"
                  onClick={() => setCopies((c) => Math.max(1, c - 1))}
                  aria-label="Decrease copies"
                  className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors duration-state-change"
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
                  aria-label="Increase copies"
                  className="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors duration-state-change"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-xs pt-gutter-xs">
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

            <div className="pt-gutter-sm flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={handlePrintNow}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  print
                </span>
                <span>Print Barcode Stickers</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-surface-card text-on-surface border border-outline-variant hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  download
                </span>
                <span>Download Sticker SVG</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <CameraScannerModal
        open={scanBarcodeOpen}
        title="Scan Existing Product Barcode"
        subtitle="Capture an existing manufacturer barcode to fill the Barcode ID automatically."
        onDetected={(code) => {
          applyScannedBarcode(code, 'camera');
          setScanBarcodeOpen(false);
        }}
        onClose={() => setScanBarcodeOpen(false)}
      />
    </div>
  );
}
