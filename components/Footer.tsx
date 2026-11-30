'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Check, ShieldCheck, Truck, Scissors, Clock, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setTimeout(() => {
        setEmail('');
        setSubscribed(false);
      }, 4000);
    }
  };

  return (
    <footer
      className="bg-white border-t border-gray-200 pt-16 pb-12 text-gray-800"
      data-purpose="global-footer"
    >
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Trust Badges Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-12 border-b border-gray-100 text-center">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-pink-50 text-[#e00078] flex items-center justify-center mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
              Authentic Designer Labels
            </h4>
            <p className="text-[11px] text-gray-500 mt-1 max-w-[200px]">
              Authorized retail partner with leading South Asian fashion houses.
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-yellow-50 text-[#dca626] flex items-center justify-center mb-3">
              <Truck className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
              Worldwide Express Shipping
            </h4>
            <p className="text-[11px] text-gray-500 mt-1 max-w-[200px]">
              Fast dispatch via DHL Express & FedEx to US, UK, Canada & GCC.
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <Scissors className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
              Bespoke Stitching
            </h4>
            <p className="text-[11px] text-gray-500 mt-1 max-w-[200px]">
              Master tailoring customized to your exact body measurements.
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
              Customer Care
            </h4>
            <p className="text-[11px] text-gray-500 mt-1 max-w-[200px]">
              Sizing guidance, order tracking, and delivery support.
            </p>
          </div>
        </div>

        {/* Newsletter & Brand Intro */}
        <div className="py-12 border-b border-gray-100 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-2">
            <div className="inline-flex items-center gap-1.5">
              <span className="text-3xl font-black italic tracking-tighter text-[#e00078]">
                SANAULLA
              </span>
              <span className="bg-[#1f1e24] text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                The Big Store
              </span>
            </div>
            <p className="text-xs text-gray-600 max-w-lg leading-relaxed">
              Founded with a legacy of excellence, Sanaulla - The Big Store is Pakistan’s leading luxury multi-brand retail destination, delivering world-class couture, lawn, and pret fashion globally.
            </p>
          </div>

          <div className="lg:col-span-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">
              Subscribe to Private VIP Previews & Exclusive Discounts
            </h4>
            <form onSubmit={handleSubscribe} className="flex gap-2 max-w-md">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="email"
                  placeholder="Enter your email address..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full text-xs pl-9 pr-3 py-2.5 border border-gray-300 rounded focus:border-[#e00078] focus:ring-0"
                />
              </div>
              <button
                type="submit"
                className="bg-black hover:bg-[#e00078] text-white text-xs font-bold px-5 py-2.5 rounded transition uppercase tracking-wider"
              >
                {subscribed ? 'Subscribed!' : 'Join VIP'}
              </button>
            </form>
            {subscribed && (
              <p className="text-emerald-600 text-xs font-semibold mt-2 flex items-center gap-1">
                <Check className="w-4 h-4" /> Thank you for subscribing to Sanaulla VIP updates.
              </p>
            )}
          </div>
        </div>

        {/* Navigation Links Columns */}
        <div className="py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-xs text-gray-600">
          <div>
            <h5 className="font-bold text-gray-900 uppercase tracking-wider mb-4">
              Explore Collections
            </h5>
            <ul className="space-y-2.5">
              <li>
                <Link href="/women" className="hover:text-[#e00078] transition">
                  Women's Designer Wear
                </Link>
              </li>
              <li>
                <Link href="/men" className="hover:text-[#e00078] transition">
                  Men's Kurta & Formal
                </Link>
              </li>
              <li>
                <Link href="/kids" className="hover:text-[#e00078] transition">
                  Kids Festive Outfits
                </Link>
              </li>
              <li>
                <Link href="/eid-collection-2026" className="hover:text-[#e00078] transition font-bold text-[#e00078]">
                  Eid Collection 2026
                </Link>
              </li>
              <li>
                <Link href="/#festive" className="hover:text-[#e00078] transition">
                  Festive Wedding Wear
                </Link>
              </li>
              <li>
                <Link href="/#unstitched" className="hover:text-[#e00078] transition">
                  Unstitched Luxury Lawn
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-gray-900 uppercase tracking-wider mb-4">
              Top Designer Houses
            </h5>
            <ul className="space-y-2.5">
              <li>
                <Link href="/women?brand=Maria.B" className="hover:text-[#e00078] transition">
                  Maria.B Luxury
                </Link>
              </li>
              <li>
                <Link href="/women?brand=Sana+Safinaz" className="hover:text-[#e00078] transition">
                  Sana Safinaz
                </Link>
              </li>
              <li>
                <Link href="/women?brand=Asim+Jofa" className="hover:text-[#e00078] transition">
                  Asim Jofa Couture
                </Link>
              </li>
              <li>
                <Link href="/women?brand=Baroque" className="hover:text-[#e00078] transition">
                  Baroque Chiffon
                </Link>
              </li>
              <li>
                <Link href="/women?brand=Gul+Ahmed" className="hover:text-[#e00078] transition">
                  Gul Ahmed Original
                </Link>
              </li>
              <li>
                <Link href="/women?brand=Khaadi" className="hover:text-[#e00078] transition">
                  Khaadi Pret & Unstitched
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-gray-900 uppercase tracking-wider mb-4">
              Customer Concierge
            </h5>
            <ul className="space-y-2.5">
              <li>
                <a href="#track" className="hover:text-[#e00078] transition">
                  Track Your Order
                </a>
              </li>
              <li>
                <a href="#shipping" className="hover:text-[#e00078] transition">
                  International Shipping Rates
                </a>
              </li>
              <li>
                <a href="#stitching" className="hover:text-[#e00078] transition">
                  Custom Tailoring Guide
                </a>
              </li>
              <li>
                <a href="#returns" className="hover:text-[#e00078] transition">
                  Returns & Exchanges Policy
                </a>
              </li>
              <li>
                <a href="#faqs" className="hover:text-[#e00078] transition">
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <a href="#privacy" className="hover:text-[#e00078] transition">
                  Privacy Policy & Terms
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-gray-900 uppercase tracking-wider mb-4">
              Karachi Flagship Store
            </h5>
            <div className="space-y-3">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#e00078] flex-shrink-0 mt-0.5" />
                <span>Zaibunnisa Street, Saddar, Karachi, Pakistan</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#e00078] flex-shrink-0" />
                <span>+92 (21) 111-SANAULLA</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#e00078] flex-shrink-0" />
                <span>care@sanaullastore.com</span>
              </p>
              <div className="flex gap-3 pt-2">
                <a href="https://instagram.com" target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-gray-100 hover:bg-[#e00078] hover:text-white flex items-center justify-center transition" aria-label="Instagram">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                </a>
                <a href="https://facebook.com" target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-gray-100 hover:bg-[#e00078] hover:text-white flex items-center justify-center transition" aria-label="Facebook">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
                <a href="https://youtube.com" target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-gray-100 hover:bg-[#e00078] hover:text-white flex items-center justify-center transition" aria-label="YouTube">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar & Verified Payment Methods */}
        <div className="pt-8 border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© 2026 Sanaulla - The Big Store. All Rights Reserved. Developed by @Developer Yousuf Max.</p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { src: '/payments/visa.png', alt: 'Visa' },
              { src: '/payments/mastercard.png', alt: 'Mastercard' },
              { src: '/payments/amex.png', alt: 'American Express' },
              { src: '/payments/paypal.png', alt: 'PayPal' },
              { src: '/payments/apple-pay.png', alt: 'Apple Pay' },
              { src: '/payments/cod.png', alt: 'Cash on Delivery' },
            ].map((pm) => (
              <img
                key={pm.alt}
                src={pm.src}
                alt={pm.alt}
                title={pm.alt}
                className="h-8 w-12 object-contain bg-white border border-gray-200 rounded-md px-1.5 py-0.5 shadow-xs"
                loading="lazy"
              />
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
