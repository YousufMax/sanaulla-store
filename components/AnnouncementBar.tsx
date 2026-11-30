'use client';

import React from 'react';
import Link from 'next/link';
import { Truck, ShieldCheck } from 'lucide-react';

export default function AnnouncementBar() {
  return (
    <section
      className="bg-[#111114] text-white text-[11px] tracking-wider font-medium py-2 px-4 uppercase border-b border-white/10"
      data-purpose="announcement-bar"
    >
      <div className="flex justify-between items-center max-w-[1720px] mx-auto gap-4">
        {/* Left: Reassurances (Desktop) */}
        <div className="hidden lg:flex items-center space-x-4 text-gray-300">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <Truck className="w-3.5 h-3.5 text-[#dca626]" />
            Worldwide Express Shipping
          </span>
          <span className="text-gray-600">|</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 text-[#e00078]" />
            Authentic Designer Labels
          </span>
        </div>

        {/* Center: Seasonal Announcement */}
        <div className="w-full lg:w-auto text-center font-semibold tracking-wider text-[#f3c65f] text-[10px] sm:text-[11px] truncate">
          <Link href="/sale" className="hover:underline underline-offset-4">
            Seasonal Sale: Up to 30% Off Summer Pret &nbsp;·&nbsp; 15% Off Wedding Formals
          </Link>
        </div>

        {/* Right: Fast Links (Tablet/Desktop) */}
        <div className="hidden md:flex items-center space-x-4 text-[11px] font-semibold text-gray-300 whitespace-nowrap">
          <Link href="/track-order" className="hover:text-white transition-colors">
            Track Order
          </Link>
          <span className="text-gray-600">|</span>
          <Link href="/account" className="hover:text-white transition-colors">
            My Account
          </Link>
        </div>
      </div>
    </section>
  );
}
