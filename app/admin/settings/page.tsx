'use client';

import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';

interface SettingRow {
  id: string;
  key: string;
  value: string;
  group: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [keyInput, setKeyInput] = useState('announcement_banner_text');
  const [valInput, setValInput] = useState('BLESSED FRIDAY SALE: FLAT 30% OFF SUMMER');
  const [toast, setToast] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/modules?module=settings');
    if (res.ok) setSettings((await res.json()).data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/modules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleName: 'setting-upsert',
        key: keyInput,
        value: valInput,
      }),
    });
    if (res.ok) {
      setToast('Setting saved.');
      setTimeout(() => setToast(''), 2500);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Website Content &amp; Settings</h1>
        <p className="text-xs text-slate-500">Manage storefront configuration &amp; promotional banners</p>
      </div>

      {toast && <div className="p-3 rounded bg-emerald-500/10 text-xs text-emerald-600 font-bold">{toast}</div>}

      <form onSubmit={handleSave} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <input
          type="text"
          required
          placeholder="Setting Key"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          className="border rounded px-3 py-2 bg-transparent font-mono"
        />
        <input
          type="text"
          required
          placeholder="Value"
          value={valInput}
          onChange={(e) => setValInput(e.target.value)}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <button type="submit" className="bg-[#e00078] text-white font-bold rounded px-4 py-2 flex items-center justify-center gap-1.5">
          <Save className="w-4 h-4" /> Save Setting
        </button>
      </form>

      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
        {settings.map((s) => (
          <div key={s.id} className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="font-mono font-bold text-[#e00078]">{s.key}</span>
            <span className="font-semibold">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
