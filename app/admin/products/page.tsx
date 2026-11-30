'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Copy, Trash2, Download, Eye, EyeOff, Search, FileSpreadsheet } from 'lucide-react';
import AddProductModal, {
  type AdminBrandOption,
  type AdminCategoryOption,
} from '@/components/admin/AddProductModal';

interface AdminProductRow {
  id: string;
  slug: string;
  skuPrefix: string;
  title: string;
  priceUSD: string;
  originalPriceUSD: string | null;
  isActive: boolean;
  brand: { id: string; name: string };
  category: { id: string; name: string };
  images: Array<{ url: string }>;
  variants: Array<{ id: string; sku: string; size: string; inventory: { quantityAvailable: number } | null }>;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [brands, setBrands] = useState<AdminBrandOption[]>([]);
  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [search, setSearch] = useState('');
  const [exportCategoryId, setExportCategoryId] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const exportUrl = (() => {
    const qs = new URLSearchParams();
    if (selectedIds.length > 0) qs.set('ids', selectedIds.join(','));
    if (exportCategoryId) qs.set('categoryId', exportCategoryId);
    if (exportStatus) qs.set('status', exportStatus);
    const q = qs.toString();
    return `/api/admin/products/export${q ? `?${q}` : ''}`;
  })();

  const loadProducts = async () => {
    const res = await fetch(`/api/admin/products?search=${encodeURIComponent(search)}`);
    if (res.ok) {
      const d = (await res.json()).data;
      setProducts(d.products);
      setBrands(d.brands);
      setCategories(d.categories);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleToggleActive = async (p: AdminProductRow) => {
    const res = await fetch(`/api/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    if (res.ok) {
      showToast(p.isActive ? 'Product unpublished' : 'Product published');
      loadProducts();
    }
  };

  const handleDuplicate = async (productId: string) => {
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'duplicate', productId }),
    });
    if (res.ok) {
      showToast('Product duplicated');
      loadProducts();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Soft-delete this product from the catalog?')) return;
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Product removed');
      loadProducts();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-white">
            Product Catalog
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
            {products.length} catalog products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/products/import"
            className="inline-flex items-center gap-1.5 border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium px-4 py-2 rounded-full hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#e00078]" />
            Bulk Import CSV
          </Link>
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium px-4 py-2 rounded-full hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            {selectedIds.length > 0 ? `Export Selected (${selectedIds.length})` : 'Export Catalog CSV'}
          </a>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold px-4 py-2 rounded-full hover:opacity-90 transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-600">
          {toast}
        </div>
      )}

      {/* Search & Export Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93] absolute left-3.5 top-2.5" />
          <input
            type="text"
            placeholder="Search by title or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-10 pr-4 py-2.5 border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] rounded-full shadow-xs focus:outline-none focus:ring-2 focus:ring-[#1D1D1F]/15 dark:focus:ring-white/20"
          />
        </div>
        <select
          value={exportCategoryId}
          onChange={(e) => setExportCategoryId(e.target.value)}
          className="text-xs px-3.5 py-2.5 border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] rounded-full"
        >
          <option value="">All Categories (Export)</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={exportStatus}
          onChange={(e) => setExportStatus(e.target.value)}
          className="text-xs px-3.5 py-2.5 border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] rounded-full"
        >
          <option value="">All Statuses (Export)</option>
          <option value="ACTIVE">Published Only</option>
          <option value="DRAFT">Draft Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[#6E6E73] dark:text-[#8E8E93] uppercase text-[10px] tracking-wider bg-black/[0.015] dark:bg-white/[0.02]">
              <th className="p-4 w-8">
                <input
                  type="checkbox"
                  checked={products.length > 0 && selectedIds.length === products.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? products.map((p) => p.id) : [])
                  }
                />
              </th>
              <th className="p-4 font-semibold">Product</th>
              <th className="p-4 font-semibold">SKU</th>
              <th className="p-4 font-semibold">Brand / Category</th>
              <th className="p-4 font-semibold">Price</th>
              <th className="p-4 font-semibold">Stock</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {products.map((p) => {
              const totalStock = p.variants.reduce(
                (s, v) => s + (v.inventory?.quantityAvailable ?? 0),
                0
              );
              return (
                <tr key={p.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                  <td className="p-4 w-8">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                        )
                      }
                    />
                  </td>
                  <td className="p-4 flex items-center gap-3.5">
                    <img
                      src={p.images[0]?.url || ''}
                      alt={p.title}
                      className="w-11 h-13 object-cover rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7]"
                    />
                    <Link
                      href={`/products/${p.slug}`}
                      className="font-semibold text-[#1D1D1F] dark:text-white hover:text-[#e00078] max-w-xs truncate transition-colors"
                    >
                      {p.title}
                    </Link>
                  </td>
                  <td className="p-4 font-mono text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">{p.skuPrefix}</td>
                  <td className="p-4">
                    <span className="font-semibold text-[#1D1D1F] dark:text-white">{p.brand.name}</span>
                    <span className="block text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">{p.category.name}</span>
                  </td>
                  <td className="p-4 font-semibold text-[#1D1D1F] dark:text-white">${Number(p.priceUSD).toFixed(2)}</td>
                  <td className="p-4 font-medium text-[#1D1D1F] dark:text-[#E5E5EA]">{totalStock} units</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                        p.isActive
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                          : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#A1A1A6]'
                      }`}
                    >
                      {p.isActive ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(p)}
                      title={p.isActive ? 'Unpublish' : 'Publish'}
                      className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition"
                    >
                      {p.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p.id)}
                      title="Duplicate Product"
                      className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      title="Delete Product"
                      className="p-2 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-red-600 dark:text-red-400 hover:bg-red-500/10 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Product Modal (Full Clothing Brand Feature Sheet) */}
      {showAddModal && (
        <AddProductModal
          brands={brands}
          categories={categories}
          onClose={() => setShowAddModal(false)}
          onCreated={loadProducts}
          onToast={showToast}
        />
      )}
    </div>
  );
}
