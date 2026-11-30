'use client';

import React, { useState, useEffect } from 'react';
import { Award } from 'lucide-react';

interface AnalyticsPayload {
  brandAnalytics: Array<{ brand: string; units: number; revenueUSD: number }>;
  categoryAnalytics: Array<{ category: string; units: number; revenueUSD: number }>;
  inventoryValuation: {
    totalVariants: number;
    totalUnits: number;
    retailValuationUSD: number;
    estimatedCostUSD: number;
  };
  couponAnalytics: Array<{ code: string; usedCount: number; discountType: string; value: string }>;
  paymentAnalytics: Array<{ method: string; status: string; count: number; amountUSD: number }>;
  deliveryAnalytics: Array<{ carrier: string; status: string; count: number }>;
}

interface LoyaltyPayload {
  rules: { earnRate: string; redeemRate: string; expiryDays: number };
  balances: Array<{ userId: string; name: string; email: string; points: number; brandCoinsValueUSD: number }>;
}

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loyalty, setLoyalty] = useState<LoyaltyPayload | null>(null);
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustPoints, setAdjustPoints] = useState('50');
  const [adjustType, setAdjustType] = useState<'EARNED' | 'REDEEMED' | 'ADJUSTED'>('EARNED');
  const [adjustNote, setAdjustNote] = useState('VIP Loyalty Bonus');

  const loadAll = async () => {
    const [aRes, lRes] = await Promise.all([
      fetch('/api/admin/erp/analytics'),
      fetch('/api/admin/erp/loyalty'),
    ]);
    if (aRes.ok) setAnalytics((await aRes.json()).data);
    if (lRes.ok) {
      const ld = (await lRes.json()).data;
      setLoyalty(ld);
      if (!adjustUserId && ld.balances[0]) setAdjustUserId(ld.balances[0].userId);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLoyaltyAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/erp/loyalty', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: adjustUserId,
        type: adjustType,
        points: Number(adjustPoints),
        note: adjustNote,
      }),
    });
    if (res.ok) loadAll();
  };

  if (!analytics) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading ERP analytics...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Business Analytics &amp; Loyalty ERP</h1>
        <p className="text-xs text-slate-500">
          Brand, Category, Inventory Valuation, Coupon, Payment, Delivery &amp; Brand Coins analytics
        </p>
      </div>

      {/* Inventory Valuation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase text-slate-400">Active Variants</span>
          <p className="text-xl font-black mt-1">{analytics.inventoryValuation.totalVariants}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase text-slate-400">Units on Hand</span>
          <p className="text-xl font-black mt-1">{analytics.inventoryValuation.totalUnits}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase text-slate-400">Retail Valuation</span>
          <p className="text-xl font-black text-[#e00078] mt-1">
            ${analytics.inventoryValuation.retailValuationUSD.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="text-[10px] font-bold uppercase text-slate-400">Est. Cost Valuation</span>
          <p className="text-xl font-black text-emerald-600 mt-1">
            ${analytics.inventoryValuation.estimatedCostUSD.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Brand & Category Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider">Brand Revenue Analytics</h2>
          {analytics.brandAnalytics.length === 0 ? (
            <p className="text-slate-400">No brand order data yet.</p>
          ) : (
            analytics.brandAnalytics.map((b) => (
              <div key={b.brand} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="font-bold">{b.brand}</span>
                <span>
                  {b.units} units — <strong className="text-[#e00078]">${b.revenueUSD.toFixed(2)}</strong>
                </span>
              </div>
            ))
          )}
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider">Category Revenue Analytics</h2>
          {analytics.categoryAnalytics.length === 0 ? (
            <p className="text-slate-400">No category order data yet.</p>
          ) : (
            analytics.categoryAnalytics.map((c) => (
              <div key={c.category} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="font-bold">{c.category}</span>
                <span>
                  {c.units} units — <strong className="text-[#e00078]">${c.revenueUSD.toFixed(2)}</strong>
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Coupon, Payment & Delivery Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wider">Coupon Analytics</h2>
          {analytics.couponAnalytics.map((c) => (
            <div key={c.code} className="flex justify-between">
              <span className="font-mono font-bold text-[#e00078]">{c.code}</span>
              <span>{c.usedCount} redemptions</span>
            </div>
          ))}
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wider">Payment Analytics</h2>
          {analytics.paymentAnalytics.length === 0 ? (
            <p className="text-slate-400">No payment records yet.</p>
          ) : (
            analytics.paymentAnalytics.map((p, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {p.method} ({p.status})
                </span>
                <strong>
                  {p.count} (${p.amountUSD.toFixed(2)})
                </strong>
              </div>
            ))
          )}
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wider">Delivery Analytics</h2>
          {analytics.deliveryAnalytics.length === 0 ? (
            <p className="text-slate-400">No shipments dispatched yet.</p>
          ) : (
            analytics.deliveryAnalytics.map((d, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {d.carrier} ({d.status})
                </span>
                <strong>{d.count}</strong>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Reward Points & Brand Coins Manager */}
      {loyalty && (
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Award className="w-4 h-4 text-[#dca626]" /> Reward Points &amp; Brand Coins
            </h2>
            <span className="text-slate-400">
              {loyalty.rules.earnRate} • {loyalty.rules.redeemRate}
            </span>
          </div>

          <form onSubmit={handleLoyaltyAdjust} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <select
              value={adjustUserId}
              onChange={(e) => setAdjustUserId(e.target.value)}
              className="border rounded px-3 py-2 bg-transparent"
            >
              {loyalty.balances.map((b) => (
                <option key={b.userId} value={b.userId}>
                  {b.name} ({b.points} pts)
                </option>
              ))}
            </select>
            <select
              value={adjustType}
              onChange={(e) => setAdjustType(e.target.value as typeof adjustType)}
              className="border rounded px-3 py-2 bg-transparent"
            >
              <option value="EARNED">Earn Points</option>
              <option value="REDEEMED">Redeem Points</option>
              <option value="ADJUSTED">Admin Adjustment</option>
            </select>
            <input
              type="number"
              min="1"
              required
              value={adjustPoints}
              onChange={(e) => setAdjustPoints(e.target.value)}
              className="border rounded px-3 py-2 bg-transparent"
            />
            <input
              type="text"
              required
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              className="border rounded px-3 py-2 bg-transparent"
            />
            <button type="submit" className="bg-[#e00078] text-white font-bold rounded px-4 py-2">
              Update Balance
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
