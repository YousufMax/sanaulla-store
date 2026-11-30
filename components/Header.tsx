'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore, CURRENCY_RATES } from '@/context/StoreContext';
import { CurrencyCode } from '@/types';
import CategoryNav, { NAV_LINKS } from './CategoryNav';
import {
  Menu,
  Search,
  Heart,
  ShoppingBag,
  X,
  Globe,
  ChevronRight,
  ChevronDown,
  User,
  Package,
} from 'lucide-react';

export default function Header() {
  const pathname = usePathname();
  const {
    user,
    currency,
    setCurrency,
    cartCount,
    setIsCartOpen,
    wishlistCount,
    setIsWishlistOpen,
    setIsSearchOpen,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
  } = useStore();

  const [expandedCat, setExpandedCat] = useState<string | null>('WOMEN');

  // Lock body scroll & handle Escape when mobile drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuOpen, setIsMobileMenuOpen]);

  return (
    <>
      <header
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-[0_1px_12px_rgba(0,0,0,0.04)] transition-all"
        data-purpose="main-header"
      >
        {/* Top Row: Balanced 3-Column Grid */}
        <div className="max-w-[1720px] mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[72px] grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* Left: Mobile/Tablet Menu & Search | Desktop Search Pill */}
          <div className="flex items-center gap-1 sm:gap-2 justify-start">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open Navigation Menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ml-1.5 text-gray-800 hover:text-[#e00078] hover:bg-gray-100 rounded-full transition"
              type="button"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.9]" />
            </button>

            <button
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search catalog"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-gray-700 hover:text-[#e00078] hover:bg-gray-100 rounded-full transition"
              type="button"
            >
              <Search className="w-5 h-5 stroke-[1.8]" />
            </button>

            {/* Desktop Search Trigger */}
            <button
              onClick={() => setIsSearchOpen(true)}
              type="button"
              className="hidden lg:flex items-center gap-2.5 text-xs text-gray-500 bg-gray-50/90 hover:bg-gray-100 border border-gray-200/90 rounded-full py-2 px-4 w-64 xl:w-72 transition group"
            >
              <Search className="w-4 h-4 text-gray-400 group-hover:text-[#e00078] transition-colors shrink-0" />
              <span className="truncate">Search designers, suits, fabric...</span>
              <kbd className="ml-auto text-[10px] font-sans bg-white border border-gray-200 px-1.5 py-0.5 rounded text-gray-400 shadow-xs shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Center: True-Centered Brand Wordmark */}
          <div className="flex items-center justify-center">
            <Link href="/" className="inline-flex items-center gap-1.5 group">
              <span className="text-2xl sm:text-3xl lg:text-4xl font-black italic tracking-tighter text-[#e00078] font-sans group-hover:opacity-90 transition">
                SANAULLA
              </span>
              <span className="hidden sm:inline-block bg-[#18181b] text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
                The Big Store
              </span>
            </Link>
          </div>

          {/* Right: Currency, Account, Wishlist & Bag */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-2 lg:gap-3 text-gray-800">
            {/* Currency selector (sm+) */}
            <div className="hidden sm:flex items-center bg-gray-50 hover:bg-gray-100 border border-gray-200/80 rounded-full px-2.5 py-1 transition">
              <Globe className="w-3.5 h-3.5 text-gray-500 mr-1 shrink-0" />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="text-xs font-semibold bg-transparent border-none focus:ring-0 focus:outline-none cursor-pointer text-gray-800 py-0.5 pr-1"
                aria-label="Select Currency"
              >
                {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>
                    {c} ({CURRENCY_RATES[c].symbol})
                  </option>
                ))}
              </select>
            </div>

            {/* Account / Sign In */}
            <Link
              href={user ? '/account' : '/login'}
              aria-label={user ? 'My Account' : 'Sign In'}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-2 sm:px-2.5 text-gray-700 hover:text-[#e00078] hover:bg-gray-50 rounded-full transition"
            >
              <User className="w-5 h-5 stroke-[1.8]" />
              <span className="hidden xl:inline text-xs font-semibold max-w-[90px] truncate">
                {user ? user.name.split(' ')[0] : 'Sign In'}
              </span>
            </Link>

            {/* Wishlist */}
            <button
              onClick={() => setIsWishlistOpen(true)}
              aria-label="Wishlist"
              type="button"
              className="relative inline-flex items-center justify-center w-10 h-10 text-gray-700 hover:text-[#e00078] hover:bg-gray-50 rounded-full transition"
            >
              <Heart className="w-5 h-5 stroke-[1.8]" />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 bg-[#e00078] text-white text-[10px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center shadow-xs">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Shopping Bag */}
            <button
              onClick={() => setIsCartOpen(true)}
              aria-label="Shopping Bag"
              type="button"
              className="relative inline-flex items-center justify-center gap-1.5 h-10 px-2 sm:px-3 text-gray-800 hover:text-[#e00078] bg-gray-50/80 hover:bg-pink-50/70 border border-gray-200/70 rounded-full transition"
            >
              <div className="relative">
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.8]" />
                {cartCount > 0 && (
                  <span className="md:hidden absolute -top-1.5 -right-2 bg-[#e00078] text-white text-[10px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="hidden md:inline text-xs font-bold tracking-wide">
                BAG ({cartCount})
              </span>
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Quick-Browse Pill Strip (< lg) */}
        <div className="lg:hidden border-t border-gray-100 bg-white/95">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 sm:px-6 py-2">
            {NAV_LINKS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition ${
                    item.isSale
                      ? 'bg-[#e00078]/10 text-[#e00078] border border-[#e00078]/25'
                      : isActive
                      ? 'bg-[#18181b] text-white'
                      : 'bg-gray-100/90 text-gray-800 hover:bg-gray-200/80'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.isBadge && (
                    <span
                      className={`text-[8px] font-black px-1 py-0.5 rounded leading-none ${
                        item.isBadge === 'HOT'
                          ? 'bg-[#e00078] text-white'
                          : 'bg-[#dca626] text-black'
                      }`}
                    >
                      {item.isBadge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Desktop Smart Mega-Menu Navigation (lg+) */}
        <CategoryNav />
      </header>

      {/* Slide-over Mobile & Tablet Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative w-[88vw] max-w-sm bg-white h-full shadow-2xl flex flex-col z-10 overflow-hidden">
            {/* Drawer Header */}
            <div className="px-4 py-3.5 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="inline-flex items-center gap-1.5"
              >
                <span className="text-2xl font-black italic tracking-tight text-[#e00078]">
                  SANAULLA
                </span>
                <span className="bg-[#18181b] text-white text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">
                  Big Store
                </span>
              </Link>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-200/60 rounded-full transition"
                aria-label="Close menu"
                type="button"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Search Bar */}
            <div className="p-3.5 border-b border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsSearchOpen(true);
                }}
                className="w-full flex items-center gap-2.5 text-xs text-gray-500 bg-gray-100 hover:bg-gray-200/70 rounded-xl px-3.5 py-2.5 transition text-left"
              >
                <Search className="w-4 h-4 text-gray-400 shrink-0" />
                <span>Search designers, suits, fabric...</span>
              </button>
            </div>

            {/* Expandable Navigation Links */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {NAV_LINKS.map((link) => {
                const hasSub = Boolean(link.subLinks && link.subLinks.length > 0);
                const isExpanded = expandedCat === link.label;
                const isActive = pathname === link.href;

                return (
                  <div key={link.label} className="rounded-xl overflow-hidden">
                    <div className="flex items-center">
                      <Link
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex-1 flex items-center gap-2 py-3 px-3 rounded-xl text-xs font-bold tracking-wider uppercase transition ${
                          link.isSale
                            ? 'text-[#e00078] hover:bg-pink-50'
                            : isActive
                            ? 'text-[#e00078] bg-pink-50/70'
                            : 'text-gray-800 hover:bg-gray-50'
                        }`}
                      >
                        <span>{link.label}</span>
                        {link.isBadge && (
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase ${
                              link.isBadge === 'HOT'
                                ? 'bg-[#e00078] text-white'
                                : 'bg-[#dca626] text-black'
                            }`}
                          >
                            {link.isBadge}
                          </span>
                        )}
                      </Link>

                      {hasSub ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCat(isExpanded ? null : link.label)
                          }
                          aria-label={`Toggle ${link.label} subcategories`}
                          className="w-10 h-10 inline-flex items-center justify-center text-gray-500 hover:text-[#e00078] rounded-lg"
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180 text-[#e00078]' : ''
                            }`}
                          />
                        </button>
                      ) : (
                        <span className="pr-3 text-gray-300">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      )}
                    </div>

                    {hasSub && isExpanded && link.subLinks && (
                      <div className="pl-4 pr-2 pb-2 space-y-0.5">
                        {link.subLinks.map((sub) => (
                          <Link
                            key={sub.label}
                            href={sub.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="block py-2 px-3 rounded-lg text-xs font-medium text-gray-600 hover:text-[#e00078] hover:bg-pink-50/50 transition"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Quick Utility Shortcuts */}
              <div className="pt-3 mt-3 border-t border-gray-100 grid grid-cols-2 gap-2">
                <Link
                  href={user ? '/account' : '/login'}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-800 transition"
                >
                  <User className="w-4 h-4 text-[#e00078]" />
                  <span className="truncate">
                    {user ? user.name.split(' ')[0] : 'Sign In'}
                  </span>
                </Link>
                <Link
                  href="/track-order"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-800 transition"
                >
                  <Package className="w-4 h-4 text-[#e00078]" />
                  <span>Track Order</span>
                </Link>
              </div>
            </div>

            {/* Mobile Drawer Footer */}
            <div className="p-4 border-t border-gray-100 bg-gray-50 space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-700">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Globe className="w-4 h-4 text-gray-500" /> Currency
                </span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  aria-label="Select Currency in Menu"
                  className="text-xs font-semibold bg-white border border-gray-200 rounded-lg px-2.5 py-1.5"
                >
                  {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map((c) => (
                    <option key={c} value={c}>
                      {c} ({CURRENCY_RATES[c].symbol})
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] text-gray-400 text-center">
                100% Genuine Pakistani Designer Wear
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
