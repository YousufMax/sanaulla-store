import type { Metadata } from 'next';
import { Montserrat, Playfair_Display } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import StorefrontChrome from '@/components/StorefrontChrome';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-montserrat',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: 'Sanaulla - The Big Store | Designer Fashion & Luxury Apparel',
  description:
    'Sanaulla The Big Store - Premier Pakistani designer fashion, Eid Collection 2026, luxury lawn, formal pret, men and kids clothing with worldwide express shipping.',
  alternates: {
    canonical: APP_URL,
  },
  openGraph: {
    title: 'Sanaulla - The Big Store | Designer Fashion & Luxury Apparel',
    description:
      'Shop 100% original Pakistani designer wear across Women, Men, Kids, and Eid Collection 2026.',
    url: APP_URL,
    siteName: 'Sanaulla - The Big Store',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`scroll-smooth overflow-x-hidden ${montserrat.variable} ${playfair.variable}`}>
      <body className="relative antialiased overflow-x-hidden selection:bg-pink-100 selection:text-brandPink bg-white text-gray-900">
        <StoreProvider>
          <StorefrontChrome>{children}</StorefrontChrome>
        </StoreProvider>
      </body>
    </html>
  );
}
