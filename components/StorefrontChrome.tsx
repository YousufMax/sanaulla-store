'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import AnnouncementBar from '@/components/AnnouncementBar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import QuickViewModal from '@/components/QuickViewModal';
import CartDrawer from '@/components/CartDrawer';
import WishlistDrawer from '@/components/WishlistDrawer';
import SearchModal from '@/components/SearchModal';
import CompareModal from '@/components/CompareModal';
import FloatingWidgets from '@/components/FloatingWidgets';
import GsapInitializer from '@/components/GsapInitializer';

export default function StorefrontChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <GsapInitializer />
      <AnnouncementBar />
      <Header />
      <main className="min-h-screen overflow-x-hidden">{children}</main>
      <Footer />

      {/* Global Modals & Slide-overs */}
      <QuickViewModal />
      <CartDrawer />
      <WishlistDrawer />
      <SearchModal />
      <CompareModal />
      <FloatingWidgets />
    </>
  );
}
