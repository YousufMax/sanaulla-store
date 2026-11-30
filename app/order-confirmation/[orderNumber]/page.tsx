'use client';

import React from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { CheckCircle2, Package, Download, ArrowRight } from 'lucide-react';

export default function OrderConfirmationPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderNumber = String(params.orderNumber || '');
  const paymentNotice = searchParams.get('paymentNotice');

  return (
    <div className="min-h-[75vh] bg-gray-50 flex items-center justify-center p-4 py-14">
      <div className="max-w-lg w-full bg-white p-8 rounded-lg shadow-md border border-gray-100 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#e00078]">
            Order Confirmed
          </span>
          <h1 className="text-2xl font-black text-gray-900 font-serif-heading mt-1">
            Thank You for Shopping at Sanaulla!
          </h1>
          <p className="text-xs text-gray-600 mt-2">
            Your order number is{' '}
            <strong className="text-gray-900 font-mono bg-gray-100 px-2 py-0.5 rounded">
              {orderNumber}
            </strong>
          </p>
        </div>

        {paymentNotice && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
            <strong>Payment Status Note:</strong> {paymentNotice}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href={`/orders/${orderNumber}`}
            className="flex-1 bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-3 px-4 rounded uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <Package className="w-4 h-4" />
            <span>View Order Details</span>
          </Link>

          <Link
            href="/track-order"
            className="flex-1 border border-gray-300 hover:border-black text-gray-800 text-xs font-bold py-3 px-4 rounded uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <span>Track Order</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <a
          href={`/api/orders/${orderNumber}/invoice`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#e00078] underline pt-2"
        >
          <Download className="w-3.5 h-3.5" />
          Download Official Invoice
        </a>
      </div>
    </div>
  );
}
