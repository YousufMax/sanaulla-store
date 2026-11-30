'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Archive,
  RotateCcw,
  Trash2,
  ArrowRightLeft,
  FolderTree,
  CheckCircle2,
  X,
  ArrowUp,
  ArrowDown,
  Pencil,
  PackagePlus,
  Search,
  Star,
} from 'lucide-react';

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sizeProfileId: string | null;
  sortOrder: number;
  isActive: boolean;
  parent: { id: string; name: string } | null;
  sizeProfile: { id: string; name: string } | null;
  _count: { products: number; children: number };
}

interface SizeProfileOption {
  id: string;
  name: string;
}

interface ProductPickerItem {
  id: string;
  title: string;
  skuPrefix: string;
  categoryId: string;
  isFeatured: boolean;
  sortOrder: number;
  category: { id: string; name: string };
  brand: { id: string; name: string };
  images: Array<{ url: string }>;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [sizeProfiles, setSizeProfiles] = useState<SizeProfileOption[]>([]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  // Create / Edit Category modal
  const [showModal, setShowModal] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    parentId: '',
    sizeProfileId: '',
    sortOrder: '0',
  });

  // Reassign all products modal
  const [reassignModal, setReassignModal] = useState<CategoryRow | null>(null);
  const [targetCategoryId, setTargetCategoryId] = useState('');

  // Select / Assign specific products modal
  const [assignModal, setAssignModal] = useState<CategoryRow | null>(null);
  const [allProducts, setAllProducts] = useState<ProductPickerItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [savingAssign, setSavingAssign] = useState(false);

  const load = async () => {
    const res = await fetch('/api/admin/categories');
    if (res.ok) {
      const json = await res.json();
      setCategories(json.data.categories);
      setSizeProfiles(json.data.sizeProfiles);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openCreateModal = () => {
    setEditingCat(null);
    setForm({
      name: '',
      slug: '',
      description: '',
      parentId: '',
      sizeProfileId: '',
      sortOrder: String(categories.length),
    });
    setShowModal(true);
  };

  const openEditModal = (cat: CategoryRow) => {
    setEditingCat(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      parentId: cat.parentId || '',
      sizeProfileId: cat.sizeProfileId || '',
      sortOrder: String(cat.sortOrder),
    });
    setShowModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      ...(editingCat ? { id: editingCat.id } : {}),
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      description: form.description.trim() || null,
      parentId: form.parentId || null,
      sizeProfileId: form.sizeProfileId || null,
      sortOrder: Math.max(0, Number(form.sortOrder) || 0),
    };

    const res = await fetch('/api/admin/categories', {
      method: editingCat ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Failed to save category');
      return;
    }
    setShowModal(false);
    setEditingCat(null);
    showToast(editingCat ? `Updated "${payload.name}"` : `Created "${payload.name}"`);
    load();
  };

  const handleMoveOrder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const items = reordered.map((c, idx) => ({ id: c.id, sortOrder: idx + 1 }));
    setCategories(reordered.map((c, idx) => ({ ...c, sortOrder: idx + 1 })));

    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder', items }),
    });
    if (res.ok) {
      showToast(`Moved "${moved.name}" to position #${targetIndex + 1}`);
      load();
    } else {
      setError('Failed to reorder categories');
      load();
    }
  };

  const handleAssignSizeProfile = async (catId: string, sizeProfileId: string) => {
    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: catId, sizeProfileId: sizeProfileId || null }),
    });
    if (res.ok) {
      showToast('Default size profile updated');
      load();
    }
  };

  const handleToggleArchive = async (cat: CategoryRow) => {
    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: cat.id, isActive: !cat.isActive }),
    });
    if (res.ok) {
      showToast(cat.isActive ? `Archived "${cat.name}"` : `Restored "${cat.name}"`);
      load();
    }
  };

  const handleDelete = async (cat: CategoryRow) => {
    setError('');
    const res = await fetch(`/api/admin/categories?id=${cat.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Cannot delete category');
      return;
    }
    showToast(`Deleted "${cat.name}"`);
    load();
  };

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignModal || !targetCategoryId) return;
    setError('');
    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reassign',
        sourceCategoryId: reassignModal.id,
        targetCategoryId,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Failed to reassign products');
      return;
    }
    showToast(`Moved ${json.data.movedCount} product(s)`);
    setReassignModal(null);
    load();
  };

  const openAssignProductsModal = async (cat: CategoryRow) => {
    setAssignModal(cat);
    setProductSearch('');
    setSelectedProductIds(new Set());
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/admin/products');
      if (res.ok) {
        const json = await res.json();
        setAllProducts(json.data.products || []);
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  const toggleProductSelection = (id: string) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAssignSelectedProducts = async () => {
    if (!assignModal || selectedProductIds.size === 0) return;
    setSavingAssign(true);
    setError('');
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'assignProducts',
          targetCategoryId: assignModal.id,
          productIds: Array.from(selectedProductIds),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Failed to assign products');
        return;
      }
      showToast(`Assigned ${json.data.assignedCount} product(s) to "${assignModal.name}"`);
      setAssignModal(null);
      load();
    } finally {
      setSavingAssign(false);
    }
  };

  const handleToggleProductFeatured = async (prod: ProductPickerItem) => {
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: prod.id, isFeatured: !prod.isFeatured }),
    });
    if (res.ok) {
      setAllProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, isFeatured: !p.isFeatured } : p))
      );
      showToast(
        !prod.isFeatured
          ? `"${prod.title}" pinned as Featured (shows first)`
          : `Removed Featured pin from "${prod.title}"`
      );
    }
  };

  const filteredPickerProducts = allProducts.filter((p) => {
    if (!productSearch.trim()) return true;
    const q = productSearch.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.skuPrefix.toLowerCase().includes(q) ||
      p.category.name.toLowerCase().includes(q) ||
      p.brand.name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-white">
            Category Hierarchy &amp; Storefront Order
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
            Position #1 appears first on the homepage and last position appears last. Click{' '}
            <strong>Select Products</strong> on any category to assign items directly.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold px-4 py-2.5 rounded-full hover:opacity-90 transition shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          New Category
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

      <div className="overflow-x-auto rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[#6E6E73] dark:text-[#8E8E93] uppercase text-[10px] tracking-wider bg-black/[0.015] dark:bg-white/[0.02]">
              <th className="p-4 font-semibold">Homepage Order</th>
              <th className="p-4 font-semibold">Category</th>
              <th className="p-4 font-semibold">Parent</th>
              <th className="p-4 font-semibold">Size Profile</th>
              <th className="p-4 font-semibold">Products</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {categories.map((cat, index) => (
              <tr key={cat.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                <td className="p-4">
                  <div className="inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[11px] font-bold text-[#1D1D1F] dark:text-white">
                      #{index + 1}
                    </span>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveOrder(index, -1)}
                        title="Move Up (Show Earlier on Homepage)"
                        className="p-0.5 text-gray-500 hover:text-[#1D1D1F] dark:hover:text-white disabled:opacity-25"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === categories.length - 1}
                        onClick={() => handleMoveOrder(index, 1)}
                        title="Move Down (Show Later on Homepage)"
                        className="p-0.5 text-gray-500 hover:text-[#1D1D1F] dark:hover:text-white disabled:opacity-25"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <FolderTree className="w-4 h-4 text-[#6E6E73]" />
                    <div>
                      <p className="font-semibold text-[#1D1D1F] dark:text-white">{cat.name}</p>
                      <p className="text-[11px] font-mono text-[#6E6E73] dark:text-[#8E8E93]">
                        /{cat.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-[#6E6E73] dark:text-[#A1A1A6]">
                  {cat.parent ? cat.parent.name : 'Top-Level'}
                </td>
                <td className="p-4">
                  <select
                    value={cat.sizeProfileId || ''}
                    onChange={(e) => handleAssignSizeProfile(cat.id, e.target.value)}
                    className="border border-black/[0.1] dark:border-white/[0.12] rounded-lg px-2.5 py-1.5 bg-[#F5F5F7]/70 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white text-xs"
                  >
                    <option value="">None (Any / Custom)</option>
                    {sizeProfiles.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => openAssignProductsModal(cat)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-pink-50 dark:hover:bg-pink-950/40 font-semibold text-[#1D1D1F] dark:text-white transition"
                    title="Select & Assign Products to this Category"
                  >
                    <PackagePlus className="w-3.5 h-3.5 text-[#e00078]" />
                    <span>{cat._count.products}</span>
                  </button>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                      cat.isActive
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                        : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#6E6E73]'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Archived'}
                  </span>
                </td>
                <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openAssignProductsModal(cat)}
                    title="Select Products for Category"
                    className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]"
                  >
                    <PackagePlus className="w-3.5 h-3.5 text-[#e00078]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(cat)}
                    title="Edit Category"
                    className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {cat._count.products > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setReassignModal(cat);
                        const firstOther = categories.find((c) => c.id !== cat.id);
                        setTargetCategoryId(firstOther?.id || '');
                      }}
                      title="Move All Products to Another Category"
                      className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(cat)}
                    title={cat.isActive ? 'Archive Category' : 'Restore Category'}
                    className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]"
                  >
                    {cat.isActive ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    title="Delete Empty Category"
                    className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-red-600 dark:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Category Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCategory}
            className="bg-white dark:bg-[#1C1C1E] max-w-md w-full rounded-2xl p-6 space-y-4 text-xs border border-black/[0.08] dark:border-white/[0.1] shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
              <h2 className="text-base font-semibold">
                {editingCat ? `Edit "${editingCat.name}"` : 'Create Category'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73]">Category Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. New Hots"
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73]">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73]">Parent Category</label>
                <select
                  value={form.parentId}
                  onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
                >
                  <option value="">None (Top-Level)</option>
                  {categories
                    .filter((c) => c.id !== editingCat?.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73]">Default Size Profile</label>
                <select
                  value={form.sizeProfileId}
                  onChange={(e) => setForm({ ...form, sizeProfileId: e.target.value })}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
                >
                  <option value="">None</option>
                  {sizeProfiles.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#6E6E73]">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-full border border-black/[0.12]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold"
              >
                {editingCat ? 'Save Changes' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Select & Assign Products Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] max-w-2xl w-full rounded-2xl p-6 space-y-4 text-xs border border-black/[0.08] dark:border-white/[0.1] shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div>
                <h2 className="text-base font-semibold text-[#1D1D1F] dark:text-white">
                  Select Products for &ldquo;{assignModal.name}&rdquo;
                </h2>
                <p className="text-[11px] text-[#6E6E73]">
                  Check products below to move them into this category. Star ★ pins a product first.
                </p>
              </div>
              <button type="button" onClick={() => setAssignModal(null)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search by product name, SKU, brand, or current category..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-black/[0.12] dark:border-white/[0.14] bg-[#F5F5F7]/70 dark:bg-black/30"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] rounded-xl">
              {loadingProducts ? (
                <div className="p-8 text-center text-[#6E6E73]">Loading products...</div>
              ) : filteredPickerProducts.length === 0 ? (
                <div className="p-8 text-center text-[#6E6E73]">No matching products found.</div>
              ) : (
                filteredPickerProducts.map((p) => {
                  const inThisCat = p.categoryId === assignModal.id;
                  const isChecked = selectedProductIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 p-2.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] ${
                        inThisCat ? 'bg-emerald-500/5' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleProductSelection(p.id)}
                        className="w-4 h-4 accent-[#e00078] rounded cursor-pointer shrink-0"
                      />
                      <img
                        src={p.images[0]?.url || '/brands/sanaulla.svg'}
                        alt={p.title}
                        className="w-10 h-12 object-cover rounded-lg border border-black/[0.06] shrink-0 bg-gray-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#1D1D1F] dark:text-white truncate">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-[#6E6E73] truncate">
                          {p.skuPrefix} · {p.brand.name} ·{' '}
                          <span className={inThisCat ? 'text-emerald-600 font-semibold' : ''}>
                            Current: {p.category.name}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleProductFeatured(p)}
                        title={p.isFeatured ? 'Featured (shows first)' : 'Pin as Featured'}
                        className={`p-1.5 rounded-lg border transition shrink-0 ${
                          p.isFeatured
                            ? 'border-amber-400 bg-amber-50 text-amber-600'
                            : 'border-black/[0.08] text-gray-400 hover:text-amber-500'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isFeatured ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-[#6E6E73]">
                {selectedProductIds.size} product(s) selected
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAssignModal(null)}
                  className="px-4 py-2 rounded-full border border-black/[0.12]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={selectedProductIds.size === 0 || savingAssign}
                  onClick={handleAssignSelectedProducts}
                  className="px-5 py-2 rounded-full bg-[#e00078] text-white font-semibold disabled:opacity-40"
                >
                  {savingAssign
                    ? 'Assigning...'
                    : `Assign ${selectedProductIds.size} to ${assignModal.name}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reassign All Products Modal */}
      {reassignModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleReassign}
            className="bg-white dark:bg-[#1C1C1E] max-w-md w-full rounded-2xl p-6 space-y-4 text-xs border border-black/[0.08] shadow-2xl"
          >
            <h2 className="text-base font-semibold">
              Move {reassignModal._count.products} Products from &ldquo;{reassignModal.name}&rdquo;
            </h2>
            <select
              value={targetCategoryId}
              onChange={(e) => setTargetCategoryId(e.target.value)}
              className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
            >
              {categories
                .filter((c) => c.id !== reassignModal.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignModal(null)}
                className="px-4 py-2 rounded-full border border-black/[0.12]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold"
              >
                Reassign Products
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
