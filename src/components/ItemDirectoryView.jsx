import React, { useMemo } from 'react';
import StatusBadge from './StatusBadge.jsx';
import {
  CATEGORIES,
  formatPrice,
  formatVolume,
  getExpiryInfo,
} from '../data/store.js';

export default function ItemDirectoryView({
  items,
  selectedItemId,
  onSelectItem,
  onAddNewItem,
  onOpenCameraLookup,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  labelsPrintedToday,
  settings,
}) {
  const enrichedItems = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        expiryInfo: getExpiryInfo(item.expiryDate, settings.warningDays),
      })),
    [items, settings.warningDays]
  );

  const stats = useMemo(() => {
    let expiringSoon = 0;
    let expired = 0;
    enrichedItems.forEach((item) => {
      if (item.expiryInfo.status === 'Expiring Soon') expiringSoon += 1;
      if (item.expiryInfo.status === 'Expired') expired += 1;
    });
    return {
      total: enrichedItems.length,
      expiringSoon,
      expired,
    };
  }, [enrichedItems]);

  const availableCategories = useMemo(() => {
    const set = new Set(CATEGORIES);
    items.forEach((it) => {
      if (it.category) set.add(it.category);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedItems.filter((item) => {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        String(item.barcode || '').toLowerCase().includes(q) ||
        String(item.sku || '').toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' || item.expiryInfo.status === statusFilter;
      return matchesQuery && matchesCat && matchesStatus;
    });
  }, [enrichedItems, searchQuery, categoryFilter, statusFilter]);

  const resetFilters = () => {
    onSearchChange('');
    onCategoryChange('all');
    onStatusChange('all');
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Store Item Directory
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Centralized retail pricing, shelf-life tracking, and Code-128 barcode registry.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNewItem}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-md">Add Item &amp; Generate Barcode</span>
        </button>
      </header>

      {/* Minimal 4-Card KPI Strip */}
      <section aria-label="Inventory Summary" className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article
          onClick={resetFilters}
          className="bg-surface-card text-on-surface-card border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full cursor-pointer hover:border-outline transition-colors duration-state-change"
        >
          <header className="flex items-start justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">
              Total Registered Items
            </h2>
            <span
              className="material-symbols-outlined text-title-lg text-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              inventory_2
            </span>
          </header>
          <div>
            <p className="font-display text-display-md text-on-surface tabular-nums">
              {stats.total}
            </p>
          </div>
        </article>

        <article className="bg-surface-card text-on-surface-card border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-start justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">
              Labels Printed Today
            </h2>
            <span
              className="material-symbols-outlined text-title-lg text-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              print
            </span>
          </header>
          <div>
            <p className="font-display text-display-md text-on-surface tabular-nums">
              {labelsPrintedToday}
            </p>
          </div>
        </article>

        <article
          onClick={() => onStatusChange(statusFilter === 'Expiring Soon' ? 'all' : 'Expiring Soon')}
          className={`bg-surface-card text-on-surface-card border rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full cursor-pointer transition-colors duration-state-change ${
            statusFilter === 'Expiring Soon'
              ? 'border-expiring-border ring-1 ring-expiring-border'
              : 'border-outline-variant hover:border-expiring-border'
          }`}
        >
          <header className="flex items-start justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">
              Expiring Within {settings.warningDays} Days
            </h2>
            <span
              className="material-symbols-outlined text-title-lg text-on-expiring-bg shrink-0"
              aria-hidden="true"
            >
              schedule
            </span>
          </header>
          <div>
            <p className="font-display text-display-md text-on-surface tabular-nums">
              {stats.expiringSoon}
            </p>
          </div>
        </article>

        <article
          onClick={() => onStatusChange(statusFilter === 'Expired' ? 'all' : 'Expired')}
          className={`bg-surface-card text-on-surface-card border rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm h-full cursor-pointer transition-colors duration-state-change ${
            statusFilter === 'Expired'
              ? 'border-expired-border ring-1 ring-expired-border'
              : 'border-outline-variant hover:border-expired-border'
          }`}
        >
          <header className="flex items-start justify-between gap-gutter-xs">
            <h2 className="font-label text-label-md text-on-surface-variant">
              Expired Items
            </h2>
            <span
              className="material-symbols-outlined text-title-lg text-on-expired-bg shrink-0"
              aria-hidden="true"
            >
              error_outline
            </span>
          </header>
          <div>
            <p className="font-display text-display-md text-on-surface tabular-nums">
              {stats.expired}
            </p>
          </div>
        </article>
      </section>

      {/* Search & Filter Bar */}
      <section aria-label="Search and Filters" className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-gutter-sm sm:gap-gutter-md">
        <div className="flex items-center gap-gutter-sm flex-1 min-w-0 sm:min-w-52">
          <label className="relative flex items-center flex-1 min-w-0">
            <span className="sr-only font-label text-label-md">Search inventory</span>
            <span
              className="material-symbols-outlined text-title-lg text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by item name, barcode, or category..."
              className="w-full pl-9 pr-3 py-gutter-sm bg-surface-card text-on-surface placeholder:text-on-surface-variant border border-outline-variant rounded font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change"
            />
          </label>

          {onOpenCameraLookup && (
            <button
              type="button"
              onClick={onOpenCameraLookup}
              title="Scan barcode with camera to find item"
              className="inline-flex items-center justify-center gap-1 px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-card text-primary hover:bg-primary-tint font-label text-label-md shrink-0 transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                photo_camera
              </span>
              <span className="hidden sm:inline">Scan</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-gutter-sm">
          <label htmlFor="category-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="category-filter"
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="bg-surface-card text-on-surface border border-outline-variant rounded pl-gutter-md pr-8 py-gutter-sm font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change"
          >
            <option value="all">All Categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label htmlFor="status-filter" className="sr-only">
            Filter by expiry status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="bg-surface-card text-on-surface border border-outline-variant rounded pl-gutter-md pr-8 py-gutter-sm font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change"
          >
            <option value="all">All Statuses</option>
            <option value="Fresh">Fresh</option>
            <option value="Expiring Soon">Expiring Soon</option>
            <option value="Expired">Expired</option>
          </select>
        </div>
      </section>

      {/* Mobile Touch Cards (< md) */}
      <section aria-label="Registered Store Items Mobile" className="md:hidden flex flex-col gap-gutter-sm">
        {filteredItems.map((item) => {
          const isSelected = item.id === selectedItemId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item.id)}
              className={`w-full text-left bg-surface-card border rounded-md p-gutter-lg flex flex-col gap-gutter-sm transition-colors duration-state-change ${
                isSelected ? 'border-primary bg-surface-selected' : 'border-outline-variant'
              }`}
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface leading-snug">
                    {item.name}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    {item.category} ·{' '}
                    <span className="font-mono">
                      {formatVolume(item.volumeValue, item.volumeUnit)}
                    </span>
                  </p>
                </div>
                <span className="font-mono text-title-lg font-semibold text-primary tabular-nums shrink-0">
                  {formatPrice(item.price, settings.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  Exp: {item.expiryInfo.formattedDate}
                </span>
                <StatusBadge status={item.expiryInfo.status} />
              </div>
            </button>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="bg-surface-card border border-outline-variant rounded-md py-10 px-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[32px] text-on-surface-variant" aria-hidden="true">
              inventory_2
            </span>
            <p className="font-title text-title-md text-on-surface">No matching items found</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-gutter-xs px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-md"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Desktop Formal Data Table (md+) */}
      <section
        aria-label="Registered Store Items"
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
                  <span className="font-label text-label-sm uppercase">Category</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Volume / Size</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-right text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Price</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Expiration Date</span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-on-surface-variant whitespace-nowrap">
                  <span className="font-label text-label-sm uppercase">Barcode ID</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredItems.map((item) => {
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
                      <span
                        className={`font-title text-title-md ${
                          isSelected ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {item.name}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <span
                        className={`font-body text-body-sm ${
                          isSelected ? 'text-on-surface' : 'text-on-surface-variant'
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                        {formatVolume(item.volumeValue, item.volumeUnit)}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                      <span className="font-mono text-mono-lg text-on-surface tabular-nums">
                        {formatPrice(item.price, settings.currency)}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <div className="flex items-center gap-gutter-sm whitespace-nowrap">
                        <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                          {item.expiryInfo.formattedDate}
                        </span>
                        <StatusBadge status={item.expiryInfo.status} />
                      </div>
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          isSelected ? 'text-on-surface' : 'text-on-surface-variant'
                        }`}
                      >
                        {item.barcode}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredItems.length === 0 && (
          <div className="py-12 px-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[32px] text-on-surface-variant" aria-hidden="true">
              inventory_2
            </span>
            <p className="font-title text-title-md text-on-surface">No matching items found</p>
            <p className="font-body text-body-sm text-on-surface-variant max-w-sm">
              Adjust your search filters or register a new item in the Barcode Generator.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-gutter-xs px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface font-label text-label-md hover:bg-surface-subtle transition-colors duration-state-change"
            >
              Reset Filters
            </button>
          </div>
        )}

        <div className="px-gutter-md py-gutter-sm border-t border-outline-variant bg-surface-hover flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant">
            Showing {filteredItems.length} of {items.length} registered items
          </span>
          <span className="font-label text-label-md text-on-surface-variant">
            Click any row to inspect &amp; print barcode
          </span>
        </div>
      </section>
    </div>
  );
}
