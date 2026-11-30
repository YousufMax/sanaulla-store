'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import type { CatalogProductDTO } from '@/lib/catalog';
import { dtoToStoreProduct } from '@/lib/product-mapper';
export { dtoToStoreProduct };
import ProductGallery from './ProductGallery';
import ProductCard from './ProductCard';
import {
  Heart,
  ShoppingBag,
  Zap,
  Share2,
  Copy,
  Check,
  Scale,
  Ruler,
  Truck,
  RotateCcw,
  ShieldCheck,
  Star,
  Sparkles,
  X,
  ChevronRight,
} from 'lucide-react';

interface ProductDetailClientProps {
  product: CatalogProductDTO;
  relatedProducts: CatalogProductDTO[];
  similarProducts: CatalogProductDTO[];
  frequentlyBoughtTogether: CatalogProductDTO[];
}

export default function ProductDetailClient({
  product,
  relatedProducts,
  similarProducts,
  frequentlyBoughtTogether,
}: ProductDetailClientProps) {
  const {
    formatPrice,
    addToCart,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    isCompared,
    recentlyViewed,
    trackRecentlyViewed,
  } = useStore();

  const storeProduct = dtoToStoreProduct(product);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] ?? null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'care' | 'shipping'>('details');

  // Review submission state (uses real backend POST /api/products/[id]/reviews)
  const [reviews, setReviews] = useState(product.reviews ?? []);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    trackRecentlyViewed(storeProduct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const activePriceUSD = selectedVariant?.priceUSD ?? product.priceUSD;
  const stockAvailable = selectedVariant?.quantityAvailable ?? product.totalStock;
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);

  const handleAddToCart = () => {
    if (stockAvailable <= 0) return;
    addToCart(storeProduct, selectedVariant?.size || 'Standard', quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleBuyNow = () => {
    if (stockAvailable <= 0) return;
    addToCart(storeProduct, selectedVariant?.size || 'Standard', quantity);
  };

  const handleCopyUrl = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: `${product.brand.name} — ${product.title}`,
          url: window.location.href,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopyUrl();
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewStatus(null);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: reviewRating,
          title: reviewTitle || undefined,
          comment: reviewComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReviewStatus(json?.error?.message || 'Please log in as a customer to submit a review.');
      } else {
        setReviews((prev) => [
          {
            id: json.data.id,
            rating: json.data.rating,
            title: json.data.title,
            comment: json.data.comment,
            isVerifiedPurchase: json.data.isVerifiedPurchase,
            authorName: json.data.user?.name || 'Verified Customer',
            createdAt: json.data.createdAt,
            images: [],
          },
          ...prev,
        ]);
        setReviewTitle('');
        setReviewComment('');
        setReviewStatus('Thank you! Your review has been published.');
      }
    } catch {
      setReviewStatus('Network error while submitting review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getAttr = (name: string) =>
    product.attributes.find((a) => a.name.toLowerCase() === name.toLowerCase())?.value;

  const filteredRecentlyViewed = recentlyViewed.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div className="bg-white">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 text-xs text-gray-500 flex items-center gap-1.5 flex-wrap"
      >
        <Link href="/" className="hover:text-[#e00078]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/${product.category.slug === 'eid' ? 'eid-collection-2026' : product.category.slug}`} className="hover:text-[#e00078] capitalize">
          {product.category.name}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/brands/${product.brand.slug}`} className="hover:text-[#e00078]">
          {product.brand.name}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-900 font-semibold truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Main Product Section */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Mandatory 5-Image Gallery */}
          <div className="lg:col-span-6">
            <ProductGallery
              images={product.images}
              title={product.title}
              discountPercent={product.discountPercent}
            />
          </div>

          {/* Right: Product Info, Variants & Actions */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/brands/${product.brand.slug}`}
                  className="text-xs font-black uppercase tracking-widest text-[#e00078] hover:underline"
                >
                  {product.brand.name}
                </Link>
                <span className="text-[11px] text-gray-400 font-mono">
                  SKU: {selectedVariant?.sku || product.skuPrefix}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 font-serif-heading mt-1.5 leading-snug">
                {product.title}
              </h1>

              {/* Real Ratings Summary */}
              <div className="mt-2.5 flex items-center gap-3 text-xs">
                {reviews.length > 0 ? (
                  <div className="flex items-center gap-1.5">
                    <div className="flex text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < Math.round(product.ratingAvg) ? 'fill-amber-400' : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-gray-800">{product.ratingAvg.toFixed(1)}</span>
                    <a href="#reviews" className="text-gray-500 hover:underline">
                      ({reviews.length} verified review{reviews.length > 1 ? 's' : ''})
                    </a>
                  </div>
                ) : (
                  <a href="#reviews" className="text-gray-400 hover:text-[#e00078]">
                    No reviews yet — Be the first to review
                  </a>
                )}

                <span className="text-gray-300">|</span>
                <span
                  className={`font-bold ${
                    stockAvailable > 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {stockAvailable > 0
                    ? `In Stock (${stockAvailable} available)`
                    : 'Out of Stock'}
                </span>
              </div>
            </div>

            {/* Price Block */}
            <div className="py-4 border-y border-gray-100 flex items-baseline gap-3">
              <span className="text-3xl font-black text-[#e00078]">
                {formatPrice(activePriceUSD)}
              </span>
              {product.originalPriceUSD && (
                <span className="text-base text-gray-400 line-through">
                  {formatPrice(product.originalPriceUSD)}
                </span>
              )}
              {product.discountPercent && (
                <span className="bg-pink-50 text-[#e00078] text-xs font-bold px-2.5 py-0.5 rounded">
                  Save {product.discountPercent}%
                </span>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {product.description}
              </p>
            )}

            {/* Color & Fabric Quick Specs */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50 p-3.5 rounded-md border border-gray-100">
              {product.fabric && (
                <div>
                  <span className="text-gray-400 font-semibold uppercase block text-[10px]">
                    Fabric
                  </span>
                  <span className="font-bold text-gray-900">{product.fabric}</span>
                </div>
              )}
              {product.color && (
                <div>
                  <span className="text-gray-400 font-semibold uppercase block text-[10px]">
                    Color
                  </span>
                  <span className="font-bold text-gray-900">{product.color}</span>
                </div>
              )}
              {getAttr('Season') && (
                <div>
                  <span className="text-gray-400 font-semibold uppercase block text-[10px]">
                    Season
                  </span>
                  <span className="font-bold text-gray-900">{getAttr('Season')}</span>
                </div>
              )}
              {getAttr('Occasion') && (
                <div>
                  <span className="text-gray-400 font-semibold uppercase block text-[10px]">
                    Occasion
                  </span>
                  <span className="font-bold text-gray-900">{getAttr('Occasion')}</span>
                </div>
              )}
            </div>

            {/* Variant / Size Selector + Size Guide */}
            {product.variants.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-800">
                    Select Size / Option:{' '}
                    <span className="text-[#e00078]">{selectedVariant?.size}</span>
                    {selectedVariant && (
                      <span className="ml-2 text-[10px] font-medium text-gray-400 uppercase">
                        ({selectedVariant.stitchingType})
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#e00078] hover:underline"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Size Guide
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const isSelected = selectedVariant?.id === v.id;
                    const outOfStock = v.quantityAvailable <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() => {
                          setSelectedVariant(v);
                          setQuantity(1);
                        }}
                        className={`px-3.5 py-2 text-xs font-bold rounded border transition ${
                          outOfStock
                            ? 'border-gray-200 bg-gray-100 text-gray-400 line-through cursor-not-allowed'
                            : isSelected
                            ? 'border-[#e00078] bg-[#e00078] text-white shadow-sm'
                            : 'border-gray-300 bg-white text-gray-800 hover:border-black'
                        }`}
                      >
                        {v.size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Primary Actions */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                {/* Quantity */}
                <div className="flex items-center border border-gray-300 rounded overflow-hidden h-12">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3.5 h-full bg-gray-50 hover:bg-gray-100 font-bold text-gray-700"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="px-4 text-sm font-bold text-gray-900">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, stockAvailable), q + 1))}
                    className="px-3.5 h-full bg-gray-50 hover:bg-gray-100 font-bold text-gray-700"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                {/* Add to Cart */}
                <button
                  type="button"
                  disabled={stockAvailable <= 0}
                  onClick={handleAddToCart}
                  className="flex-1 h-12 bg-[#e00078] hover:bg-[#b31265] disabled:bg-gray-300 text-white text-xs font-bold rounded shadow-md flex items-center justify-center gap-2 transition uppercase tracking-wider"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Bag!
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      Add to Bag
                    </>
                  )}
                </button>

                {/* Wishlist */}
                <button
                  type="button"
                  onClick={() => toggleWishlist(storeProduct)}
                  aria-label="Add to wishlist"
                  className={`h-12 w-12 rounded border flex items-center justify-center transition ${
                    wishlisted
                      ? 'border-[#e00078] bg-pink-50 text-[#e00078]'
                      : 'border-gray-300 text-gray-600 hover:border-black'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${wishlisted ? 'fill-[#e00078]' : ''}`} />
                </button>
              </div>

              {/* Buy Now + Utility Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={stockAvailable <= 0}
                  onClick={handleBuyNow}
                  className="flex-1 min-w-[160px] h-11 bg-gray-900 hover:bg-black disabled:bg-gray-300 text-white text-xs font-bold rounded flex items-center justify-center gap-2 transition uppercase tracking-wider"
                >
                  <Zap className="w-4 h-4 text-[#dca626]" />
                  Buy Now
                </button>

                <button
                  type="button"
                  onClick={() => toggleCompare(storeProduct)}
                  className={`h-11 px-4 rounded border text-xs font-bold flex items-center gap-1.5 transition ${
                    compared
                      ? 'border-[#e00078] bg-pink-50 text-[#e00078]'
                      : 'border-gray-300 text-gray-700 hover:border-black'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                  {compared ? 'In Compare' : 'Compare'}
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="h-11 px-4 rounded border border-gray-300 text-gray-700 hover:border-black text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>

                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="h-11 px-4 rounded border border-gray-300 text-gray-700 hover:border-black text-xs font-bold flex items-center gap-1.5 transition"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy URL
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Fashion Attributes & Care Tabs */}
            <div className="pt-4 border-t border-gray-200">
              <div className="flex gap-6 border-b border-gray-200 text-xs font-bold uppercase tracking-wider">
                {(['details', 'care', 'shipping'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`pb-2.5 border-b-2 transition ${
                      activeTab === tab
                        ? 'border-[#e00078] text-[#e00078]'
                        : 'border-transparent text-gray-500 hover:text-black'
                    }`}
                  >
                    {tab === 'details'
                      ? 'Specifications'
                      : tab === 'care'
                      ? 'Fabric & Care'
                      : 'Delivery & Returns'}
                  </button>
                ))}
              </div>

              <div className="py-4 text-xs text-gray-600 space-y-2 leading-relaxed">
                {activeTab === 'details' && (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {product.attributes
                      .filter((a) => !['Care', 'Delivery', 'Returns'].includes(a.name))
                      .map((attr) => (
                        <div key={attr.name} className="bg-gray-50 p-2.5 rounded">
                          <dt className="text-[10px] font-bold text-gray-400 uppercase">
                            {attr.name}
                          </dt>
                          <dd className="font-semibold text-gray-900 mt-0.5">{attr.value}</dd>
                        </div>
                      ))}
                  </dl>
                )}

                {activeTab === 'care' && (
                  <div className="space-y-2">
                    <p>
                      <strong className="text-gray-900">Material Composition:</strong>{' '}
                      {product.fabric || 'Authentic Designer Blend'}
                    </p>
                    <p>
                      <strong className="text-gray-900">Care Instructions:</strong>{' '}
                      {getAttr('Care') || 'Dry clean recommended to preserve intricate embroidery.'}
                    </p>
                  </div>
                )}

                {activeTab === 'shipping' && (
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#e00078]" />
                      <span>
                        <strong>Estimated Delivery:</strong>{' '}
                        {getAttr('Delivery') || '3–6 Business Days Worldwide'}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-[#e00078]" />
                      <span>
                        <strong>Returns:</strong>{' '}
                        {getAttr('Returns') || '7-Day Hassle-Free Return & Exchange'}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>100% Original Designer Guarantee from Sanaulla Karachi Flagship.</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Bought Together */}
      {frequentlyBoughtTogether.length > 0 && (
        <section className="bg-gray-50 border-y border-gray-100 py-10">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#e00078] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Complete the Look
                </span>
                <h2 className="text-xl font-black text-gray-900 font-serif-heading">
                  Frequently Bought Together
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  addToCart(storeProduct, selectedVariant?.size || 'Standard', 1);
                  frequentlyBoughtTogether.forEach((item) => addToCart(dtoToStoreProduct(item)));
                }}
                className="bg-black hover:bg-[#e00078] text-white text-xs font-bold px-5 py-2.5 rounded uppercase tracking-wider transition w-fit"
              >
                Add All {1 + frequentlyBoughtTogether.length} Items to Bag
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              <ProductCard product={storeProduct} />
              {frequentlyBoughtTogether.map((p) => (
                <ProductCard key={p.id} product={dtoToStoreProduct(p)} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Real Customer Reviews Section */}
      <section id="reviews" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-gray-100">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <h2 className="text-xl font-black text-gray-900 font-serif-heading">
              Customer Reviews ({reviews.length})
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Authentic feedback from verified Sanaulla shoppers.
            </p>

            <form onSubmit={handleSubmitReview} className="mt-6 bg-gray-50 p-5 rounded-lg border border-gray-100 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                Write a Review
              </h3>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Review title (optional)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full text-xs border border-gray-300 rounded px-3 py-2 focus:border-[#e00078] focus:ring-0"
              />
              <textarea
                placeholder="Share your thoughts on fabric, stitching, and fit..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                required
                rows={3}
                className="w-full text-xs border border-gray-300 rounded px-3 py-2 focus:border-[#e00078] focus:ring-0"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold px-5 py-2.5 rounded uppercase tracking-wider transition disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
              {reviewStatus && (
                <p className="text-xs font-medium text-gray-700">{reviewStatus}</p>
              )}
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="p-8 bg-gray-50 rounded-lg text-center text-xs text-gray-500">
                No customer reviews yet for this ensemble. Be the first verified buyer to review!
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-4 border border-gray-100 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-900">{rev.authorName}</span>
                      {rev.isVerifiedPurchase && (
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-amber-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.title && <h4 className="text-xs font-bold text-gray-900">{rev.title}</h4>}
                  {rev.comment && <p className="text-xs text-gray-600">{rev.comment}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 font-serif-heading mb-6">
            Related Designer Ensembles
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={dtoToStoreProduct(p)} />
            ))}
          </div>
        </section>
      )}

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-gray-100">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 font-serif-heading mb-6">
            Similar Fabric &amp; Designer Styles
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={dtoToStoreProduct(p)} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {filteredRecentlyViewed.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-gray-100">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 font-serif-heading mb-6">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {filteredRecentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {isSizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide & Measurements"
          onClick={() => setIsSizeGuideOpen(false)}
        >
          <div
            className="bg-white max-w-2xl w-full rounded-lg shadow-2xl p-6 relative animate-scale-up max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-black p-1"
              aria-label="Close size guide"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-gray-900 font-serif-heading">
              Sanaulla Official Size Guide (Inches)
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Standard Pakistani Eastern Pret &amp; Formal tailoring measurements.
            </p>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100 text-gray-800 uppercase font-bold">
                    <th className="p-2.5 border">Size</th>
                    <th className="p-2.5 border">Chest</th>
                    <th className="p-2.5 border">Waist</th>
                    <th className="p-2.5 border">Hip</th>
                    <th className="p-2.5 border">Shoulder</th>
                    <th className="p-2.5 border">Shirt Length</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['XS', '34"', '28"', '37"', '13.5"', '38"'],
                    ['S', '36"', '30"', '39"', '14"', '39"'],
                    ['M', '38"', '32"', '41"', '14.5"', '40"'],
                    ['L', '41"', '35"', '44"', '15.2"', '41"'],
                    ['XL', '44"', '38"', '47"', '16"', '42"'],
                  ].map((row) => (
                    <tr key={row[0]} className="border-b hover:bg-pink-50/30">
                      {row.map((cell, i) => (
                        <td
                          key={i}
                          className={`p-2.5 border ${i === 0 ? 'font-bold text-[#e00078]' : ''}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
