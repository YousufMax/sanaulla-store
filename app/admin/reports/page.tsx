'use client';

import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

interface ExpenseRow {
  id: string;
  title: string;
  category: string;
  amountUSD: string;
  incurredAt: string;
}

export default function AdminReportsPage() {
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [orders, setOrders] = useState<Array<{ totalUSD: string }>>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Marketing');
  const [amountUSD, setAmountUSD] = useState('50');

  const load = async () => {
    const res = await fetch('/api/admin/modules?module=reports');
    if (res.ok) {
      const d = (await res.json()).data;
      setExpenses(d.expenses);
      setOrders(d.orders);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/modules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleName: 'expense-create',
        title,
        category,
        amountUSD: Number(amountUSD),
      }),
    });
    if (res.ok) {
      setTitle('');
      load();
    }
  };

  const totalRevenue = orders.reduce((s, o) => s + Number(o.totalUSD), 0);
  const totalExpenses = expenses.reduce((s, ex) => s + Number(ex.amountUSD), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Financial Reports &amp; Expenses</h1>
        <p className="text-xs text-slate-500">Revenue, operating expenses &amp; net margin tracking</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="uppercase text-slate-400 font-bold">Total Order Revenue</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">${totalRevenue.toFixed(2)}</p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="uppercase text-slate-400 font-bold">Recorded Expenses</span>
          <p className="text-2xl font-black text-red-500 mt-1">${totalExpenses.toFixed(2)}</p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="uppercase text-slate-400 font-bold">Net Operating Cashflow</span>
          <p className="text-2xl font-black text-[#e00078] mt-1">
            ${(totalRevenue - totalExpenses).toFixed(2)}
          </p>
        </div>
      </div>

      <form onSubmit={handleAddExpense} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <input
          type="text"
          required
          placeholder="Expense Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="border rounded px-3 py-2 bg-transparent">
          <option value="Marketing">Marketing</option>
          <option value="Shipping">Shipping</option>
          <option value="Packaging">Packaging</option>
          <option value="Operations">Operations</option>
        </select>
        <input
          type="number"
          required
          placeholder="Amount USD"
          value={amountUSD}
          onChange={(e) => setAmountUSD(e.target.value)}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <button type="submit" className="bg-[#e00078] text-white font-bold rounded px-4 py-2 flex items-center justify-center gap-1.5">
          <Plus className="w-4 h-4" /> Record Expense
        </button>
      </form>

      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
        <h2 className="text-sm font-bold uppercase tracking-wider">Expense Ledger</h2>
        {expenses.length === 0 ? (
          <p className="text-slate-400">No expenses recorded yet.</p>
        ) : (
          expenses.map((ex) => (
            <div key={ex.id} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <div>
                <span className="font-bold">{ex.title}</span>
                <span className="ml-2 text-slate-400">({ex.category})</span>
              </div>
              <span className="font-bold text-red-500">-${Number(ex.amountUSD).toFixed(2)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
