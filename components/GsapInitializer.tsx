'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';

export default function GsapInitializer() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Timeline for page transition & cards reveal
    const ctx = gsap.context(() => {
      // 1. Reveal page headings
      gsap.fromTo(
        '.gsap-fade-up',
        { opacity: 0, y: 25 },
        { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power2.out' }
      );

      // 2. Reveal product cards with stagger
      gsap.fromTo(
        '.product-card-gsap',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out' }
      );

      // 3. Hero banner scale entrance
      gsap.fromTo(
        '.gsap-hero-img',
        { scale: 1.05, opacity: 0.8 },
        { scale: 1, opacity: 1, duration: 1.2, ease: 'power2.out' }
      );
    });

    return () => ctx.revert();
  }, [pathname]);

  return null;
}
