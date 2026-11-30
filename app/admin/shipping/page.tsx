'use client';

import React, { useState, useEffect } from 'react';

interface ZoneRow {
  id: string;
  name: string;
  countries: string[];
  methods: Array<{
    id: string;
    name: string;
    carrier: string;
    baseCostUSD: string;
    freeAboveUSD: string | null;
    isActive: boolean;
  }>;
}

export default function AdminShippingPage() {
  const [zones, setZones] = useState<ZoneRow[]>([]);
  const [toast, setToast] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/modules?module=shipping');
    if (res.ok) setZones((await res.json()).data);
  };

  useEffect(() => {
    load();
  }, []);

  const updateMethod = async (methodId: string, baseCostUSD: number, freeAboveUSD: number | null, isActive: boolean) => {
    const res = await fetch('/api/admin/modules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleName: 'shipping-update',
        methodId,
        baseCostUSD,
        freeAboveUSD,
        isActive,
      }),
    });
    if (res.ok) {
      setToast('Shipping rate updated.');
      setTimeout(() => setToast(''), 2500);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Shipping Zones &amp; Rates</h1>
        <p className="text-xs text-slate-500">Configure Dhaka Delivery, Outside Dhaka &amp; International thresholds</p>
      </div>

      {toast && <div className="p-3 rounded bg-emerald-500/10 text-xs text-emerald-600 font-bold">{toast}</div>}

      <div className="space-y-4">
        {zones.map((z) => (
          <div key={z.id} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
            <h2 className="text-sm font-black uppercase tracking-wider">{z.name}</h2>
            <div className="space-y-3">
              {z.methods.map((m) => (
                <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded border border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <p className="font-bold">{m.name}</p>
                    <p className="text-slate-400">Carrier: {m.carrier}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>Base: <strong>${Number(m.baseCostUSD).toFixed(2)}</strong></span>
                    <span>Free above: <strong>{m.freeAboveUSD ? `$${Number(m.freeAboveUSD).toFixed(2)}` : 'N/A'}</strong></span>
                    <button
                      type="button"
                      onClick={() => updateMethod(m.id, Number(m.baseCostUSD), m.freeAboveUSD ? Number(m.freeAboveUSD) : null, !m.isActive)}
                      className={`px-3 py-1 rounded font-bold ${m.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-200 text-slate-600'}`}
                    >
                      {m.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
