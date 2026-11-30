'use client';

import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';

interface ReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  product: { title: string };
  user: { name: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  const load = async () => {
    const res = await fetch('/api/admin/modules?module=reviews');
    if (res.ok) setReviews((await res.json()).data);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleApproval = async (r: ReviewRow) => {
    await fetch('/api/admin/modules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleName: 'review-toggle',
        reviewId: r.id,
        isApproved: !r.isApproved,
      }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-serif-heading">Customer Reviews Moderation</h1>
        <p className="text-xs text-slate-500">Approve or hide verified customer product reviews</p>
      </div>

      {reviews.length === 0 ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-400 text-center">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-start gap-4 text-xs">
              <div>
                <p className="font-bold">{r.product.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="flex items-center text-amber-400 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 mr-1" /> {r.rating}
                  </span>
                  <span className="text-slate-400">by {r.user.name}</span>
                  {r.isVerifiedPurchase && (
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-600 px-2 py-0.5 rounded font-bold">
                      Verified Purchase
                    </span>
                  )}
                </div>
                {r.comment && <p className="text-slate-500 mt-2">{r.comment}</p>}
              </div>

              <button
                type="button"
                onClick={() => toggleApproval(r)}
                className={`px-3 py-1.5 rounded font-bold ${
                  r.isApproved ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {r.isApproved ? 'Approved' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
