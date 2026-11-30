import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllBrandsWithCounts } from '@/lib/catalog';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'All Pakistani Designer Brands A–Z | Sanaulla - The Big Store',
  description:
    'Browse 100% original Pakistani fashion houses A to Z including Maria.B, Sana Safinaz, Asim Jofa, Suffuse, Afrozeh, Baroque, and Republic Menswear.',
};

export default async function BrandsDirectoryPage() {
  const rawBrands = await getAllBrandsWithCounts();
  const brands = [...rawBrands].sort((a, b) => a.name.localeCompare(b.name));

  // Group A–Z
  const grouped = new Map<string, typeof brands>();
  for (const b of brands) {
    const firstChar = (b.name.trim()[0] || '#').toUpperCase();
    const letter = /[A-Z]/.test(firstChar) ? firstChar : '#';
    const list = grouped.get(letter) ?? [];
    list.push(b);
    grouped.set(letter, list);
  }
  const letters = Array.from(grouped.keys()).sort();

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#f6f2ec] border-b border-gray-200 py-10 sm:py-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#e00078] mb-2">
            <ShieldCheck className="w-4 h-4" /> 100% AUTHORIZED RETAIL PARTNER
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-gray-900 font-serif-heading">
            Designer Houses &amp; Brands (A–Z)
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-3 max-w-2xl mx-auto">
            Explore {brands.length} authentic Pakistani fashion houses and textile labels in one uniform directory.
          </p>

          {/* A–Z Alphabet Jump Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
            {letters.map((letter) => (
              <a
                key={letter}
                href={`#brand-letter-${letter}`}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-white border border-gray-200 text-xs font-bold text-gray-800 hover:border-[#e00078] hover:text-[#e00078] transition shadow-xs"
              >
                {letter}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {letters.map((letter) => {
          const items = grouped.get(letter) ?? [];
          return (
            <div key={letter} id={`brand-letter-${letter}`} className="scroll-mt-28">
              <div className="flex items-center gap-3 mb-4 pb-2 border-b border-gray-100">
                <span className="w-8 h-8 rounded-lg bg-[#18181b] text-white text-sm font-black inline-flex items-center justify-center">
                  {letter}
                </span>
                <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
                  {items.length} {items.length === 1 ? 'Brand' : 'Brands'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {items.map((b) => {
                  const logoSrc = b.logoUrl || `/brands/${b.slug}.svg`;
                  return (
                    <Link
                      key={b.id}
                      href={`/brands/${b.slug}`}
                      className="group h-[156px] p-4 rounded-xl border border-gray-200 hover:border-[#e00078] hover:shadow-md transition flex flex-col items-center justify-between bg-white text-center"
                    >
                      <div className="w-[152px] h-[56px] flex items-center justify-center overflow-hidden mt-1">
                        <img
                          src={logoSrc}
                          alt={`${b.name} official logo`}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                          loading="lazy"
                        />
                      </div>

                      <div className="w-full pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                        <div className="text-left min-w-0">
                          <h2 className="text-xs font-bold text-gray-900 group-hover:text-[#e00078] transition truncate">
                            {b.name}
                          </h2>
                          <p className="text-[11px] text-gray-500">
                            {b._count.products} item{b._count.products === 1 ? '' : 's'}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#e00078] group-hover:translate-x-0.5 transition shrink-0" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
