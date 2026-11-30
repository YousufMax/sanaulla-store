'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  Upload,
  Link2,
  HardDrive,
  Plus,
  Trash2,
  Star,
  Sparkles,
  Image as ImageIcon,
  Check,
  Loader2,
} from 'lucide-react';
import { normalizeProductImageUrl, isValidProductImageUrl } from '@/lib/image-url';

export interface AdminCategoryOption {
  id: string;
  name: string;
  subcategories?: Array<{ id: string; name: string }>;
}

export interface AdminBrandOption {
  id: string;
  name: string;
}

interface VariantDraft {
  size: string;
  stitchingType: 'STITCHED' | 'UNSTITCHED' | 'CUSTOM';
  sku: string;
  initialStock: string;
}

interface GalleryItem {
  url: string;
  alt: string;
  source: 'upload' | 'gdrive' | 'url';
}

interface AddProductModalProps {
  brands: AdminBrandOption[];
  categories: AdminCategoryOption[];
  onClose: () => void;
  onCreated: () => void;
  onToast: (msg: string) => void;
}

const FABRIC_PRESETS = [
  'Lawn',
  'Chiffon',
  'Organza',
  'Silk',
  'Khaddar',
  'Cambric',
  'Jacquard',
  'Cotton',
  'Linen',
  'Velvet',
  'Net',
];

const SIZE_CHIPS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Unstitched'];

