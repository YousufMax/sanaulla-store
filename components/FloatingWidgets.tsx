'use client';

import React, { useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { Gift, X } from 'lucide-react';

export default function FloatingWidgets() {
  const { isOfferOpen, setIsOfferOpen } = useStore();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  if (!isOfferOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Seasonal Offer Codes"
      onClick={() => setIsOfferOpen(false)}
    >
      <div
        className="bg-white max-w-md w-full rounded-xl shadow-2xl p-6 relative text-center border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsOfferOpen(false)}
          aria-label="Close offer dialog"
          className="absolute top-3.5 right-3.5 text-gray-400 hover:text-gray-900 p-1 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 bg-pink-50 text-[#e00078] rounded-full mx-auto flex items-center justify-center mb-3">
          <Gift className="w-6 h-6" />
        </div>

        <h3 className="text-lg font-bold text-gray-900 tracking-tight font-serif-heading">
          Seasonal Offer Codes
        </h3>
        <p className="text-xs text-gray-600 mt-1">
          Apply an active promotional code in your shopping bag or at checkout.
        </p>

        <div className="mt-5 space-y-3 text-left">
          <div className="border border-gray-200 rounded-lg p-3.5 bg-gray-50/70 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold text-[#e00078] uppercase tracking-wider block">
                Seasonal Pret Offer
              </span>
              <span className="text-sm font-bold text-gray-900 font-mono">BLESSED30</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode('BLESSED30')}
              className="text-xs font-semibold bg-[#1a1a1a] text-white px-3.5 py-1.5 rounded hover:bg-[#e00078] transition"
            >
              {copiedCode === 'BLESSED30' ? 'Copied' : 'Copy Code'}
            </button>
          </div>

          <div className="border border-gray-200 rounded-lg p-3.5 bg-gray-50/70 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">
                Eid Collection Offer
              </span>
              <span className="text-sm font-bold text-gray-900 font-mono">EID2026</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode('EID2026')}
              className="text-xs font-semibold bg-[#1a1a1a] text-white px-3.5 py-1.5 rounded hover:bg-[#e00078] transition"
            >
              {copiedCode === 'EID2026' ? 'Copied' : 'Copy Code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
