'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, CheckCircle2, Ruler, X } from 'lucide-react';

interface SizeOptionRow {
  id?: string;
  label: string;
  code: string;
  sortOrder: number;
  isActive: boolean;
}

interface SizeProfileRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  options: SizeOptionRow[];
  _count: { categories: number; products: number };
}

export default function AdminSizesPage() {
  const [profiles, setProfiles] = useState<SizeProfileRow[]>([]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newOptionsText, setNewOptionsText] = useState('XS, S, M, L, XL, XXL');
  const [newOptionInputs, setNewOptionInputs] = useState<Record<string, string>>({});

  const load = async () => {
    const res = await fetch('/api/admin/sizes');
    if (res.ok) {
      const json = await res.json();
      setProfiles(json.data);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const options = newOptionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => ({ label, code: label.toUpperCase(), sortOrder: idx, isActive: true }));

    const res = await fetch('/api/admin/sizes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName, description: newDesc || null, options }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Unable to create size profile');
      return;
    }
    setShowCreate(false);
    setNewName('');
    setNewDesc('');
    showToast(`Created "${json.data.name}"`);
    load();
  };

  const saveOptions = async (profile: SizeProfileRow, nextOptions: SizeOptionRow[]) => {
    setError('');
    const res = await fetch('/api/admin/sizes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: profile.id,
        options: nextOptions.map((o, idx) => ({
          label: o.label,
          code: o.code || o.label.toUpperCase(),
          sortOrder: idx,
          isActive: o.isActive,
        })),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Failed to update size options');
      return;
    }
    showToast(`Updated "${profile.name}"`);
    load();
  };

  const handleAddOption = async (profile: SizeProfileRow) => {
    const label = (newOptionInputs[profile.id] || '').trim();
    if (!label) return;
    const next = [
      ...profile.options,
      { label, code: label.toUpperCase(), sortOrder: profile.options.length, isActive: true },
    ];
    await saveOptions(profile, next);
    setNewOptionInputs((prev) => ({ ...prev, [profile.id]: '' }));
  };

  const handleDeleteProfile = async (profile: SizeProfileRow) => {
    setError('');
    const res = await fetch(`/api/admin/sizes?id=${profile.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Cannot delete size profile');
      return;
    }
    showToast(`Deleted "${profile.name}"`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-white">
            Size Profile Management
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
            Create reusable category size systems (Apparel, Kids, Footwear, Unstitched, or Custom)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold px-4 py-2.5 rounded-full hover:opacity-90 transition shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          New Size Profile
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/12 border border-red-500/25 text-xs font-semibold text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 shadow-sm space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
              <div className="flex items-center gap-2.5">
                <Ruler className="w-4 h-4 text-[#6E6E73]" />
                <div>
                  <h2 className="text-sm font-semibold">{profile.name}</h2>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                    {profile._count.categories} categories · {profile._count.products} products
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteProfile(profile)}
                className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-red-600 dark:text-red-400 hover:bg-red-500/10"
                title="Delete unused profile"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {profile.options.map((opt, idx) => (
                <div
                  key={`${opt.code}-${idx}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border ${
                    opt.isActive
                      ? 'bg-[#F5F5F7] dark:bg-white/[0.08] border-black/[0.08] dark:border-white/[0.12] font-medium'
                      : 'opacity-45 border-dashed border-black/[0.15]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const copy = [...profile.options];
                      [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
                      saveOptions(profile, copy);
                    }}
                    className="text-[#6E6E73] hover:text-[#1D1D1F] disabled:opacity-20"
                    title="Move left"
                  >
                    <ArrowUp className="w-3 h-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === profile.options.length - 1}
                    onClick={() => {
                      const copy = [...profile.options];
                      [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                      saveOptions(profile, copy);
                    }}
                    className="text-[#6E6E73] hover:text-[#1D1D1F] disabled:opacity-20"
                    title="Move right"
                  >
                    <ArrowDown className="w-3 h-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const copy = profile.options.map((o, i) =>
                        i === idx ? { ...o, isActive: !o.isActive } : o
                      );
                      saveOptions(profile, copy);
                    }}
                    className="text-[10px] text-[#6E6E73] hover:text-[#e00078]"
                    title={opt.isActive ? 'Disable size' : 'Enable size'}
                  >
                    {opt.isActive ? '×' : '+'}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Add size (e.g. 3XL or 44)"
                value={newOptionInputs[profile.id] || ''}
                onChange={(e) =>
                  setNewOptionInputs((prev) => ({ ...prev, [profile.id]: e.target.value }))
                }
                className="flex-1 border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30 text-xs"
              />
              <button
                type="button"
                onClick={() => handleAddOption(profile)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProfile}
            className="bg-white dark:bg-[#1C1C1E] max-w-md w-full rounded-2xl p-6 space-y-4 text-xs border border-black/[0.08] shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-black/[0.06]">
              <h2 className="text-base font-semibold">New Size Profile</h2>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#6E6E73]">Profile Name *</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Women's Footwear"
                className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#6E6E73]">
                Size Options (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={newOptionsText}
                onChange={(e) => setNewOptionsText(e.target.value)}
                placeholder="36, 37, 38, 39, 40, 41"
                className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#6E6E73]">Description</label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-full border border-black/[0.12]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold"
              >
                Create Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