export default function AddProductModal({
  brands,
  categories,
  onClose,
  onCreated,
  onToast,
}: AddProductModalProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [skuPrefix, setSkuPrefix] = useState('');
  const [brandId, setBrandId] = useState(brands[0]?.id || '');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [description, setDescription] = useState('');

  // Pricing & Fashion Specs
  const [priceUSD, setPriceUSD] = useState('75');
  const [originalPriceUSD, setOriginalPriceUSD] = useState('');
  const [fabric, setFabric] = useState('Lawn');
  const [color, setColor] = useState('Ivory');
  const [gender, setGender] = useState('Women');
  const [season, setSeason] = useState('Eid 2026');
  const [pieces, setPieces] = useState('3-Piece');
  const [occasion, setOccasion] = useState('Festive / Eid');
  const [work, setWork] = useState('Embroidered');
  const [care, setCare] = useState('Dry Clean Recommended');

  // Flags
  const [isActive, setIsActive] = useState(true);
  const [isNew, setIsNew] = useState(true);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  // Images (3 modes: upload, gdrive, url)
  const [imageMode, setImageMode] = useState<'upload' | 'gdrive' | 'url'>('upload');
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [gdriveInput, setGdriveInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  // Variants
  const [variants, setVariants] = useState<VariantDraft[]>([
    { size: 'S', stitchingType: 'STITCHED', sku: '', initialStock: '15' },
    { size: 'M', stitchingType: 'STITCHED', sku: '', initialStock: '20' },
    { size: 'L', stitchingType: 'STITCHED', sku: '', initialStock: '15' },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableSubcategories = useMemo(() => {
    const cat = categories.find((c) => c.id === categoryId);
    return cat?.subcategories || [];
  }, [categories, categoryId]);

  const discountPct = useMemo(() => {
    const p = Number(priceUSD);
    const orig = Number(originalPriceUSD);
    if (orig > p && p > 0) {
      return Math.round(((orig - p) / orig) * 100);
    }
    return 0;
  }, [priceUSD, originalPriceUSD]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugEdited) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(fileList).forEach((file) => formData.append('files', file));

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Image upload failed');
        return;
      }
      const urls: string[] = json.data?.urls || [];
      setGallery((prev) => [
        ...prev,
        ...urls.map((u) => ({ url: u, alt: title || 'Product image', source: 'upload' as const })),
      ]);
    } catch {
      setError('Failed to upload image(s).');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddExternalImage = (mode: 'gdrive' | 'url') => {
    setError('');
    const raw = mode === 'gdrive' ? gdriveInput : urlInput;
    const normalized = normalizeProductImageUrl(raw);
    if (!normalized || !isValidProductImageUrl(normalized)) {
      setError(
        mode === 'gdrive'
          ? 'Please paste a valid Google Drive share link (e.g. https://drive.google.com/file/d/.../view).'
          : 'Please enter a valid http:// or https:// image URL.'
      );
      return;
    }
    setGallery((prev) => [
      ...prev,
      { url: normalized, alt: title || 'Product image', source: mode },
    ]);
    if (mode === 'gdrive') setGdriveInput('');
    else setUrlInput('');
  };

  const setAsPrimary = (index: number) => {
    setGallery((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(index, 1);
      return [picked, ...copy];
    });
  };

  const removeImage = (index: number) => {
    setGallery((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleSizeChip = (size: string) => {
    const exists = variants.some((v) => v.size.toLowerCase() === size.toLowerCase());
    if (exists) {
      if (variants.length > 1) {
        setVariants((prev) => prev.filter((v) => v.size.toLowerCase() !== size.toLowerCase()));
      }
    } else {
      setVariants((prev) => [
        ...prev,
        {
          size,
          stitchingType: size === 'Unstitched' ? 'UNSTITCHED' : 'STITCHED',
          sku: '',
          initialStock: '15',
        },
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (gallery.length === 0) {
      setError('Please add at least 1 product image (Device Upload, Google Drive Link, or Internet URL).');
      return;
    }
    if (variants.length === 0) {
      setError('Please add at least 1 size variant.');
      return;
    }

    const cleanSlug =
      slug ||
      title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const cleanPrefix = skuPrefix.trim().toUpperCase();

    const attributes = [
      { name: 'Gender', value: gender },
      { name: 'Season', value: season },
      { name: 'Pieces', value: pieces },
      { name: 'Occasion', value: occasion },
      { name: 'Work', value: work },
      { name: 'Care', value: care },
    ].filter((a) => a.value.trim().length > 0);

    setSubmitting(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          slug: cleanSlug,
          skuPrefix: cleanPrefix,
          description: description.trim() || undefined,
          brandId,
          categoryId,
          subcategoryId: subcategoryId || null,
          priceUSD: Number(priceUSD),
          originalPriceUSD: originalPriceUSD ? Number(originalPriceUSD) : null,
          fabric: fabric.trim() || undefined,
          color: color.trim() || undefined,
          isNew,
          isBestseller,
          isFeatured,
          isActive,
          attributes,
          images: gallery.map((img, idx) => ({
            url: img.url,
            alt: title.trim() || img.alt,
            isPrimary: idx === 0,
          })),
          variants: variants.map((v) => ({
            sku: (v.sku.trim() || `${cleanPrefix}-${v.size.trim().toUpperCase().replace(/\s+/g, '')}`),
            size: v.size.trim(),
            color: color.trim() || undefined,
            stitchingType: v.stitchingType,
            initialStock: Math.max(0, Number(v.initialStock) || 0),
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Unable to create product. Check all required fields.');
        return;
      }

      onToast('Product created with full fashion specs & gallery');
      onCreated();
      onClose();
    } catch {
      setError('Network error while creating product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] max-w-4xl w-full max-h-[92vh] flex flex-col rounded-2xl border border-black/[0.08] dark:border-white/[0.1] shadow-2xl overflow-hidden text-xs"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between bg-white/90 dark:bg-[#1C1C1E]/90 backdrop-blur-md">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Add New Clothing Product</h2>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
              Complete designer apparel details, multi-size variants &amp; image gallery (Upload / Google Drive / URL)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#6E6E73] dark:text-[#8E8E93] transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 font-medium">
              {error}
            </div>
          )}

          {/* 1. Core Identity */}
          <section className="space-y-3.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:text-[#8E8E93]">
              1. Basic Product Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="md:col-span-2 space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="e.g. Maria B. Luxury Embroidered Chiffon 3-Piece Suit"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#1D1D1F]/20 dark:focus:ring-white/25"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  SEO URL Slug *
                </label>
                <input
                  type="text"
                  required
                  pattern="[a-z0-9-]+"
                  placeholder="maria-b-luxury-chiffon-suit"
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                  }}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  SKU Prefix *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g. MB-EID-2026"
                  value={skuPrefix}
                  onChange={(e) => setSkuPrefix(e.target.value.toUpperCase())}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white font-mono text-[11px]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Designer / Brand *
                </label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id} className="bg-white dark:bg-[#1C1C1E]">
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                    Category *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setSubcategoryId('');
                    }}
                    className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} className="bg-white dark:bg-[#1C1C1E]">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                    Subcategory
                  </label>
                  <select
                    value={subcategoryId}
                    onChange={(e) => setSubcategoryId(e.target.value)}
                    disabled={availableSubcategories.length === 0}
                    className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white disabled:opacity-50"
                  >
                    <option value="">None</option>
                    {availableSubcategories.map((s) => (
                      <option key={s.id} value={s.id} className="bg-white dark:bg-[#1C1C1E]">
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Product Description &amp; Outfit Details
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe embroidery details, dupatta fabric, trouser cut, and styling notes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white placeholder:text-[#8E8E93]"
                />
              </div>
            </div>
          </section>

          {/* 2. Pricing & Fashion Specifications */}
          <section className="space-y-3.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:text-[#8E8E93]">
                2. Pricing &amp; Clothing Specifications
              </h3>
              {discountPct > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold">
                  {discountPct}% OFF Active
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Price (USD) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={priceUSD}
                  onChange={(e) => setPriceUSD(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Compare-at Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Optional"
                  value={originalPriceUSD}
                  onChange={(e) => setOriginalPriceUSD(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Fabric
                </label>
                <input
                  list="fabric-presets"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
                <datalist id="fabric-presets">
                  {FABRIC_PRESETS.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Primary Color
                </label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="e.g. Emerald Green"
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white"
                >
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Kids">Kids</option>
                  <option value="Unisex">Unisex</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Season / Collection
                </label>
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white"
                >
                  <option value="Eid 2026">Eid 2026</option>
                  <option value="Summer 2026">Summer 2026</option>
                  <option value="Winter 2026">Winter 2026</option>
                  <option value="Festive">Festive</option>
                  <option value="All Season">All Season</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Piece Count
                </label>
                <select
                  value={pieces}
                  onChange={(e) => setPieces(e.target.value)}
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white"
                >
                  <option value="3-Piece">3-Piece Suit</option>
                  <option value="2-Piece">2-Piece Suit</option>
                  <option value="1-Piece">1-Piece (Kurti / Shirt)</option>
                  <option value="4-Piece">4-Piece Bridal</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Work / Craft
                </label>
                <input
                  type="text"
                  value={work}
                  onChange={(e) => setWork(e.target.value)}
                  placeholder="Embroidered / Printed"
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
              </div>

              <div className="col-span-2 space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Occasion
                </label>
                <input
                  type="text"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  placeholder="Festive / Eid, Formal, Casual"
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
              </div>

              <div className="col-span-2 space-y-1">
                <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Care Instructions
                </label>
                <input
                  type="text"
                  value={care}
                  onChange={(e) => setCare(e.target.value)}
                  placeholder="Dry Clean Only / Gentle Hand Wash"
                  className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white"
                />
              </div>
            </div>

            {/* Merchandising Toggles */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              {[
                { label: 'Published (Live)', state: isActive, set: setIsActive },
                { label: 'New Arrival', state: isNew, set: setIsNew },
                { label: 'Best Seller', state: isBestseller, set: setIsBestseller },
                { label: 'Featured on Home', state: isFeatured, set: setIsFeatured },
              ].map((flag) => (
                <button
                  key={flag.label}
                  type="button"
                  onClick={() => flag.set(!flag.state)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition ${
                    flag.state
                      ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] border-transparent'
                      : 'border-black/[0.12] dark:border-white/[0.14] text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  {flag.state && <Check className="w-3 h-3" />}
                  {flag.label}
                </button>
              ))}
            </div>
          </section>

          {/* 3. Multi-Source Product Gallery */}
          <section className="space-y-3.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:text-[#8E8E93]">
                3. Product Gallery ({gallery.length} added — 5+ recommended)
              </h3>
              <div className="inline-flex p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] gap-1">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition ${
                    imageMode === 'upload'
                      ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  <Upload className="w-3 h-3" />
                  Device Upload
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('gdrive')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition ${
                    imageMode === 'gdrive'
                      ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  <HardDrive className="w-3 h-3" />
                  Google Drive
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition ${
                    imageMode === 'url'
                      ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6]'
                  }`}
                >
                  <Link2 className="w-3 h-3" />
                  Internet URL
                </button>
              </div>
            </div>

            {imageMode === 'upload' && (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-black/[0.15] dark:border-white/[0.18] rounded-2xl p-6 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition">
                {uploading ? (
                  <div className="flex items-center gap-2 text-[#1D1D1F] dark:text-white font-medium">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading images to server...
                  </div>
                ) : (
                  <>
                    <ImageIcon className="w-6 h-6 text-[#6E6E73] dark:text-[#8E8E93] mb-1.5" />
                    <span className="font-semibold text-[#1D1D1F] dark:text-white">
                      Click to upload product photos
                    </span>
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                      Select multiple JPG, PNG, WEBP, or AVIF files (max 5 MB each)
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}

            {imageMode === 'gdrive' && (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={gdriveInput}
                  onChange={(e) => setGdriveInput(e.target.value)}
                  placeholder="Paste Google Drive share link (e.g. https://drive.google.com/file/d/FILE_ID/view?usp=sharing)"
                  className="flex-1 border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white placeholder:text-[#8E8E93]"
                />
                <button
                  type="button"
                  onClick={() => handleAddExternalImage('gdrive')}
                  className="px-4 py-2.5 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold rounded-xl hover:opacity-90"
                >
                  Add Drive Image
                </button>
              </div>
            )}

            {imageMode === 'url' && (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste direct internet image URL (https://...)"
                  className="flex-1 border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2.5 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white placeholder:text-[#8E8E93]"
                />
                <button
                  type="button"
                  onClick={() => handleAddExternalImage('url')}
                  className="px-4 py-2.5 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold rounded-xl hover:opacity-90"
                >
                  Add URL
                </button>
              </div>
            )}

            {gallery.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {gallery.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="relative group rounded-xl overflow-hidden border border-black/[0.1] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-black/40 aspect-[3/4]"
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1.5 left-1.5 flex gap-1">
                      {idx === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#1D1D1F] text-white text-[9px] font-semibold">
                          Primary
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAsPrimary(idx)}
                          title="Set as Primary Image"
                          className="p-1 rounded-full bg-white/90 text-[#1D1D1F] shadow-xs hover:bg-white"
                        >
                          <Star className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      title="Remove image"
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600/90 text-white opacity-90 hover:opacity-100"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] uppercase">
                      {img.source}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Sizes, Stitching & Inventory Variants */}
          <section className="space-y-3.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:text-[#8E8E93]">
                4. Sizes, Stitching &amp; Stock Variants
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_CHIPS.map((sz) => {
                  const active = variants.some((v) => v.size.toLowerCase() === sz.toLowerCase());
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSizeChip(sz)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                        active
                          ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] border-transparent'
                          : 'border-black/[0.12] dark:border-white/[0.14] text-[#6E6E73] dark:text-[#A1A1A6]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      { size: 'Custom', stitchingType: 'CUSTOM', sku: '', initialStock: '10' },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-dashed border-black/[0.2] dark:border-white/[0.2] text-[#1D1D1F] dark:text-white"
                >
                  <Plus className="w-3 h-3" /> Custom
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#F5F5F7]/70 dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]"
                >
                  <div className="col-span-3">
                    <input
                      type="text"
                      required
                      placeholder="Size"
                      value={v.size}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, size: val } : item))
                        );
                      }}
                      className="w-full border border-black/[0.1] dark:border-white/[0.12] rounded-lg px-2.5 py-1.5 bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white"
                    />
                  </div>
                  <div className="col-span-3">
                    <select
                      value={v.stitchingType}
                      onChange={(e) => {
                        const val = e.target.value as VariantDraft['stitchingType'];
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, stitchingType: val } : item))
                        );
                      }}
                      className="w-full border border-black/[0.1] dark:border-white/[0.12] rounded-lg px-2 py-1.5 bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white"
                    >
                      <option value="STITCHED">Stitched</option>
                      <option value="UNSTITCHED">Unstitched</option>
                      <option value="CUSTOM">Custom Tailored</option>
                    </select>
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      placeholder={skuPrefix ? `${skuPrefix}-${v.size}` : 'Auto SKU'}
                      value={v.sku}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, sku: val } : item))
                        );
                      }}
                      className="w-full border border-black/[0.1] dark:border-white/[0.12] rounded-lg px-2.5 py-1.5 bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white font-mono text-[11px]"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder="Stock"
                      value={v.initialStock}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, initialStock: val } : item))
                        );
                      }}
                      className="w-full border border-black/[0.1] dark:border-white/[0.12] rounded-lg px-2.5 py-1.5 bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      disabled={variants.length <= 1}
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between bg-white/90 dark:bg-[#1C1C1E]/90 backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
            <Sparkles className="w-3.5 h-3.5 text-[#e00078]" />
            Saves directly to PostgreSQL &amp; Storefront Catalog
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-black/[0.12] dark:border-white/[0.14] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] font-semibold rounded-full hover:opacity-90 disabled:opacity-50 transition shadow-sm"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting ? 'Creating...' : 'Create Product'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
