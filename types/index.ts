export type CurrencyCode = 'PKR' | 'USD' | 'GBP' | 'EUR' | 'AED' | 'CAD' | 'SAR';

export interface CurrencyRate {
  code: CurrencyCode;
  symbol: string;
  rate: number; // relative to USD (USD = 1)
  prefix: string;
}

export interface Product {
  id: string;
  slug?: string;
  skuPrefix?: string;
  title: string;
  brand: string;
  priceUSD: number;
  originalPriceUSD?: number;
  image: string;
  secondaryImage?: string;
  gallery?: Array<{ url: string; alt: string }>;
  category: 'women' | 'men' | 'kids' | 'eid' | 'festive' | 'pret' | 'unstitched' | string;
  subCategory?: string;
  fabric?: string;
  color?: string;
  sizes?: string[];
  discount?: string;
  isNew?: boolean;
  isBestseller?: boolean;
  inStock?: boolean;
  rating?: number;
  reviewsCount?: number;
  description?: string;
}

export interface CartItem {
  product: Product;
  selectedSize: string;
  quantity: number;
}

export interface FilterState {
  categories: string[];
  brands: string[];
  fabrics: string[];
  colors: string[];
  sizes: string[];
  stitching: string[];
  minPrice: number;
  maxPrice: number;
  sortBy: 'featured' | 'bestselling' | 'price-low' | 'price-high' | 'newest';
}
