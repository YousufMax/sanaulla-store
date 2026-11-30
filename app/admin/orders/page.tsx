'use client';

import React, { useState, useEffect } from 'react';
import { Truck, Printer, FileText } from 'lucide-react';

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  status: string;
  paymentStatus: string;
  totalUSD: string;
  createdAt: string;
  shipments: Array<{ carrier: string; trackingNumber: string | null }>;
}

const ORDER_STATUSES = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [courierModalOrder, setCourierModalOrder] = useState<AdminOrderRow | null>(null);
  const [carrier, setCarrier] = useState('DHL Express');
  const [trackingNumber, setTrackingNumber] = useState('');

  const loadOrders = async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    if (res.ok) {
      setOrders((await res.json()).data);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setToast(`Order updated to ${status}`);
      setTimeout(() => setToast(''), 3000);
      loadOrders();
    }
  };

  const handleAssignCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courierModalOrder) return;
    const res = await fetch('/api/admin/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: courierModalOrder.id,
        carrier,
        trackingNumber,
      }),
    });
    if (res.ok) {
      setCourierModalOrder(null);
      setTrackingNumber('');
      setToast('Courier assigned and shipment notification sent.');
      setTimeout(() => setToast(''), 3000);
      loadOrders();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif-heading">Order Management</h1>
          <p className="text-xs text-slate-500">Full lifecycle fulfillment, courier dispatch &amp; returns</p>
        </div>

        <input
          type="text"
          placeholder="Search order # or customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-xs border border-slate-300 dark:border-slate-700 bg-transparent rounded-lg px-3 py-2 w-64"
        />
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
        {ORDER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-full border transition ${
              statusFilter === st
                ? 'bg-[#e00078] text-white border-[#e00078]'
                : 'border-slate-200 dark:border-slate-700 hover:border-[#e00078]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-600">
          {toast}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Tracking</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3.5 font-mono font-bold">{o.orderNumber}</td>
                <td className="p-3.5">
                  <span className="font-semibold block">{o.customerName}</span>
                  <span className="text-[10px] text-slate-400">{o.customerEmail}</span>
                </td>
                <td className="p-3.5 font-bold text-[#e00078]">${Number(o.totalUSD).toFixed(2)}</td>
                <td className="p-3.5">
                  <select
                    value={o.status}
                    onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                    className="text-[11px] font-bold border border-slate-300 dark:border-slate-700 bg-transparent rounded px-2 py-1"
                  >
                    {ORDER_STATUSES.filter((s) => s !== 'ALL').map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5 text-[11px]">
                  {o.shipments[0]?.trackingNumber ? (
                    <span className="font-mono text-emerald-600 font-bold">
                      {o.shipments[0].carrier}: {o.shipments[0].trackingNumber}
                    </span>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </td>
                <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setCourierModalOrder(o)}
                    title="Assign Courier & Tracking"
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-[#e00078]"
                  >
                    <Truck className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`/api/orders/${o.id}/invoice`}
                    target="_blank"
                    rel="noreferrer"
                    title="Print Invoice"
                    className="inline-block p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-[#e00078]"
                  >
                    <FileText className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`/api/admin/orders/${o.id}/courier-slip`}
                    target="_blank"
                    rel="noreferrer"
                    title="Print Courier Slip"
                    className="inline-block p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-[#e00078]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {courierModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignCourier}
            className="bg-white dark:bg-slate-900 max-w-md w-full rounded-xl p-6 space-y-4 text-xs border border-slate-200 dark:border-slate-800"
          >
            <h2 className="text-base font-black">
              Assign Courier for {courierModalOrder.orderNumber}
            </h2>
            <input
              type="text"
              required
              placeholder="Carrier (e.g. DHL Express, Steadfast, TCS)"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            />
            <input
              type="text"
              required
              placeholder="Tracking Number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCourierModalOrder(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#e00078] text-white font-bold rounded">
                Dispatch &amp; Notify
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
