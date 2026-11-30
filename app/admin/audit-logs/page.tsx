'use client';

import React, { useState, useEffect } from 'react';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    fetch('/api/admin/modules?module=audit-logs')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.data?.logs) setLogs(j.data.logs);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Audit Logs &amp; Security Trail</h1>
        <p className="text-xs text-slate-500">Immutable record of administrative &amp; customer actions</p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Action</th>
              <th className="p-3.5">Entity</th>
              <th className="p-3.5">Actor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3.5 text-slate-400 whitespace-nowrap">
                  {new Date(l.createdAt).toLocaleString()}
                </td>
                <td className="p-3.5 font-mono font-bold text-[#e00078]">{l.action}</td>
                <td className="p-3.5">
                  {l.entityType} {l.entityId ? `(${l.entityId.slice(0, 8)}...)` : ''}
                </td>
                <td className="p-3.5">{l.user ? `${l.user.name} (${l.user.email})` : 'System / Guest'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
