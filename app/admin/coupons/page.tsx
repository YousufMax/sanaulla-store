'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  value: string;
  minOrderUSD: string | null;
  expiresAt: string | null;
  isActive?: boolean;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
  const [value, setValue] = useState('15');
  const [minOrderUSD, setMinOrderUSD] = useState('50');
  const [description, setDescription] = useState('');

  const load = async () => {
    const res = await fetch('/api/coupons');
    if (res.ok) setCoupons((await res.json()).data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        discountType,
        value: Number(value),
        minOrderUSD: Number(minOrderUSD || 0),
        description: description || undefined,
      }),
    });
    if (res.ok) {
      setCode('');
      setDescription('');
      load();
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Coupon Management</h1>
        <p className="text-xs text-slate-500">Create and manage percentage &amp; fixed-amount discount codes</p>
      </div>

      <form onSubmit={handleCreate} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
        <input
          type="text"
          required
          placeholder="CODE (e.g. WINTER25)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="border rounded px-3 py-2 bg-transparent uppercase font-bold"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as typeof discountType)}
          className="border rounded px-3 py-2 bg-transparent"
        >
          <option value="PERCENTAGE">Percentage (%)</option>
          <option value="FIXED_AMOUNT">Fixed Amount ($)</option>
        </select>
        <input
          type="number"
          required
          placeholder="Value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <input
          type="number"
          placeholder="Min Order ($)"
          value={minOrderUSD}
          onChange={(e) => setMinOrderUSD(e.target.value)}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <button type="submit" className="bg-[#e00078] text-white font-bold rounded px-4 py-2 flex items-center justify-center gap-1.5">
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Discount</th>
              <th className="p-3.5">Min Order</th>
              <th className="p-3.5">Description</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-mono font-black text-[#e00078]">{c.code}</td>
                <td className="p-3.5 font-bold">
                  {c.discountType === 'PERCENTAGE' ? `${c.value}%` : `$${c.value}`}
                </td>
                <td className="p-3.5">${Number(c.minOrderUSD || 0).toFixed(2)}</td>
                <td className="p-3.5 text-slate-500">{c.description || '—'}</td>
                <td className="p-3.5 text-right">
                  <button type="button" onClick={() => handleDelete(c.id)} className="text-red-500 p-1.5">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
