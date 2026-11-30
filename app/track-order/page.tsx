'use client';

import React, { useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { Search, Package, Truck, Download } from 'lucide-react';

interface TrackedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  status: string;
  paymentStatus: string;
  totalUSD: string;
  createdAt: string;
  statusHistory: Array<{ id: string; status: string; note: string | null; createdAt: string }>;
  shipments: Array<{ id: string; carrier: string; trackingNumber: string | null; status: string }>;
}

export default function TrackOrderPage() {
  const { formatPrice } = useStore();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&email=${encodeURIComponent(email.trim())}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Order not found');
        return;
      }
      setOrder(json.data);
    } catch {
      setError('Network error while tracking order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-[75vh] py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100">
          <div className="text-center mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#e00078]">
              Real-Time Dispatch Status
            </span>
            <h1 className="text-2xl font-black text-gray-900 font-serif-heading mt-1">
              Track Your Sanaulla Order
            </h1>
          </div>

          <form onSubmit={handleTrack} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Order Number (e.g. SAN-123456-789)"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full text-xs border border-gray-300 rounded px-3.5 py-2.5"
            />
            <input
              type="email"
              required
              placeholder="Email Address used at checkout"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs border border-gray-300 rounded px-3.5 py-2.5"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-3 rounded uppercase tracking-wider flex items-center justify-center gap-2 transition"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Searching...' : 'Track Order'}</span>
            </button>
          </form>

          {error && (
            <p className="mt-4 p-3 rounded bg-red-50 text-xs text-red-700 font-medium">{error}</p>
          )}
        </div>

        {order && (
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <p className="text-xs font-bold text-[#e00078] flex items-center gap-1.5">
                  <Package className="w-4 h-4" /> {order.orderNumber}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  Status: <strong className="text-gray-900">{order.status}</strong> • Total:{' '}
                  <strong>{formatPrice(Number(order.totalUSD))}</strong>
                </p>
              </div>
              <a
                href={`/api/orders/${order.id}/invoice?email=${encodeURIComponent(email.trim())}`}
                className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-bold px-4 py-2 rounded"
              >
                <Download className="w-3.5 h-3.5" />
                Download Invoice
              </a>
            </div>

            <div className="space-y-3 text-xs">
              {order.statusHistory.map((h) => (
                <div key={h.id} className="border-l-2 border-[#e00078] pl-3">
                  <p className="font-bold text-gray-900">{h.status}</p>
                  {h.note && <p className="text-gray-600">{h.note}</p>}
                  <p className="text-[10px] text-gray-400">
                    {new Date(h.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            {order.shipments.length > 0 && (
              <div className="pt-3 border-t text-xs flex items-center gap-2 text-gray-700">
                <Truck className="w-4 h-4 text-[#e00078]" />
                <span>
                  Carrier: <strong>{order.shipments[0].carrier}</strong> • Tracking:{' '}
                  <strong>{order.shipments[0].trackingNumber || 'Assigned soon'}</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
