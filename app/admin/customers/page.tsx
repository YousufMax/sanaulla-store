'use client';

import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  customerProfile: { loyaltyTier: string } | null;
  orders: Array<{ id: string; orderNumber: string; totalUSD: string; status: string }>;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [note, setNote] = useState('');

  const load = async () => {
    const res = await fetch(`/api/admin/customers?search=${encodeURIComponent(search)}`);
    if (res.ok) setCustomers((await res.json()).data);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleStatus = async (c: CustomerRow) => {
    await fetch(`/api/admin/customers/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    load();
  };

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !note.trim()) return;
    await fetch(`/api/admin/customers/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    setNote('');
    setSelected(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif-heading">Customer Management</h1>
          <p className="text-xs text-slate-500">{customers.length} registered customers</p>
        </div>
        <div className="relative w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-700 bg-transparent rounded-lg"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Tier</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5">Total Spent</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {customers.map((c) => {
              const totalSpent = c.orders.reduce((s, o) => s + Number(o.totalUSD), 0);
              return (
                <tr key={c.id}>
                  <td className="p-3.5">
                    <p className="font-bold">{c.name}</p>
                    <p className="text-[11px] text-slate-400">{c.email}</p>
                  </td>
                  <td className="p-3.5 font-semibold">{c.customerProfile?.loyaltyTier || 'STANDARD'}</td>
                  <td className="p-3.5">{c.orders.length}</td>
                  <td className="p-3.5 font-bold text-[#e00078]">${totalSpent.toFixed(2)}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${c.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'}`}>
                      {c.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelected(c)}
                      className="text-xs font-bold text-[#e00078] hover:underline"
                    >
                      Details / Note
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      className="text-xs font-semibold border px-2.5 py-1 rounded"
                    >
                      {c.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={saveNote} className="bg-white dark:bg-slate-900 max-w-md w-full rounded-xl p-6 space-y-4 text-xs border">
            <h2 className="text-base font-black">{selected.name} — Customer Notes</h2>
            <p className="text-slate-500">Orders: {selected.orders.map((o) => o.orderNumber).join(', ') || 'None'}</p>
            <textarea
              required
              placeholder="Add internal CRM note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full border rounded p-3 bg-transparent"
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 border rounded">
                Close
              </button>
              <button type="submit" className="px-4 py-2 bg-[#e00078] text-white font-bold rounded">
                Save Audit Note
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
