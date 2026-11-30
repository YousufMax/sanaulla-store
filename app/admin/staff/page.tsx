'use client';

import React, { useState, useEffect } from 'react';
import { UserPlus } from 'lucide-react';

interface StaffRow {
  id: string;
  employeeCode: string;
  department: string | null;
  isActive: boolean;
  user: { id: string; name: string; email: string };
  role: { id: string; name: string; slug: string };
}

interface RoleOption {
  id: string;
  name: string;
  slug: string;
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    roleSlug: 'product-manager',
    employeeCode: '',
    department: 'Operations',
  });

  const load = async () => {
    const [sRes, rRes] = await Promise.all([
      fetch('/api/admin/staff'),
      fetch('/api/admin/modules?module=roles'),
    ]);
    if (sRes.ok) {
      setStaff((await sRes.json()).data);
    } else {
      setError('Super Admin / Staff Manage permission required to view staff.');
    }
    if (rRes.ok) setRoles((await rRes.json()).data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ ...form, name: '', email: '', password: '', employeeCode: '' });
      load();
    } else {
      const j = await res.json();
      setError(j?.error?.message || 'Unable to create staff');
    }
  };

  const handleToggle = async (s: StaffRow) => {
    await fetch(`/api/admin/staff/${s.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    load();
  };

  const handleRoleChange = async (s: StaffRow, roleSlug: string) => {
    await fetch(`/api/admin/staff/${s.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roleSlug }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Staff &amp; RBAC Management</h1>
        <p className="text-xs text-slate-500">9 Enterprise Roles with server-side permission enforcement</p>
      </div>

      {error && <div className="p-3 rounded bg-red-500/10 text-xs text-red-500 font-bold">{error}</div>}

      <form onSubmit={handleCreate} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <input
          type="text"
          required
          placeholder="Staff Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <input
          type="email"
          required
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <input
          type="password"
          required
          placeholder="Temporary Password (8+ chars)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <input
          type="text"
          required
          placeholder="Employee Code (e.g. EMP-004)"
          value={form.employeeCode}
          onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
          className="border rounded px-3 py-2 bg-transparent"
        />
        <select
          value={form.roleSlug}
          onChange={(e) => setForm({ ...form, roleSlug: e.target.value })}
          className="border rounded px-3 py-2 bg-transparent"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.slug}>
              {r.name}
            </option>
          ))}
        </select>
        <button type="submit" className="bg-[#e00078] text-white font-bold rounded px-4 py-2 flex items-center justify-center gap-1.5">
          <UserPlus className="w-4 h-4" /> Create Staff
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Staff Member</th>
              <th className="p-3.5">Assigned Role</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="p-3.5 font-mono font-bold">{s.employeeCode}</td>
                <td className="p-3.5">
                  <p className="font-bold">{s.user.name}</p>
                  <p className="text-[11px] text-slate-400">{s.user.email}</p>
                </td>
                <td className="p-3.5">
                  <select
                    value={s.role.slug}
                    onChange={(e) => handleRoleChange(s, e.target.value)}
                    className="border rounded px-2 py-1 bg-transparent text-xs font-semibold"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.slug}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'}`}>
                    {s.isActive ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggle(s)}
                    className="border px-3 py-1 rounded font-semibold hover:border-[#e00078]"
                  >
                    {s.isActive ? 'Deactivate' : 'Activate'}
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
