'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem, CurrencyCode, CurrencyRate } from '@/types';

export const CURRENCY_RATES: Record<CurrencyCode, CurrencyRate> = {
  USD: { code: 'USD', symbol: '$', rate: 1, prefix: '$' },
  PKR: { code: 'PKR', symbol: 'Rs.', rate: 280, prefix: 'PKR ' },
  GBP: { code: 'GBP', symbol: '£', rate: 0.78, prefix: '£' },
  EUR: { code: 'EUR', symbol: '€', rate: 0.92, prefix: '€' },
  AED: { code: 'AED', symbol: 'AED', rate: 3.67, prefix: 'AED ' },
  CAD: { code: 'CAD', symbol: 'CA$', rate: 1.38, prefix: 'CA$ ' },
  SAR: { code: 'SAR', symbol: 'SAR', rate: 3.75, prefix: 'SAR ' },
};

interface AuthUser {
  userId: string;
  email: string;
  name: string;
  userType: 'CUSTOMER' | 'STAFF';
  role: string | null;
  permissions: string[];
}

interface StoreContextType {
  user: AuthUser | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (usdAmount: number) => string;
  cart: CartItem[];
  addToCart: (product: Product, size?: string, quantity?: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  clearCart: () => void;
  savedForLater: CartItem[];
  saveForLater: (productId: string, size: string) => void;
  moveToBagFromSaved: (productId: string, size: string) => void;
  cartTotalUSD: number;
  cartCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: string) => boolean;
  wishlistCount: number;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  isFilterDrawerOpen: boolean;
  setIsFilterDrawerOpen: (open: boolean) => void;
  isOfferOpen: boolean;
  setIsOfferOpen: (open: boolean) => void;
  compareList: Product[];
  toggleCompare: (product: Product) => void;
  isCompared: (productId: string) => boolean;
  isCompareOpen: boolean;
  setIsCompareOpen: (open: boolean) => void;
  recentlyViewed: Product[];
  trackRecentlyViewed: (product: Product) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [savedForLater, setSavedForLater] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isOfferOpen, setIsOfferOpen] = useState(false);
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted cart, wishlist, recentlyViewed, and currency from localStorage
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem('sanaulla_cart');
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedWishlist = localStorage.getItem('sanaulla_wishlist');
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist));

      const savedRecent = localStorage.getItem('sanaulla_recent');
      if (savedRecent) setRecentlyViewed(JSON.parse(savedRecent));

      const savedLater = localStorage.getItem('sanaulla_saved_later');
      if (savedLater) setSavedForLater(JSON.parse(savedLater));

      const savedCurrency = localStorage.getItem('sanaulla_currency') as CurrencyCode | null;
      if (savedCurrency && CURRENCY_RATES[savedCurrency]) {
        setCurrency(savedCurrency);
      }
    } catch {
      // Ignore storage read errors in restricted environments
    } finally {
      setHydrated(true);
    }
  }, []);

  const refreshUser = async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setUser(json.data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    setUser(null);
  };

  // Persist state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('sanaulla_cart', JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('sanaulla_wishlist', JSON.stringify(wishlist));
    } catch {}
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('sanaulla_currency', currency);
    } catch {}
  }, [currency, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('sanaulla_recent', JSON.stringify(recentlyViewed));
    } catch {}
  }, [recentlyViewed, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('sanaulla_saved_later', JSON.stringify(savedForLater));
    } catch {}
  }, [savedForLater, hydrated]);

  const saveForLater = (productId: string, size: string) => {
    const target = cart.find((i) => i.product.id === productId && i.selectedSize === size);
    if (!target) return;
    removeFromCart(productId, size);
    setSavedForLater((prev) => {
      if (prev.some((i) => i.product.id === productId && i.selectedSize === size)) return prev;
      return [...prev, target];
    });
  };

  const moveToBagFromSaved = (productId: string, size: string) => {
    const target = savedForLater.find((i) => i.product.id === productId && i.selectedSize === size);
    if (!target) return;
    setSavedForLater((prev) =>
      prev.filter((i) => !(i.product.id === productId && i.selectedSize === size))
    );
    addToCart(target.product, target.selectedSize, target.quantity);
  };

  const toggleCompare = (product: Product) => {
    setCompareList((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product];
      }
      return [...prev, product];
    });
  };

  const isCompared = (productId: string) => compareList.some((p) => p.id === productId);

  const trackRecentlyViewed = (product: Product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 8);
    });
  };

  // Global keyboard shortcuts (Cmd/Ctrl+K for search, Escape to close modals/drawers)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setQuickViewProduct(null);
        setIsSearchOpen(false);
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        setIsMobileMenuOpen(false);
        setIsFilterDrawerOpen(false);
        setIsOfferOpen(false);
        setIsCompareOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const formatPrice = (usdAmount: number) => {
    const rateInfo = CURRENCY_RATES[currency];
    const converted = Math.round(usdAmount * rateInfo.rate);
    return `${rateInfo.symbol}${converted.toLocaleString()}`;
  };

  const addToCart = (product: Product, size?: string, quantity: number = 1) => {
    const selectedSize = size || (product.sizes && product.sizes[0]) || 'Standard';
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.selectedSize === selectedSize
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.selectedSize === selectedSize
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, selectedSize, quantity }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string, size: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.product.id === productId && item.selectedSize === size)
      )
    );
  };

  const updateQuantity = (productId: string, size: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, size);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId && item.selectedSize === size
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const cartTotalUSD = cart.reduce(
    (sum, item) => sum + item.product.priceUSD * item.quantity,
    0
  );

  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  const toggleWishlist = (product: Product) => {
    const exists = wishlist.some((p) => p.id === product.id);
    setWishlist((prev) =>
      exists ? prev.filter((p) => p.id !== product.id) : [...prev, product]
    );
    if (user) {
      fetch(exists ? `/api/wishlist?productId=${encodeURIComponent(product.id)}` : '/api/wishlist', {
        method: exists ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: exists ? undefined : JSON.stringify({ productId: product.id }),
      }).catch(() => null);
    }
  };

  const isWishlisted = (productId: string) => {
    return wishlist.some((p) => p.id === productId);
  };

  const wishlistCount = wishlist.length;

  return (
    <StoreContext.Provider
      value={{
        user,
        refreshUser,
        logout,
        currency,
        setCurrency,
        formatPrice,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        savedForLater,
        saveForLater,
        moveToBagFromSaved,
        cartTotalUSD,
        cartCount,
        isCartOpen,
        setIsCartOpen,
        wishlist,
        toggleWishlist,
        isWishlisted,
        wishlistCount,
        isWishlistOpen,
        setIsWishlistOpen,
        quickViewProduct,
        setQuickViewProduct,
        isSearchOpen,
        setIsSearchOpen,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        isFilterDrawerOpen,
        setIsFilterDrawerOpen,
        isOfferOpen,
        setIsOfferOpen,
        compareList,
        toggleCompare,
        isCompared,
        isCompareOpen,
        setIsCompareOpen,
        recentlyViewed,
        trackRecentlyViewed,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
