'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, Send } from 'lucide-react';

interface IntegrationRow {
  id: string;
  name: string;
  status: 'CONNECTED' | 'NOT_CONNECTED' | 'CONFIGURATION_REQUIRED' | 'ERROR';
  lastSuccessfulSync?: string | null;
  details: string;
}

export default function AdminIntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationRow[]>([]);
  const [actionResult, setActionResult] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/erp/integrations');
    if (res.ok) setIntegrations((await res.json()).data);
  };

  useEffect(() => {
    load();
  }, []);

  const triggerAction = async (payload: Record<string, string>) => {
    setActionResult('');
    const res = await fetch('/api/admin/erp/integrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setActionResult(JSON.stringify(json.data || json.error));
    load();
  };

  const badgeClass = (st: IntegrationRow['status']) => {
    if (st === 'CONNECTED') return 'bg-emerald-500/15 text-emerald-600';
    if (st === 'CONFIGURATION_REQUIRED') return 'bg-amber-500/15 text-amber-600';
    if (st === 'ERROR') return 'bg-red-500/15 text-red-500';
    return 'bg-slate-200 text-slate-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif-heading">Integration Status Center</h1>
          <p className="text-xs text-slate-500">
            Live connectivity diagnostics (API secrets are never exposed to the client)
          </p>
        </div>

        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => triggerAction({ action: 'sync-sheets', entity: 'orders' })}
            className="inline-flex items-center gap-1.5 border border-slate-300 dark:border-slate-700 font-bold px-3.5 py-2 rounded-lg hover:border-[#e00078]"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync Orders to Sheets
          </button>
          <button
            type="button"
            onClick={() => triggerAction({ action: 'test-telegram' })}
            className="inline-flex items-center gap-1.5 bg-[#e00078] text-white font-bold px-3.5 py-2 rounded-lg"
          >
            <Send className="w-3.5 h-3.5" /> Test Telegram Alert
          </button>
        </div>
      </div>

      {actionResult && (
        <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono break-all">
          {actionResult}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((intg) => (
          <div
            key={intg.id}
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">{intg.name}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${badgeClass(intg.status)}`}>
                {intg.status}
              </span>
            </div>
            <p className="text-slate-500">{intg.details}</p>
            <p className="text-[10px] text-slate-400">
              Last Successful Sync:{' '}
              {intg.lastSuccessfulSync
                ? new Date(intg.lastSuccessfulSync).toLocaleString()
                : 'Never'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
