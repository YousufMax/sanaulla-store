'use client';

import React, { useState, useEffect } from 'react';
import { ArrowDownLeft, ArrowUpRight, Sliders } from 'lucide-react';

interface InventoryRow {
  id: string;
  quantityAvailable: number;
  quantityReserved: number;
  reorderPoint: number;
  variant: {
    sku: string;
    size: string;
    product: { title: string };
  };
}

interface MovementRow {
  id: string;
  type: string;
  quantity: number;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  inventory: { variant: { sku: string; size: string } };
  user: { name: string } | null;
}

export default function AdminInventoryPage() {
  const [inventories, setInventories] = useState<InventoryRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [adjustTarget, setAdjustTarget] = useState<InventoryRow | null>(null);
  const [adjustType, setAdjustType] = useState<'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT'>('INBOUND');
  const [adjustQty, setAdjustQty] = useState('10');
  const [adjustNotes, setAdjustNotes] = useState('');

  const load = async () => {
    const res = await fetch(`/api/admin/inventory?filter=${filter}`);
    if (res.ok) {
      const d = (await res.json()).data;
      setInventories(d.inventories);
      setMovements(d.movements);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const res = await fetch('/api/admin/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inventoryId: adjustTarget.id,
        type: adjustType,
        quantity: Number(adjustQty),
        notes: adjustNotes || undefined,
      }),
    });
    if (res.ok) {
      setAdjustTarget(null);
      setAdjustNotes('');
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif-heading">Inventory &amp; Stock Control</h1>
          <p className="text-xs text-slate-500">Variant-level stock, inbound/outbound &amp; audit trail</p>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          {(['all', 'low', 'out'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-full border uppercase ${
                filter === f ? 'bg-[#e00078] text-white border-[#e00078]' : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              {f === 'all' ? 'All Variants' : f === 'low' ? 'Low Stock' : 'Out of Stock'}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">SKU / Size</th>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Available</th>
              <th className="p-3.5">Reserved</th>
              <th className="p-3.5 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {inventories.map((inv) => (
              <tr key={inv.id}>
                <td className="p-3.5 font-mono font-bold">
                  {inv.variant.sku} <span className="text-slate-400">({inv.variant.size})</span>
                </td>
                <td className="p-3.5 font-semibold">{inv.variant.product.title}</td>
                <td className="p-3.5">
                  <span className={`font-black ${inv.quantityAvailable <= inv.reorderPoint ? 'text-red-500' : 'text-emerald-600'}`}>
                    {inv.quantityAvailable}
                  </span>
                </td>
                <td className="p-3.5">{inv.quantityReserved}</td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => setAdjustTarget(inv)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#e00078] hover:underline"
                  >
                    <Sliders className="w-3.5 h-3.5" /> Adjust Stock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stock Movement History */}
      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Recent Stock Movements</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {movements.map((m) => (
            <div key={m.id} className="py-2.5 flex justify-between items-center">
              <div className="flex items-center gap-2">
                {m.quantity >= 0 ? (
                  <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-red-500" />
                )}
                <div>
                  <span className="font-mono font-bold">{m.inventory.variant.sku}</span>
                  <span className="ml-2 text-slate-400">{m.notes || m.type}</span>
                </div>
              </div>
              <div className="text-right">
                <span className={`font-black ${m.quantity >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {new Date(m.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleAdjust} className="bg-white dark:bg-slate-900 max-w-md w-full rounded-xl p-6 space-y-4 text-xs border">
            <h2 className="text-base font-black">Adjust Stock — {adjustTarget.variant.sku}</h2>
            <select
              value={adjustType}
              onChange={(e) => setAdjustType(e.target.value as typeof adjustType)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            >
              <option value="INBOUND">Stock In (Add)</option>
              <option value="OUTBOUND">Stock Out (Deduct)</option>
              <option value="ADJUSTMENT">Exact Count Override</option>
            </select>
            <input
              type="number"
              required
              min="1"
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            />
            <input
              type="text"
              placeholder="Reason / Reference note"
              value={adjustNotes}
              onChange={(e) => setAdjustNotes(e.target.value)}
              className="w-full border rounded px-3 py-2 bg-transparent"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustTarget(null)} className="px-4 py-2 border rounded">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#e00078] text-white font-bold rounded">
                Apply Movement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
