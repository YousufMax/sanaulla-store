'use client';

import React from 'react';
import { SlidersHorizontal, LayoutGrid, Grid3X3, Grid2X2 } from 'lucide-react';

interface CatalogToolbarProps {
  totalCount: number;
  filteredCount: number;
  sortBy: string;
  setSortBy: (sort: string) => void;
  gridCols: number;
  setGridCols: (cols: number) => void;
  onToggleFilter: () => void;
}

export default function CatalogToolbar({
  totalCount,
  filteredCount,
  sortBy,
  setSortBy,
  gridCols,
  setGridCols,
  onToggleFilter,
}: CatalogToolbarProps) {
  return (
    <section
      className="border-y border-gray-200 bg-white py-3 px-4 sm:px-6 my-4"
      data-purpose="catalog-toolbar"
    >
      <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-gray-700">
        {/* Left: Filter Toggle & Count */}
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleFilter}
            className="inline-flex items-center gap-2 border border-gray-300 rounded px-3 py-1.5 font-bold hover:border-black transition bg-white shadow-sm uppercase tracking-wider text-[11px]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#e00078]" />
            <span>Filter</span>
          </button>

          <span className="text-gray-500 font-medium hidden sm:inline">
            Showing <strong className="text-gray-900">{filteredCount}</strong> of{' '}
            <strong>{totalCount}</strong> products
          </span>
        </div>

        {/* Right: Layout Switcher & Sort By */}
        <div className="flex items-center gap-4 ml-auto">
          {/* Grid Layout Switcher (hidden on mobile) */}
          <div className="hidden md:flex items-center gap-1 border border-gray-200 rounded p-0.5">
            <button
              onClick={() => setGridCols(2)}
              className={`p-1.5 rounded transition ${
                gridCols === 2 ? 'bg-gray-100 text-[#e00078]' : 'text-gray-400 hover:text-black'
              }`}
              title="2 Columns"
            >
              <Grid2X2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setGridCols(3)}
              className={`p-1.5 rounded transition ${
                gridCols === 3 ? 'bg-gray-100 text-[#e00078]' : 'text-gray-400 hover:text-black'
              }`}
              title="3 Columns"
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setGridCols(4)}
              className={`p-1.5 rounded transition ${
                gridCols === 4 ? 'bg-gray-100 text-[#e00078]' : 'text-gray-400 hover:text-black'
              }`}
              title="4 Columns"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-gray-500 font-medium hidden sm:inline">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs font-semibold border-gray-300 rounded py-1.5 pl-2.5 pr-8 focus:ring-[#e00078] focus:border-[#e00078] bg-white cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="bestselling">Best Selling</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
