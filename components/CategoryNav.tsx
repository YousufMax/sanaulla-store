'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ArrowRight } from 'lucide-react';

export interface NavSubLink {
  label: string;
  href: string;
  description?: string;
}

export interface NavItem {
  label: string;
  href: string;
  isSale?: boolean;
  isBadge?: string;
  featuredTitle?: string;
  subLinks?: NavSubLink[];
}

export const NAV_LINKS: NavItem[] = [
  { label: 'NEW ARRIVALS', href: '/new-arrivals' },
  {
    label: 'WOMEN',
    href: '/women',
    featuredTitle: "Women's Collections",
    subLinks: [
      { label: 'All Women', href: '/women', description: 'Complete women designer catalog' },
      { label: 'Unstitched', href: '/women?subCategory=Unstitched', description: '3-piece lawn, linen & festive fabrics' },
      { label: 'Ready to Wear (Pret)', href: '/women?subCategory=Pret', description: 'Stitched kurtis & luxury pret' },
      { label: 'Eid Collection 2026', href: '/eid-collection-2026', description: 'Signature embroidered formals' },
      { label: 'Best Sellers', href: '/best-sellers', description: 'Most loved designer ensembles' },
    ],
  },
  {
    label: 'MEN',
    href: '/men',
    featuredTitle: "Men's Collections",
    subLinks: [
      { label: 'All Men', href: '/men', description: 'Complete menswear collection' },
      { label: 'Kurta & Shalwar', href: '/men?subCategory=Pret', description: 'Tailored cotton & blended kurtas' },
      { label: 'Festive & Waistcoats', href: '/men?subCategory=Formal', description: 'Groomswear & formal attire' },
    ],
  },
  {
    label: 'KIDS',
    href: '/kids',
    featuredTitle: "Kids' Collections",
    subLinks: [
      { label: 'All Kids', href: '/kids', description: 'Festive & casual kids wear' },
      { label: 'Girls Pret', href: '/kids?gender=Girls', description: 'Embroidered dresses & 2-piece sets' },
      { label: 'Boys Ethnic', href: '/kids?gender=Boys', description: 'Kurtas & waistcoat sets' },
    ],
  },
  { label: 'EID 2026', href: '/eid-collection-2026', isBadge: 'NEW' },
  { label: 'UNSTITCHED', href: '/women?subCategory=Unstitched' },
  { label: 'PRET', href: '/women?subCategory=Pret' },
  {
    label: 'BRANDS',
    href: '/brands',
    featuredTitle: 'Top Designers',
    subLinks: [
      { label: 'All Brands A–Z', href: '/brands', description: 'Explore 40+ authentic fashion houses' },
      { label: 'Salitex', href: '/women?brand=Salitex', description: 'Printed & embroidered lawn' },
      { label: 'Maria.B', href: '/women?brand=Maria.B', description: 'Iconic luxury formals & pret' },
      { label: 'Sana Safinaz', href: '/women?brand=Sana%20Safinaz', description: 'Contemporary Pakistani couture' },
      { label: 'Baroque', href: '/women?brand=Baroque', description: 'Chiffon & festive wear' },
    ],
  },
  { label: 'SALE', href: '/sale', isSale: true, isBadge: 'HOT' },
];

export default function CategoryNav() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  return (
    <nav
      className="border-t border-gray-100 hidden lg:block bg-white relative"
      data-purpose="category-navigation"
      onMouseLeave={() => setOpenMenu(null)}
    >
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
        <ul className="flex items-center justify-center gap-5 xl:gap-8 py-2.5 text-[12px] font-bold tracking-wider uppercase">
          {NAV_LINKS.map((item) => {
            const isActive = pathname === item.href;
            const hasSub = Boolean(item.subLinks && item.subLinks.length > 0);
            const isOpen = openMenu === item.label;

            return (
              <li
                key={item.label}
                className="relative group"
                onMouseEnter={() => setOpenMenu(hasSub ? item.label : null)}
              >
                <Link
                  href={item.href}
                  onFocus={() => setOpenMenu(hasSub ? item.label : null)}
                  className={`inline-flex items-center gap-1 whitespace-nowrap transition-colors py-1.5 ${
                    item.isSale
                      ? 'text-[#e00078] hover:text-[#b31265]'
                      : isActive || isOpen
                      ? 'text-[#e00078]'
                      : 'text-gray-800 hover:text-[#e00078]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.isBadge && (
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase leading-none ${
                        item.isBadge === 'HOT'
                          ? 'bg-[#e00078] text-white'
                          : 'bg-[#dca626] text-black'
                      }`}
                    >
                      {item.isBadge}
                    </span>
                  )}
                  {hasSub && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#e00078]' : ''
                      }`}
                    />
                  )}
                </Link>

                {/* Active / hover underline indicator */}
                <span
                  className={`absolute bottom-0 left-0 w-full h-[2px] bg-[#e00078] transition-transform duration-200 origin-left ${
                    isActive || isOpen ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />

                {/* Smart Dropdown Panel */}
                {hasSub && isOpen && item.subLinks && (
                  <div
                    className="absolute left-1/2 -translate-x-1/2 top-full pt-1 z-50 w-72"
                    onMouseLeave={() => setOpenMenu(null)}
                  >
                    <div className="bg-white rounded-xl shadow-2xl border border-gray-100 p-3 text-left normal-case tracking-normal">
                      {item.featuredTitle && (
                        <div className="px-2.5 pb-2 mb-1.5 border-b border-gray-100 flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            {item.featuredTitle}
                          </span>
                          <Link
                            href={item.href}
                            onClick={() => setOpenMenu(null)}
                            className="text-[11px] font-semibold text-[#e00078] hover:underline inline-flex items-center gap-0.5"
                          >
                            View All <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      )}
                      <div className="space-y-0.5">
                        {item.subLinks.map((sub) => (
                          <Link
                            key={sub.label}
                            href={sub.href}
                            onClick={() => setOpenMenu(null)}
                            className="block px-2.5 py-2 rounded-lg hover:bg-pink-50/70 transition-colors group/sub"
                          >
                            <div className="text-xs font-semibold text-gray-900 group-hover/sub:text-[#e00078] transition-colors">
                              {sub.label}
                            </div>
                            {sub.description && (
                              <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">
                                {sub.description}
                              </div>
                            )}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
