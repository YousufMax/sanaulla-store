'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, ZoomIn, X } from 'lucide-react';
import type { ProductImageDTO } from '@/lib/catalog';

const FALLBACK_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAWZ7ZHoqdNxHZeHfNZ50bNT8-6Td7A88anUPEij3W8PfkayBk5yeJOpPm0T8ITIruz7HWHTeSvOKwDEY60RlLHvWQOCkNr3CVVA1XDTBk7tFidszS-Y0h7D6ufR_oXo0sZH1VSgaqAU8XeRRZUTDSxdxwf00GiYv0-pOeGfA3xPWjuLW2D8aFovl6vgfizeLQP8XjRjgmVyjBOG-3HY3CVOQllXH4CtWo9IAtOmvQ';

interface ProductGalleryProps {
  images: ProductImageDTO[];
  title: string;
  discountPercent?: number | null;
}

export default function ProductGallery({
  images,
  title,
  discountPercent,
}: ProductGalleryProps) {
  const gallery =
    images.length > 0
      ? images.slice(0, 5)
      : [{ id: 'fallback', url: FALLBACK_IMG, alt: title, isPrimary: true, sortOrder: 0 }];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  const resolveUrl = (url: string) => (brokenUrls[url] ? FALLBACK_IMG : url);
  const activeImage = gallery[activeIndex] ?? gallery[0];

  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-start">
      {/* 5 Thumbnail Images Strip (Left Vertical Column on Desktop, Bottom Row on Mobile) */}
      <div
        className="order-2 sm:order-1 w-full sm:w-20 md:w-24 flex-shrink-0 grid grid-cols-5 sm:flex sm:flex-col gap-2 sm:gap-2.5"
        role="tablist"
        aria-label="Product gallery thumbnails"
      >
        {gallery.map((img, idx) => (
          <button
            key={img.id || idx}
            type="button"
            role="tab"
            aria-selected={activeIndex === idx}
            aria-label={`View image ${idx + 1}`}
            onClick={() => {
              setActiveIndex(idx);
              setIsZoomed(false);
            }}
            className={`relative aspect-[3/4] w-full rounded-lg overflow-hidden border-2 transition-all duration-200 ${
              activeIndex === idx
                ? 'border-[#e00078] ring-2 ring-[#e00078]/20 shadow-sm opacity-100'
                : 'border-gray-200 opacity-75 hover:opacity-100 hover:border-gray-400'
            }`}
          >
            <img
              src={resolveUrl(img.url)}
              alt={img.alt || `${title} thumbnail ${idx + 1}`}
              onError={() => setBrokenUrls((prev) => ({ ...prev, [img.url]: true }))}
              className="w-full h-full object-cover object-top"
            />
          </button>
        ))}
      </div>

      {/* Main Large Image Container (Right Side on Desktop) */}
      <div
        className="order-1 sm:order-2 flex-1 relative aspect-[3/4] w-full bg-gray-50 rounded-xl overflow-hidden border border-gray-100 group select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setIsZoomed(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <img
          src={resolveUrl(activeImage.url)}
          alt={activeImage.alt || title}
          onError={() => setBrokenUrls((prev) => ({ ...prev, [activeImage.url]: true }))}
          onClick={() => setIsZoomed((z) => !z)}
          style={
            isZoomed
              ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: 'scale(1.85)' }
              : undefined
          }
          className={`w-full h-full object-cover object-top transition-transform duration-300 ${
            isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
        />

        {/* Discount Pill */}
        {discountPercent && (
          <span className="absolute top-3 left-3 bg-[#e00078] text-white text-xs font-black px-2.5 py-1 rounded shadow-sm uppercase tracking-wider pointer-events-none">
            -{discountPercent}% OFF
          </span>
        )}

        {/* Top-Right Zoom & Fullscreen Controls */}
        <div className="absolute top-3 right-3 flex gap-2 z-10">
          <button
            type="button"
            onClick={() => setIsZoomed((z) => !z)}
            aria-label="Toggle image zoom"
            className={`p-2 rounded-full shadow-md transition ${
              isZoomed ? 'bg-[#e00078] text-white' : 'bg-white/90 hover:bg-white text-gray-800'
            }`}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label="Open fullscreen gallery"
            className="p-2 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md transition"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Previous / Next Buttons */}
        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 hover:bg-white text-gray-900 shadow-md transition opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 hover:bg-white text-gray-900 shadow-md transition opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Mobile Counter Pill */}
        <div className="absolute bottom-3 right-3 bg-black/60 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
          {activeIndex + 1} / {gallery.length}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen Product Gallery"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            aria-label="Close fullscreen gallery"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="relative max-w-4xl w-full h-[78vh] flex items-center justify-center">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-2 sm:left-4 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white transition z-10"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <img
              src={resolveUrl(activeImage.url)}
              alt={activeImage.alt || title}
              className="max-h-full max-w-full object-contain rounded"
            />

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-2 sm:right-4 p-3 rounded-full bg-white/15 hover:bg-white/30 text-white transition z-10"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Fullscreen Thumbnail Strip */}
          <div className="flex gap-2 mt-4">
            {gallery.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`w-14 h-18 rounded overflow-hidden border-2 transition ${
                  activeIndex === idx ? 'border-[#e00078]' : 'border-transparent opacity-50 hover:opacity-100'
                }`}
              >
                <img
                  src={resolveUrl(img.url)}
                  alt={img.alt}
                  className="w-full h-full object-cover object-top"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
