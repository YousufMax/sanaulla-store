'use client';

import React, { useState, useEffect } from 'react';
import { Download, Search, FileText } from 'lucide-react';
import type { FinancialSummary } from '@/lib/erp/finance';

export default function AdminErpFinancePage() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'custom'>('daily');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<FinancialSummary | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    query: string;
    barcodeSvg: string;
    qrSvg: string;
    orders: Array<{ id: string; orderNumber: string; customerName: string; status: string; totalUSD: string }>;
    variants: Array<{ sku: string; size: string; product: { title: string }; inventory: { quantityAvailable: number } | null }>;
  } | null>(null);

  const loadFinance = async () => {
    const params = new URLSearchParams({ period });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/admin/erp/finance?${params.toString()}`);
    if (res.ok) setReport((await res.json()).data);
  };

  useEffect(() => {
    loadFinance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, from, to]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    const res = await fetch(`/api/admin/erp/lookup?q=${encodeURIComponent(lookupQuery.trim())}`);
    if (res.ok) setLookupResult((await res.json()).data);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif-heading">ERP Financial Management &amp; P&amp;L</h1>
          <p className="text-xs text-slate-500">
            Strict accounting: Cancelled orders excluded; pending orders never counted as collected cash.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(['daily', 'weekly', 'monthly', 'custom'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-full font-bold uppercase border ${
                period === p ? 'bg-[#e00078] text-white border-[#e00078]' : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
          <a
            href={`/api/admin/erp/finance?period=${period}&format=csv`}
            className="inline-flex items-center gap-1.5 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-lg font-bold"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </a>
        </div>
      </div>

      {period === 'custom' && (
        <div className="flex items-center gap-3 text-xs">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded px-3 py-1.5 bg-transparent" />
          <span>to</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded px-3 py-1.5 bg-transparent" />
        </div>
      )}

      {report && (
        <>
          {/* Strict Financial KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
            {[
              { label: 'Booked Sales', val: report.bookedSalesUSD, color: 'text-blue-500' },
              { label: 'Delivered Revenue', val: report.deliveredRevenueUSD, color: 'text-emerald-500' },
              { label: 'Cash Collection', val: report.cashCollectionUSD, color: 'text-emerald-600' },
              { label: 'Outstanding Balance', val: report.outstandingBalanceUSD, color: 'text-amber-500' },
              { label: 'COGS (Delivered)', val: report.cogsUSD, color: 'text-slate-500' },
              { label: 'Operating Expenses', val: report.operatingExpensesUSD, color: 'text-red-500' },
              { label: 'Delivery Expenses', val: report.deliveryExpensesUSD, color: 'text-orange-500' },
              { label: 'Gateway Charges', val: report.gatewayChargesUSD, color: 'text-purple-500' },
              { label: 'Gross Profit', val: report.grossProfitUSD, color: 'text-emerald-600' },
              { label: 'Net Profit', val: report.netProfitUSD, color: 'text-[#e00078]' },
            ].map((k) => (
              <div key={k.label} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold uppercase text-slate-400">{k.label}</span>
                <p className={`text-xl font-black mt-1 ${k.color}`}>${k.val.toFixed(2)}</p>
              </div>
            ))}
          </div>

          {/* Barcode & Order Lookup */}
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Barcode / QR / Order / SKU Lookup
            </h2>
            <form onSubmit={handleLookup} className="flex gap-2 max-w-lg text-xs">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Scan or enter Order #, Tracking #, or SKU..."
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border rounded bg-transparent"
                />
              </div>
              <button type="submit" className="bg-[#e00078] text-white font-bold px-5 py-2 rounded uppercase">
                Lookup
              </button>
            </form>

            {lookupResult && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="space-y-3">
                  <div className="flex items-center gap-4 bg-white p-3 rounded border w-fit">
                    <div dangerouslySetInnerHTML={{ __html: lookupResult.barcodeSvg }} />
                    <div dangerouslySetInnerHTML={{ __html: lookupResult.qrSvg }} />
                  </div>
                  <p className="text-slate-400">
                    Matched {lookupResult.orders.length} order(s) and {lookupResult.variants.length} SKU variant(s).
                  </p>
                </div>

                <div className="space-y-2">
                  {lookupResult.orders.map((o) => (
                    <div key={o.id} className="p-3 rounded border flex justify-between items-center">
                      <div>
                        <span className="font-mono font-bold">{o.orderNumber}</span>
                        <p className="text-slate-400">{o.customerName} — {o.status}</p>
                      </div>
                      <a
                        href={`/api/orders/${o.id}/invoice`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 bg-black text-white px-3 py-1.5 rounded font-bold"
                      >
                        <FileText className="w-3.5 h-3.5" /> A4 Invoice
                      </a>
                    </div>
                  ))}
                  {lookupResult.variants.map((v) => (
                    <div key={v.sku} className="p-3 rounded border flex justify-between">
                      <span className="font-mono font-bold">{v.sku} ({v.size})</span>
                      <span>Stock: <strong>{v.inventory?.quantityAvailable ?? 0}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Income & Expense Records */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
              <h2 className="text-sm font-bold uppercase tracking-wider">Income Records (Booked Orders)</h2>
              {report.incomeRecords.map((inc) => (
                <div key={inc.orderNumber} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div>
                    <span className="font-mono font-bold">{inc.orderNumber}</span>
                    <span className="ml-2 text-slate-400">{inc.status} ({inc.paymentStatus})</span>
                  </div>
                  <span className="font-bold text-emerald-600">+${inc.amountUSD.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
              <h2 className="text-sm font-bold uppercase tracking-wider">Expense Records</h2>
              {report.expenseRecords.length === 0 ? (
                <p className="text-slate-400">No expenses recorded in this period.</p>
              ) : (
                report.expenseRecords.map((ex) => (
                  <div key={ex.id} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <div>
                      <span className="font-bold">{ex.title}</span>
                      <span className="ml-2 text-slate-400">({ex.category})</span>
                    </div>
                    <span className="font-bold text-red-500">-${ex.amountUSD.toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
