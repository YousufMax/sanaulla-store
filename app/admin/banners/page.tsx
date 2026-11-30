'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  HardDrive,
  Link2,
  Save,
  Loader2,
  CheckCircle2,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';
import type {
  HeroSlideConfig,
  SpotlightBannerConfig,
  StorefrontBannerConfig,
  ShopTheLookItem,
} from '@/lib/banners';
import { normalizeProductImageUrl } from '@/lib/image-url';

function ImagePickerField({
  label,
  value,
  onChange,
  onError,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  onError: (msg: string) => void;
}) {
  const [mode, setMode] = useState<'upload' | 'gdrive' | 'url'>('url');
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('files', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) {
        onError(json?.error?.message || 'Upload failed');
        return;
      }
      if (json.data?.urls?.[0]) {
        onChange(json.data.urls[0]);
      }
    } catch {
      onError('Network error uploading image');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
          {label}
        </label>
        <div className="inline-flex p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] gap-0.5">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium transition ${
              mode === 'upload'
                ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                : 'text-[#6E6E73] dark:text-[#A1A1A6]'
            }`}
          >
            <Upload className="w-3 h-3" /> Upload
          </button>
          <button
            type="button"
            onClick={() => setMode('gdrive')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium transition ${
              mode === 'gdrive'
                ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                : 'text-[#6E6E73] dark:text-[#A1A1A6]'
            }`}
          >
            <HardDrive className="w-3 h-3" /> Google Drive
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium transition ${
              mode === 'url'
                ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
                : 'text-[#6E6E73] dark:text-[#A1A1A6]'
            }`}
          >
            <Link2 className="w-3 h-3" /> URL
          </button>
        </div>
      </div>

      {mode === 'upload' ? (
        <label className="flex items-center justify-center gap-2 border border-dashed border-black/[0.15] dark:border-white/[0.18] rounded-xl py-3 px-4 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.03] text-xs font-medium">
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
            </>
          ) : (
            <>
              <ImageIcon className="w-4 h-4 text-[#6E6E73]" />
              <span>Choose banner image from device (JPG, PNG, WEBP)</span>
            </>
          )}
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </label>
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) =>
            onChange(
              mode === 'gdrive' ? normalizeProductImageUrl(e.target.value) : e.target.value
            )
          }
          placeholder={
            mode === 'gdrive'
              ? 'Paste Google Drive share link (auto-converts on paste)'
              : 'https://... or /uploads/products/...'
          }
          className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3.5 py-2 bg-[#F5F5F7]/60 dark:bg-black/30 text-[#1D1D1F] dark:text-white text-xs"
        />
      )}
    </div>
  );
}

export default function AdminBannersPage() {
  const [config, setConfig] = useState<StorefrontBannerConfig | null>(null);
  const [activeTab, setActiveTab] = useState<'hero' | 'spotlights' | 'looks' | 'bestsellers'>('hero');
  const [bsSearch, setBsSearch] = useState('');
  const [categoriesList, setCategoriesList] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [productsList, setProductsList] = useState<Array<{ id: string; title: string; slug: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/banners').then((r) => r.json()),
      fetch('/api/admin/categories').then((r) => r.json()),
      fetch('/api/admin/products').then((r) => r.json()),
    ])
      .then(([bJson, cJson, pJson]) => {
        if (bJson.success && bJson.data) setConfig(bJson.data);
        if (cJson.success && cJson.data?.categories) setCategoriesList(cJson.data.categories);
        if (pJson.success && pJson.data?.products) setProductsList(pJson.data.products);
      })
      .catch(() => setError('Failed to load banner configuration'));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSave = async () => {
    if (!config) return;
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/banners', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Unable to save banners');
        return;
      }
      setConfig(json.data);
      showToast('Storefront banners saved and published');
    } catch {
      setError('Network error while saving banners');
    } finally {
      setSaving(false);
    }
  };

  const updateSlide = (idx: number, patch: Partial<HeroSlideConfig>) => {
    if (!config) return;
    setConfig({
      ...config,
      heroSlides: config.heroSlides.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    });
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    if (!config) return;
    const target = idx + dir;
    if (target < 0 || target >= config.heroSlides.length) return;
    const next = [...config.heroSlides];
    [next[idx], next[target]] = [next[target], next[idx]];
    setConfig({ ...config, heroSlides: next });
  };

  const addSlide = () => {
    if (!config) return;
    setConfig({
      ...config,
      heroSlides: [
        ...config.heroSlides,
        {
          id: `slide-${Date.now()}`,
          tag: 'New Collection',
          title: 'Designer Pret & Formals',
          subtitle: 'Explore the latest seasonal arrivals.',
          cta: 'Shop Now',
          link: '/new-arrivals',
          image: config.heroSlides[0]?.image || '',
        },
      ],
    });
  };

  const removeSlide = (idx: number) => {
    if (!config || config.heroSlides.length <= 1) return;
    setConfig({
      ...config,
      heroSlides: config.heroSlides.filter((_, i) => i !== idx),
    });
  };

  const updateSpotlight = (
    key: 'menSpotlight' | 'kidsSpotlight' | 'seasonalBanner',
    patch: Partial<SpotlightBannerConfig>
  ) => {
    if (!config) return;
    setConfig({
      ...config,
      [key]: { ...config[key], ...patch },
    });
  };

  const looks = config?.shopTheLook ?? [];

  const updateLook = (idx: number, patch: Partial<ShopTheLookItem>) => {
    if (!config) return;
    setConfig({
      ...config,
      shopTheLook: looks.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    });
  };

  const moveLook = (idx: number, dir: -1 | 1) => {
    if (!config) return;
    const target = idx + dir;
    if (target < 0 || target >= looks.length) return;
    const next = [...looks];
    [next[idx], next[target]] = [next[target], next[idx]];
    setConfig({ ...config, shopTheLook: next });
  };

  const addLook = () => {
    if (!config) return;
    setConfig({
      ...config,
      shopTheLook: [
        ...looks,
        {
          id: `look-${Date.now()}`,
          videoUrl: '',
          productSlug: '',
          categorySlug: categoriesList[0]?.slug || 'women',
          customTitle: '',
          isActive: true,
        },
      ],
    });
  };

  const removeLook = (idx: number) => {
    if (!config) return;
    setConfig({
      ...config,
      shopTheLook: looks.filter((_, i) => i !== idx),
    });
  };

  if (!config) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-64 bg-black/[0.06] dark:bg-white/[0.08] rounded-xl" />
        <div className="h-48 bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-white">
            Banners &amp; Media Control
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
            Manage homepage hero slides, Men&apos;s &amp; Kids&apos; spotlight cards, and seasonal banners via Device Upload, Google Drive, or URL
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#1C1C1E] text-xs font-medium hover:bg-black/[0.03] transition"
          >
            <span>Preview Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition shadow-sm"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : 'Save All Banners'}</span>
          </button>
        </div>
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

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            activeTab === 'hero'
              ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
              : 'text-[#6E6E73] dark:text-[#A1A1A6]'
          }`}
        >
          Hero Carousel ({config.heroSlides.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('spotlights')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            activeTab === 'spotlights'
              ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
              : 'text-[#6E6E73] dark:text-[#A1A1A6]'
          }`}
        >
          Men&apos;s, Kids&apos; &amp; Seasonal Banners
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('looks')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            activeTab === 'looks'
              ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
              : 'text-[#6E6E73] dark:text-[#A1A1A6]'
          }`}
        >
          Shop The Look Videos ({looks.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bestsellers')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
            activeTab === 'bestsellers'
              ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-white shadow-xs'
              : 'text-[#6E6E73] dark:text-[#A1A1A6]'
          }`}
        >
          Best Sellers Section
        </button>
      </div>

      {activeTab === 'hero' && (
        <div className="space-y-5">
          {config.heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
                <span className="text-sm font-semibold">Hero Slide #{idx + 1}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSlide(idx, -1)}
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === config.heroSlides.length - 1}
                    onClick={() => moveSlide(idx, 1)}
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={config.heroSlides.length <= 1}
                    onClick={() => removeSlide(idx)}
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-red-600 dark:text-red-400 disabled:opacity-30"
                    title="Delete Slide"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Preview */}
                <div className="lg:col-span-5 relative rounded-xl overflow-hidden bg-gray-900 aspect-[16/7] border border-black/[0.08]">
                  {slide.image ? (
                    <img
                      src={slide.image}
                      alt={slide.title}
                      style={{ opacity: (slide.imageOpacity ?? 100) / 100 }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                      No image selected
                    </div>
                  )}
                  <div
                    className="absolute inset-0 p-4 flex flex-col justify-end text-white"
                    style={{
                      background: `linear-gradient(to top, rgba(0,0,0,${(slide.overlayOpacity ?? 50) / 100}), rgba(0,0,0,0.08) 55%, transparent)`,
                    }}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-wider bg-[#dca626] text-black px-2 py-0.5 rounded-sm w-fit mb-1">
                      {slide.tag || 'Tag'}
                    </span>
                    <p className="text-sm font-bold leading-tight">{slide.title}</p>
                    <p className="text-[10px] text-gray-200 line-clamp-1">{slide.subtitle}</p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="lg:col-span-7 space-y-3 text-xs">
                  <ImagePickerField
                    label="Slide Banner Image"
                    value={slide.image}
                    onChange={(url) => updateSlide(idx, { image: url })}
                    onError={setError}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Badge Tag
                      </label>
                      <input
                        type="text"
                        value={slide.tag}
                        onChange={(e) => updateSlide(idx, { tag: e.target.value })}
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Headline
                      </label>
                      <input
                        type="text"
                        value={slide.title}
                        onChange={(e) => updateSlide(idx, { title: e.target.value })}
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={slide.subtitle}
                        onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Button Label
                      </label>
                      <input
                        type="text"
                        value={slide.cta}
                        onChange={(e) => updateSlide(idx, { cta: e.target.value })}
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Target Link
                      </label>
                      <input
                        type="text"
                        value={slide.link}
                        onChange={(e) => updateSlide(idx, { link: e.target.value })}
                        placeholder="/women or /eid-collection-2026"
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="flex justify-between text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        <span>Image Opacity</span>
                        <span>{slide.imageOpacity ?? 100}%</span>
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        value={slide.imageOpacity ?? 100}
                        onChange={(e) => updateSlide(idx, { imageOpacity: Number(e.target.value) })}
                        className="w-full accent-[#1D1D1F] dark:accent-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="flex justify-between text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        <span>Dark Overlay</span>
                        <span>{slide.overlayOpacity ?? 50}%</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={90}
                        value={slide.overlayOpacity ?? 50}
                        onChange={(e) => updateSlide(idx, { overlayOpacity: Number(e.target.value) })}
                        className="w-full accent-[#1D1D1F] dark:accent-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addSlide}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-dashed border-black/[0.2] dark:border-white/[0.2] text-xs font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition"
          >
            <Plus className="w-4 h-4" />
            Add New Hero Slide
          </button>
        </div>
      )}

      {activeTab === 'spotlights' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(
            [
              { key: 'menSpotlight', heading: "Men's Collection Spotlight Card" },
              { key: 'kidsSpotlight', heading: "Kids' Collection Spotlight Card" },
              { key: 'seasonalBanner', heading: 'Seasonal Release Feature Banner' },
            ] as const
          ).map(({ key, heading }) => {
            const item = config[key];
            return (
              <div
                key={key}
                className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 sm:p-6 shadow-sm space-y-4"
              >
                <h2 className="text-sm font-semibold border-b border-black/[0.06] dark:border-white/[0.08] pb-2.5">
                  {heading}
                </h2>

                {item.image && (
                  <div className="relative rounded-xl overflow-hidden aspect-[16/7] bg-gray-900 border border-black/[0.08]">
                    <img
                      src={item.image}
                      alt={item.title}
                      style={{ opacity: (item.imageOpacity ?? 90) / 100 }}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 p-4 flex flex-col justify-end text-white"
                      style={{
                        background: `linear-gradient(to top, rgba(0,0,0,${(item.overlayOpacity ?? 45) / 100}), rgba(0,0,0,0.08) 55%, transparent)`,
                      }}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-pink-300">
                        {item.tag}
                      </span>
                      <p className="text-sm font-bold">{item.title}</p>
                    </div>
                  </div>
                )}

                <ImagePickerField
                  label="Banner Background Image"
                  value={item.image}
                  onChange={(url) => updateSpotlight(key, { image: url })}
                  onError={setError}
                />

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Tag
                    </label>
                    <input
                      type="text"
                      value={item.tag}
                      onChange={(e) => updateSpotlight(key, { tag: e.target.value })}
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Heading
                    </label>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateSpotlight(key, { title: e.target.value })}
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Description
                    </label>
                    <input
                      type="text"
                      value={item.subtitle}
                      onChange={(e) => updateSpotlight(key, { subtitle: e.target.value })}
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Button Label
                    </label>
                    <input
                      type="text"
                      value={item.cta}
                      onChange={(e) => updateSpotlight(key, { cta: e.target.value })}
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Target Link
                    </label>
                    <input
                      type="text"
                      value={item.link}
                      onChange={(e) => updateSpotlight(key, { link: e.target.value })}
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="flex justify-between text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      <span>Image Opacity</span>
                      <span>{item.imageOpacity ?? 90}%</span>
                    </label>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={item.imageOpacity ?? 90}
                      onChange={(e) => updateSpotlight(key, { imageOpacity: Number(e.target.value) })}
                      className="w-full accent-[#1D1D1F] dark:accent-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="flex justify-between text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      <span>Dark Overlay</span>
                      <span>{item.overlayOpacity ?? 45}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={item.overlayOpacity ?? 45}
                      onChange={(e) => updateSpotlight(key, { overlayOpacity: Number(e.target.value) })}
                      className="w-full accent-[#1D1D1F] dark:accent-white"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'looks' && (
        <div className="space-y-5">
          {looks.map((look, idx) => (
            <div
              key={look.id}
              className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                  Shop The Look #{idx + 1}
                </h2>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] mr-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={look.isActive !== false}
                      onChange={(e) => updateLook(idx, { isActive: e.target.checked })}
                      className="accent-[#e00078]"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveLook(idx, -1)}
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === looks.length - 1}
                    onClick={() => moveLook(idx, 1)}
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLook(idx)}
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] text-red-600 dark:text-red-400"
                    title="Remove Video Look"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-3 flex justify-center">
                  <div className="w-36 aspect-[9/16] rounded-xl overflow-hidden bg-black border border-black/[0.08] flex items-center justify-center">
                    {look.videoUrl ? (
                      <video
                        src={look.videoUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-gray-400 px-2 text-center">
                        Paste MP4 URL to preview
                      </span>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-9 space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      MP4 Video URL *
                    </label>
                    <input
                      type="text"
                      value={look.videoUrl}
                      onChange={(e) => updateLook(idx, { videoUrl: e.target.value })}
                      placeholder="https://go.sanaullastore.com/cdn/shop/videos/..."
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Category Filter
                      </label>
                      <select
                        value={look.categorySlug || 'all'}
                        onChange={(e) => updateLook(idx, { categorySlug: e.target.value })}
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
                      >
                        <option value="all">All Categories</option>
                        {categoriesList.map((c) => (
                          <option key={c.id} value={c.slug}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        Linked Product
                      </label>
                      <select
                        value={look.productSlug || ''}
                        onChange={(e) => updateLook(idx, { productSlug: e.target.value })}
                        className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
                      >
                        <option value="">Auto-pick from Category</option>
                        {productsList.map((p) => (
                          <option key={p.id} value={p.slug}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Custom Card Title (optional — overrides product title)
                    </label>
                    <input
                      type="text"
                      value={look.customTitle || ''}
                      onChange={(e) => updateLook(idx, { customTitle: e.target.value })}
                      placeholder="Leave empty to use linked product title"
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addLook}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-black/[0.12] dark:border-white/[0.14] text-xs font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Shop The Look Video
          </button>
        </div>
      )}

      {activeTab === 'bestsellers' && (
        <div className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-6 shadow-sm space-y-5 text-xs">
          {(() => {
            const bs = config.bestSellersSection ?? {
              enabled: true,
              tag: 'Trending Worldwide',
              title: 'Best Selling Designer Outfits',
              maxItems: 4,
              productSlugs: [],
            };
            const updateBs = (patch: Partial<typeof bs>) =>
              setConfig({ ...config, bestSellersSection: { ...bs, ...patch } });
            const selectedSet = new Set(bs.productSlugs ?? []);
            const filteredProds = productsList.filter(
              (p) => !bsSearch.trim() || p.title.toLowerCase().includes(bsSearch.toLowerCase())
            );

            return (
              <>
                <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                      Best Selling Designer Outfits Control
                    </h2>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                      Show or hide this homepage section, edit its heading, and hand-pick products.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bs.enabled !== false}
                      onChange={(e) => updateBs({ enabled: e.target.checked })}
                      className="w-4 h-4 accent-[#e00078]"
                    />
                    <span>Show on Homepage</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Eyebrow Tag
                    </label>
                    <input
                      type="text"
                      value={bs.tag}
                      onChange={(e) => updateBs({ tag: e.target.value })}
                      placeholder="Trending Worldwide"
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Section Title
                    </label>
                    <input
                      type="text"
                      value={bs.title}
                      onChange={(e) => updateBs({ title: e.target.value })}
                      placeholder="Best Selling Designer Outfits"
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Max Products Shown
                    </label>
                    <select
                      value={bs.maxItems || 4}
                      onChange={(e) => updateBs({ maxItems: Number(e.target.value) })}
                      className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-[#2C2C2E]"
                    >
                      <option value={4}>4 Products (1 Row)</option>
                      <option value={8}>8 Products (2 Rows)</option>
                      <option value={12}>12 Products (3 Rows)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                      Hand-Pick Products ({selectedSet.size} selected — leave empty to auto-show Bestsellers)
                    </label>
                    {selectedSet.size > 0 && (
                      <button
                        type="button"
                        onClick={() => updateBs({ productSlugs: [] })}
                        className="text-[11px] font-semibold text-[#e00078] hover:underline"
                      >
                        Clear Selection
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={bsSearch}
                    onChange={(e) => setBsSearch(e.target.value)}
                    placeholder="Search products to add to Best Sellers..."
                    className="w-full border border-black/[0.12] dark:border-white/[0.14] rounded-xl px-3 py-2 bg-[#F5F5F7]/60 dark:bg-black/30"
                  />
                  <div className="max-h-64 overflow-y-auto border border-black/[0.08] dark:border-white/[0.1] rounded-xl divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {filteredProds.map((p) => {
                      const checked = selectedSet.has(p.slug);
                      return (
                        <label
                          key={p.id}
                          className="flex items-center gap-3 px-3 py-2 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = new Set(selectedSet);
                              if (checked) next.delete(p.slug);
                              else next.add(p.slug);
                              updateBs({ productSlugs: Array.from(next) });
                            }}
                            className="w-4 h-4 accent-[#e00078]"
                          />
                          <span className="font-medium text-[#1D1D1F] dark:text-white truncate">
                            {p.title}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
