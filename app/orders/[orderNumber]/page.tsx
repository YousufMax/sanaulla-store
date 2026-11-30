'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { Download, Truck, XCircle, RotateCcw, Clock } from 'lucide-react';

interface OrderDetail {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  subtotalUSD: string;
  discountUSD: string;
  shippingUSD: string;
  totalUSD: string;
  shippingAddressJson: Record<string, string>;
  createdAt: string;
  items: Array<{
    id: string;
    productTitle: string;
    sku: string;
    size: string;
    quantity: number;
    unitPriceUSD: string;
    totalPriceUSD: string;
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
  shipments: Array<{
    id: string;
    carrier: string;
    trackingNumber: string | null;
    status: string;
  }>;
}

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const orderNumber = String(params.orderNumber || '');
  const { formatPrice } = useStore();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [showReturnBox, setShowReturnBox] = useState(false);

  const loadOrder = async () => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`);
    if (!res.ok) {
      setError('Sign in to view full order details, or use the Order Tracking page with your order number and email.');
      return;
    }
    setOrder((await res.json()).data);
  };

  useEffect(() => {
    loadOrder();
  }, [orderNumber]);

  const handleCancel = async () => {
    if (!order) return;
    setActionMsg('');
    const res = await fetch(`/api/orders/${order.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Customer requested cancellation' }),
    });
    const json = await res.json();
    setActionMsg(res.ok ? 'Order cancelled and inventory released.' : json?.error?.message || 'Unable to cancel order');
    if (res.ok) loadOrder();
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setActionMsg('');
    const res = await fetch(`/api/orders/${order.id}/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: returnReason }),
    });
    const json = await res.json();
    setActionMsg(res.ok ? 'Return request submitted.' : json?.error?.message || 'Unable to request return');
    if (res.ok) {
      setShowReturnBox(false);
      loadOrder();
    }
  };

  if (error) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-sm text-gray-700 max-w-md">{error}</p>
        <div className="flex gap-3">
          <Link href="/login" className="bg-[#e00078] text-white text-xs font-bold px-5 py-2.5 rounded uppercase">
            Sign In
          </Link>
          <Link href="/track-order" className="border border-gray-300 text-xs font-bold px-5 py-2.5 rounded uppercase">
            Track Order
          </Link>
        </div>
      </div>
    );
  }

  if (!order) {
    return <div className="py-20 text-center text-xs text-gray-400">Loading order details...</div>;
  }

  return (
    <div className="bg-gray-50 min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#e00078]">
              Order Details
            </span>
            <h1 className="text-2xl font-black text-gray-900 font-mono">{order.orderNumber}</h1>
            <p className="text-xs text-gray-500 mt-1">
              Placed on {new Date(order.createdAt).toLocaleString()} • Status:{' '}
              <strong className="text-gray-900">{order.status}</strong> • Payment:{' '}
              <strong className="text-gray-900">{order.paymentStatus}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/orders/${order.id}/invoice`}
              className="inline-flex items-center gap-1.5 bg-black hover:bg-[#e00078] text-white text-xs font-bold px-4 py-2 rounded transition"
            >
              <Download className="w-3.5 h-3.5" />
              Invoice
            </a>
            {['PENDING', 'CONFIRMED'].includes(order.status) && (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 border border-red-300 text-red-600 hover:bg-red-50 text-xs font-bold px-4 py-2 rounded transition"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel Order
              </button>
            )}
            {order.status === 'DELIVERED' && (
              <button
                type="button"
                onClick={() => setShowReturnBox((v) => !v)}
                className="inline-flex items-center gap-1.5 border border-gray-300 text-gray-700 hover:border-black text-xs font-bold px-4 py-2 rounded transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Request Return
              </button>
            )}
          </div>
        </div>

        {actionMsg && (
          <div className="p-3 bg-pink-50 border border-pink-200 rounded text-xs font-semibold text-[#e00078]">
            {actionMsg}
          </div>
        )}

        {showReturnBox && (
          <form onSubmit={handleReturn} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 space-y-3">
            <h2 className="text-xs font-bold uppercase text-gray-900">Submit Return Request</h2>
            <textarea
              required
              placeholder="Explain reason for return (e.g., sizing issue, damaged item)..."
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full text-xs border border-gray-300 rounded p-3"
              rows={3}
            />
            <button type="submit" className="bg-[#e00078] text-white text-xs font-bold px-5 py-2 rounded uppercase">
              Submit Return
            </button>
          </form>
        )}

        {/* Items */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">Items Ordered</h2>
          <div className="divide-y divide-gray-100 text-xs">
            {order.items.map((item) => (
              <div key={item.id} className="py-3 flex justify-between items-center">
                <div>
                  <p className="font-bold text-gray-900">{item.productTitle}</p>
                  <p className="text-gray-500">
                    Size: {item.size} • SKU: {item.sku} • Qty: {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-[#e00078]">
                  {formatPrice(Number(item.totalPriceUSD))}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t text-xs space-y-1 text-right">
            <p className="text-gray-600">Subtotal: {formatPrice(Number(order.subtotalUSD))}</p>
            <p className="text-emerald-600">Discount: -{formatPrice(Number(order.discountUSD))}</p>
            <p className="text-gray-600">Shipping: {formatPrice(Number(order.shippingUSD))}</p>
            <p className="text-base font-black text-gray-900">
              Total: {formatPrice(Number(order.totalUSD))}
            </p>
          </div>
        </div>

        {/* Timeline & Courier Tracking */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#e00078]" /> Order Timeline
            </h2>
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
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#e00078]" /> Courier Tracking
            </h2>
            {order.shipments.length === 0 ? (
              <p className="text-xs text-gray-500">
                Courier tracking number will appear here once dispatched.
              </p>
            ) : (
              order.shipments.map((s) => (
                <div key={s.id} className="text-xs space-y-1">
                  <p>
                    <strong>Carrier:</strong> {s.carrier}
                  </p>
                  <p>
                    <strong>Tracking #:</strong> {s.trackingNumber || 'Pending assignment'}
                  </p>
                  <p>
                    <strong>Shipment Status:</strong> {s.status}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
