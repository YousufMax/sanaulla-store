'use client';

import React, { useState, useEffect } from 'react';

interface PaymentRow {
  id: string;
  orderId: string;
  method: string;
  status: string;
  amountUSD: string;
  currency: string;
  createdAt: string;
  order: { orderNumber: string; customerName: string };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [refundOrder, setRefundOrder] = useState<PaymentRow | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/modules?module=payments');
    if (res.ok) setPayments((await res.json()).data.payments);
  };

  useEffect(() => {
    load();
  }, []);

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrder) return;
    const res = await fetch('/api/payments/refund', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: refundOrder.orderId,
        amountUSD: Number(amount),
        reason,
      }),
    });
    if (res.ok) {
      setRefundOrder(null);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Payments &amp; Refunds</h1>
        <p className="text-xs text-slate-500">Transaction ledger &amp; refund processing</p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Amount</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Refund</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3.5 font-mono font-bold">{p.order.orderNumber}</td>
                <td className="p-3.5">{p.order.customerName}</td>
                <td className="p-3.5 font-semibold">{p.method}</td>
                <td className="p-3.5 font-bold text-[#e00078]">${Number(p.amountUSD).toFixed(2)}</td>
                <td className="p-3.5 font-bold">{p.status}</td>
                <td className="p-3.5 text-right">
                  {p.status !== 'REFUNDED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefundOrder(p);
                        setAmount(String(p.amountUSD));
                      }}
                      className="text-xs font-bold text-[#e00078] hover:underline"
                    >
                      Issue Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {refundOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleRefund} className="bg-white dark:bg-slate-900 max-w-md w-full rounded-xl p-6 space-y-4 text-xs border">
            <h2 className="text-base font-black">Refund {refundOrder.order.orderNumber}</h2>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            />
            <input
              type="text"
              required
              placeholder="Refund reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRefundOrder(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#e00078] text-white font-bold rounded">
                Process Refund
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
