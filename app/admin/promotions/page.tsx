'use client';

import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

interface DiscountRow {
  id: string;
  name: string;
  discountType: string;
  value: string;
  appliesTo: string;
  isActive: boolean;
}

interface RewardRow {
  id: string;
  points: number;
  type: string;
  note: string | null;
  user: { name: string; email: string };
}

export default function AdminPromotionsPage() {
  const [discounts, setDiscounts] = useState<DiscountRow[]>([]);
  const [rewards, setRewards] = useState<RewardRow[]>([]);
  const [name, setName] = useState('');
  const [value, setValue] = useState('10');

  const load = async () => {
    const res = await fetch('/api/admin/modules?module=promotions');
    if (res.ok) {
      const d = (await res.json()).data;
      setDiscounts(d.discounts);
      setRewards(d.rewardPoints);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/modules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleName: 'promotion-create',
        name,
        discountType: 'PERCENTAGE',
        value: Number(value),
      }),
    });
    if (res.ok) {
      setName('');
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Promotions &amp; Reward Points</h1>
        <p className="text-xs text-slate-500">Campaign discounts &amp; customer loyalty ledger</p>
      </div>

      <form onSubmit={handleCreate} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-wrap gap-3 text-xs">
        <input
          type="text"
          required
          placeholder="Campaign Name (e.g. Eid Flash Sale)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 min-w-[200px] border rounded px-3 py-2 bg-transparent"
        />
        <input
          type="number"
          required
          placeholder="% Off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-28 border rounded px-3 py-2 bg-transparent"
        />
        <button type="submit" className="bg-[#e00078] text-white font-bold px-4 py-2 rounded flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Create Promotion
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider">Active Campaigns</h2>
          {discounts.length === 0 ? (
            <p className="text-xs text-slate-400">No campaign discounts created yet.</p>
          ) : (
            discounts.map((d) => (
              <div key={d.id} className="flex justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="font-bold">{d.name}</span>
                <span className="text-[#e00078] font-black">{d.value}% OFF</span>
              </div>
            ))
          )}
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider">Reward Points Ledger</h2>
          {rewards.map((rw) => (
            <div key={rw.id} className="flex justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
              <div>
                <span className="font-bold">{rw.user.name}</span>
                <p className="text-[10px] text-slate-400">{rw.note || rw.type}</p>
              </div>
              <span className="font-black text-emerald-600">+{rw.points} pts</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
