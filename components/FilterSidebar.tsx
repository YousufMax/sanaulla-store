'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, X, RotateCcw } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

interface FilterSidebarProps {
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  selectedFabric: string;
  setSelectedFabric: (fabric: string) => void;
  maxPrice: number;
  setMaxPrice: (price: number) => void;
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
}

export default function FilterSidebar({
  selectedCategory,
  setSelectedCategory,
  selectedBrand,
  setSelectedBrand,
  selectedFabric,
  setSelectedFabric,
  maxPrice,
  setMaxPrice,
  isMobileDrawer = false,
  onCloseMobileDrawer,
}: FilterSidebarProps) {
  const { formatPrice } = useStore();

  const [openSections, setOpenSections] = useState({
    category: true,
    brand: true,
    price: true,
    fabric: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const CATEGORIES = [
    'All Categories',
    'Luxury Formals',
    'Festive Pret',
    'Pret',
    'Unstitched',
    'Chiffon',
    'Lawn & Organza',
    'Kurta Pajama',
    'Waistcoats',
    'Girls Pret',
    'Boys Festive',
  ];

  const BRANDS = [
    'All Brands',
    'Maria.B',
    'Sana Safinaz',
    'Asim Jofa',
    'Baroque',
    'Gul Ahmed',
    'Khaadi',
    'Sapphire',
    'Suffuse by Sana Yasir',
    'Republic Menswear',
    'J. Junaid Jamshed',
    'Zaha by Khadijah Shah',
  ];

  const FABRICS = [
    'All Fabrics',
    'Lawn',
    'Chiffon',
    'Silk',
    'Organza',
    'Velvet',
    'Cotton',
    'Khaddar',
    'Jacquard',
  ];

  const hasActiveFilters =
    selectedCategory !== 'All Categories' ||
    selectedBrand !== 'All Brands' ||
    selectedFabric !== 'All Fabrics' ||
    maxPrice < 200;

  const handleClearAll = () => {
    setSelectedCategory('All Categories');
    setSelectedBrand('All Brands');
    setSelectedFabric('All Fabrics');
    setMaxPrice(200);
  };

  return (
    <aside
      className={`text-xs text-gray-800 ${
        isMobileDrawer ? 'w-full' : 'w-full lg:w-64 flex-shrink-0'
      }`}
      data-purpose="filters-sidebar"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
        <h3 className="font-bold text-sm tracking-wider uppercase text-gray-900">
          Filters
        </h3>
        {hasActiveFilters && (
          <button
            onClick={handleClearAll}
            className="flex items-center gap-1 text-[11px] font-semibold text-[#e00078] hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            Reset All
          </button>
        )}
        {isMobileDrawer && onCloseMobileDrawer && (
          <button onClick={onCloseMobileDrawer} className="p-1 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-5">
        {/* Category Accordion */}
        <div className="border-b border-gray-100 pb-4">
          <button
            onClick={() => toggleSection('category')}
            className="w-full flex justify-between items-center py-1 font-bold text-gray-900 uppercase tracking-wider text-[11px]"
          >
            <span>Category</span>
            {openSections.category ? (
              <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
          {openSections.category && (
            <div className="mt-2.5 space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {CATEGORIES.map((cat) => (
                <label
                  key={cat}
                  className="flex items-center justify-between text-gray-600 hover:text-black cursor-pointer py-0.5"
                >
                  <span className={selectedCategory === cat ? 'font-bold text-[#e00078]' : ''}>
                    {cat}
                  </span>
                  <input
                    type="radio"
                    name="category"
                    checked={selectedCategory === cat}
                    onChange={() => setSelectedCategory(cat)}
                    className="w-3.5 h-3.5 text-[#e00078] focus:ring-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Brand Accordion */}
        <div className="border-b border-gray-100 pb-4">
          <button
            onClick={() => toggleSection('brand')}
            className="w-full flex justify-between items-center py-1 font-bold text-gray-900 uppercase tracking-wider text-[11px]"
          >
            <span>Designer Brand</span>
            {openSections.brand ? (
              <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
          {openSections.brand && (
            <div className="mt-2.5 space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {BRANDS.map((brand) => (
                <label
                  key={brand}
                  className="flex items-center justify-between text-gray-600 hover:text-black cursor-pointer py-0.5"
                >
                  <span className={selectedBrand === brand ? 'font-bold text-[#e00078]' : ''}>
                    {brand}
                  </span>
                  <input
                    type="radio"
                    name="brand"
                    checked={selectedBrand === brand}
                    onChange={() => setSelectedBrand(brand)}
                    className="w-3.5 h-3.5 text-[#e00078] focus:ring-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Price Range Accordion */}
        <div className="border-b border-gray-100 pb-4">
          <button
            onClick={() => toggleSection('price')}
            className="w-full flex justify-between items-center py-1 font-bold text-gray-900 uppercase tracking-wider text-[11px]"
          >
            <span>Max Price: {formatPrice(maxPrice)}</span>
            {openSections.price ? (
              <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
          {openSections.price && (
            <div className="mt-3">
              <input
                type="range"
                min="30"
                max="200"
                step="5"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#e00078] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                <span>{formatPrice(30)}</span>
                <span>{formatPrice(200)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Fabric Accordion */}
        <div className="border-b border-gray-100 pb-4">
          <button
            onClick={() => toggleSection('fabric')}
            className="w-full flex justify-between items-center py-1 font-bold text-gray-900 uppercase tracking-wider text-[11px]"
          >
            <span>Fabric</span>
            {openSections.fabric ? (
              <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
          {openSections.fabric && (
            <div className="mt-2.5 space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {FABRICS.map((fab) => (
                <label
                  key={fab}
                  className="flex items-center justify-between text-gray-600 hover:text-black cursor-pointer py-0.5"
                >
                  <span className={selectedFabric === fab ? 'font-bold text-[#e00078]' : ''}>
                    {fab}
                  </span>
                  <input
                    type="radio"
                    name="fabric"
                    checked={selectedFabric === fab}
                    onChange={() => setSelectedFabric(fab)}
                    className="w-3.5 h-3.5 text-[#e00078] focus:ring-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
