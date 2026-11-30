'use client';

import React, { useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import type { CatalogProductDTO } from '@/lib/catalog';
import { dtoToStoreProduct } from './ProductDetailClient';
import ProductCard from './ProductCard';
import CatalogToolbar from './CatalogToolbar';
import { useStore } from '@/context/StoreContext';
import { RotateCcw, Search, X } from 'lucide-react';

interface Facets {
  brands: string[];
  subCategories: string[];
  fabrics: string[];
  colors: string[];
  sizes: string[];
  genders: string[];
  seasons: string[];
}

interface DatabaseCatalogViewProps {
  items: CatalogProductDTO[];
  total: number;
  page: number;
  totalPages: number;
  facets: Facets;
  activeFilters: {
    subCategory?: string;
    brandName?: string;
    fabric?: string;
    color?: string;
    size?: string;
    gender?: string;
    season?: string;
    inStockOnly?: boolean;
    maxPrice?: number;
    search?: string;
    sortBy?: string;
  };
}

export default function DatabaseCatalogView({
  items,
  total,
  page,
  totalPages,
  facets,
  activeFilters,
}: DatabaseCatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { formatPrice } = useStore();

  const [gridCols, setGridCols] = useState(4);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(activeFilters.search || '');

  const updateQueryParam = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === '' || v === 'All') {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    }
    if (!('page' in updates)) {
      params.delete('page');
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const resetAllFilters = () => {
    setSearchInput('');
    router.push(pathname, { scroll: false });
  };

  const hasActiveFilters = Boolean(
    activeFilters.subCategory ||
      activeFilters.brandName ||
      activeFilters.fabric ||
      activeFilters.color ||
      activeFilters.size ||
      activeFilters.gender ||
      activeFilters.season ||
      activeFilters.inStockOnly ||
      activeFilters.maxPrice ||
      activeFilters.search
  );

  const gridColsClass =
    gridCols === 2
      ? 'grid-cols-2'
      : gridCols === 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  const renderFilterControls = (isMobile = false) => (
    <aside
      className={`text-xs text-gray-800 space-y-5 ${
        isMobile ? 'w-full' : 'w-full lg:w-64 flex-shrink-0'
      }`}
      data-purpose="filters-sidebar"
    >
      <div className="flex items-center justify-between pb-3 border-b border-gray-200">
        <h3 className="font-bold text-sm tracking-wider uppercase text-gray-900">
          Filters
        </h3>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="flex items-center gap-1 text-[11px] font-semibold text-[#e00078] hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(false)}
              className="p-1 text-gray-500"
              aria-label="Close filters"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Search within Collection */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateQueryParam({ search: searchInput.trim() || null });
        }}
        className="relative"
      >
        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search collection..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full text-xs pl-8 pr-3 py-2 border border-gray-300 rounded focus:border-[#e00078] focus:ring-0"
        />
      </form>

      {/* Availability Filter */}
      <label className="flex items-center justify-between py-2 border-b border-gray-100 cursor-pointer">
        <span className="font-bold text-gray-900 uppercase tracking-wider text-[11px]">
          In Stock Only
        </span>
        <input
          type="checkbox"
          checked={Boolean(activeFilters.inStockOnly)}
          onChange={(e) => updateQueryParam({ inStock: e.target.checked ? '1' : null })}
          className="w-4 h-4 text-[#e00078] rounded focus:ring-0"
        />
      </label>

      {/* Max Price Slider */}
      <div className="border-b border-gray-100 pb-4">
        <div className="flex justify-between font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-2">
          <span>Max Price</span>
          <span className="text-[#e00078]">{formatPrice(activeFilters.maxPrice ?? 200)}</span>
        </div>
        <input
          type="range"
          min="25"
          max="200"
          step="5"
          value={activeFilters.maxPrice ?? 200}
          onChange={(e) =>
            updateQueryParam({ maxPrice: Number(e.target.value) < 200 ? e.target.value : null })
          }
          className="w-full accent-[#e00078] cursor-pointer"
        />
      </div>

      {/* Category / Subcategory */}
      {facets.subCategories.length > 0 && (
        <FilterSelectGroup
          label="Category"
          options={facets.subCategories}
          selected={activeFilters.subCategory}
          onChange={(val) => updateQueryParam({ subCategory: val })}
        />
      )}

      {/* Brand */}
      {facets.brands.length > 0 && (
        <FilterSelectGroup
          label="Designer Brand"
          options={facets.brands}
          selected={activeFilters.brandName}
          onChange={(val) => updateQueryParam({ brand: val })}
        />
      )}

      {/* Fabric */}
      {facets.fabrics.length > 0 && (
        <FilterSelectGroup
          label="Fabric"
          options={facets.fabrics}
          selected={activeFilters.fabric}
          onChange={(val) => updateQueryParam({ fabric: val })}
        />
      )}

      {/* Gender */}
      {facets.genders.length > 0 && (
        <FilterSelectGroup
          label="Gender"
          options={facets.genders}
          selected={activeFilters.gender}
          onChange={(val) => updateQueryParam({ gender: val })}
        />
      )}

      {/* Season */}
      {facets.seasons.length > 0 && (
        <FilterSelectGroup
          label="Season"
          options={facets.seasons}
          selected={activeFilters.season}
          onChange={(val) => updateQueryParam({ season: val })}
        />
      )}

      {/* Color */}
      {facets.colors.length > 0 && (
        <FilterSelectGroup
          label="Color"
          options={facets.colors}
          selected={activeFilters.color}
          onChange={(val) => updateQueryParam({ color: val })}
        />
      )}

      {/* Size */}
      {facets.sizes.length > 0 && (
        <div className="border-b border-gray-100 pb-4">
          <h4 className="font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-2">
            Size
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {facets.sizes.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() =>
                  updateQueryParam({ size: activeFilters.size === sz ? null : sz })
                }
                className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition ${
                  activeFilters.size === sz
                    ? 'border-[#e00078] bg-[#e00078] text-white'
                    : 'border-gray-200 hover:border-gray-400 text-gray-700'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
      <CatalogToolbar
        totalCount={total}
        filteredCount={items.length}
        sortBy={activeFilters.sortBy || 'featured'}
        setSortBy={(sort) => updateQueryParam({ sort })}
        gridCols={gridCols}
        setGridCols={setGridCols}
        onToggleFilter={() => setIsMobileFilterOpen(true)}
      />

      <div className="py-6 pb-16 flex gap-8">
        <div className="hidden lg:block">{renderFilterControls(false)}</div>

        <div className="flex-1 min-w-0">
          {items.length === 0 ? (
            <div className="text-center py-20 bg-gray-50 rounded-lg p-8">
              <p className="text-base font-bold text-gray-800">
                No matching designer outfits found
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Try clearing some filters or adjusting your price range.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-4 bg-[#e00078] text-white text-xs font-bold py-2 px-5 rounded uppercase tracking-wider"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className={`grid ${gridColsClass} gap-4 sm:gap-6`}>
              {items.map((dto) => (
                <ProductCard key={dto.id} product={dtoToStoreProduct(dto)} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center space-x-2 text-xs font-medium text-gray-700">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateQueryParam({ page: String(page - 1) })}
                className="px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => updateQueryParam({ page: String(pNum) })}
                  className={`px-3 py-1.5 rounded transition ${
                    pNum === page
                      ? 'bg-[#e00078] text-white font-bold'
                      : 'border border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateQueryParam({ page: String(page + 1) })}
                className="px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {isMobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Collection Filters"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto z-10">
            {renderFilterControls(true)}
          </div>
        </div>
      )}
    </div>
  );
}

function FilterSelectGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected?: string;
  onChange: (val: string | null) => void;
}) {
  return (
    <div className="border-b border-gray-100 pb-4">
      <h4 className="font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-2">
        {label}
      </h4>
      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
        <label className="flex items-center justify-between text-gray-600 hover:text-black cursor-pointer py-0.5">
          <span className={!selected ? 'font-bold text-[#e00078]' : ''}>All</span>
          <input
            type="radio"
            name={label}
            checked={!selected}
            onChange={() => onChange(null)}
            className="w-3.5 h-3.5 text-[#e00078] focus:ring-0 cursor-pointer"
          />
        </label>
        {options.map((opt) => (
          <label
            key={opt}
            className="flex items-center justify-between text-gray-600 hover:text-black cursor-pointer py-0.5"
          >
            <span className={selected === opt ? 'font-bold text-[#e00078]' : ''}>{opt}</span>
            <input
              type="radio"
              name={label}
              checked={selected === opt}
              onChange={() => onChange(opt)}
              className="w-3.5 h-3.5 text-[#e00078] focus:ring-0 cursor-pointer"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
