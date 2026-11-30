import { prisma } from '@/lib/db';

export interface HeroSlideConfig {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  link: string;
  image: string;
  imageOpacity?: number;
  overlayOpacity?: number;
}

export interface SpotlightBannerConfig {
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  link: string;
  image: string;
  imageOpacity?: number;
  overlayOpacity?: number;
}

export interface ShopTheLookItem {
  id: string;
  videoUrl: string;
  productSlug: string;
  categorySlug: string;
  customTitle?: string;
  customImage?: string;
  customPriceUSD?: number;
  isActive?: boolean;
}

export interface BestSellersSectionConfig {
  enabled: boolean;
  tag: string;
  title: string;
  maxItems: number;
  productSlugs?: string[];
}

export interface StorefrontBannerConfig {
  heroSlides: HeroSlideConfig[];
  menSpotlight: SpotlightBannerConfig;
  kidsSpotlight: SpotlightBannerConfig;
  seasonalBanner: SpotlightBannerConfig;
  shopTheLook?: ShopTheLookItem[];
  bestSellersSection?: BestSellersSectionConfig;
}

export const BANNERS_SETTING_KEY = 'storefront_banners_json';

export const DEFAULT_BANNERS: StorefrontBannerConfig = {
  heroSlides: [
    {
      id: 'slide-1',
      tag: 'Seasonal Sale',
      title: 'Grand Couture & Pret Sale',
      subtitle: 'Up to 30% off summer lawn and 15% off formal ensembles.',
      cta: 'Shop Collection',
      link: '/women',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCdRlxyLQ0vF7FE0pJIcuET16de7yTCDdwN-_hjISgqj1Y4epyOUTK-xZih2NMKTFlmNRcVuCW7jGCgU7l1FsmPEu6RiPGy8-wh0TxvmywcXaWvpDf88_WDO0_uQ3pP-gG57atFwLElAjy4oME9YF6v4_IkrZwq5cr6ol3GzoIZza8dJFutrQ4LjzJiT1FtPQG7FdFkQO8pPUbJIj2gkE6BzE1QyQTzH7IUXrhFpqdDDDEvHVE40WQz',
    },
    {
      id: 'slide-2',
      tag: 'Eid 2026',
      title: 'Eid Collection 2026',
      subtitle: 'Embroidered lawn, silk, and festive formals from leading designers.',
      cta: 'Explore Eid 2026',
      link: '/eid-collection-2026',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCMIWtbIIHtYA8U9zY_JYS6RZbLZ3NSnB4zF3_X7nYnVpZYppO0VurVFQaDkM9mZTLnUG0Jj3N5k_6lIjHhXyJV-4-KrCzBmE5rAJKnJFpvX4Dru0xGRckxQzADl_CN07gy2KLtoAwOo9sWbjgo0rm7tRux6kW9DFyoMvu8eYyfR4U3FkO1kYkZxDIKmTsueqV1TY3J6CN6ztta6TLSEv5tNvXkUIqjFRkUDC0TBbkj_AjkGMStrwP_',
    },
  ],
  menSpotlight: {
    tag: "Men's Eastern Wear",
    title: 'Kurta Pajama & Sherwanis',
    subtitle: 'Tailored cotton, wash-and-wear, and formal menswear.',
    cta: "Shop Men's Collection",
    link: '/men',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAfM4RQlLbiT04mrFO2bZrpizXZAbWqnNbLLuKKI3MLhYXk2DXgWVidWoyecbxi8rjDdhymNb0DiPuXbdXPNKwhHxyLb_PogbUTdVQzt-IA7G8nQCJmt_qHw86WEufyiyWlGrgcPhZiSec4pxALF8Qc9TB5WucO8EriOspVBT2j7qj_UMmUwAry1harnwUF2pO6hteY6NfENzaV1g-eTupiAATUpVsR1ad4-eYliGA',
  },
  kidsSpotlight: {
    tag: "Kids' Festive Pret",
    title: 'Ghararas, Frocks & Kurtas',
    subtitle: 'Comfortable festive outfits for boys and girls.',
    cta: "Shop Kids' Collection",
    link: '/kids',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDm_VF7he50My2-xuWBPZyucUyCcYwxXX4KXjpu93NeAFKkJOOC0GBa3OkNL0rYEeYdeyN9sOJ4eeUOB5DgFjlpVLngtI_Nn8kHkirj8JC26vfD6efcS3ICITsqSD7vFhkyO-3tJcOKaCpef7D7g3X7sx-vKRB5HDYGGgEZ3BEA-N_sHm81pGGQLWSyytRLudoZyK5Gj72lGXLV8hA5XSfLzmNW1vfVAvjTQBzohdm3SSpVBjZQ-H_2',
  },
  seasonalBanner: {
    tag: 'Seasonal Release',
    title: 'Eid Collection 2026',
    subtitle: 'Embroidered lawn, chiffon, and formal ensembles from leading designer houses.',
    cta: 'Shop Eid Collection',
    link: '/eid-collection-2026',
    image: '',
  },
  shopTheLook: [
    {
      id: 'look-1',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/84e1a6e53a6c4f8d906380a45c8539ce/84e1a6e53a6c4f8d906380a45c8539ce.HD-1080p-4.8Mbps-98889315.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Signature Embroidered Lawn',
      isActive: true,
    },
    {
      id: 'look-2',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/3d77342210164c31ab5290ea2b86c9e7/3d77342210164c31ab5290ea2b86c9e7.HD-1080p-4.8Mbps-98889314.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Luxury Festive Formal',
      isActive: true,
    },
    {
      id: 'look-3',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/79ccf4f63e9e4e76ac4c89edbcf6805a/79ccf4f63e9e4e76ac4c89edbcf6805a.HD-1080p-4.8Mbps-98889313.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Embroidered Chiffon Ensemble',
      isActive: true,
    },
    {
      id: 'look-4',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/6570ddd3e7344b2ba13387c5ee5482c3/6570ddd3e7344b2ba13387c5ee5482c3.HD-1080p-4.8Mbps-93684357.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Bridal & Festive Couture',
      isActive: true,
    },
    {
      id: 'look-5',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/a4e91fb2531d45e2b1302a67b428bcf7/a4e91fb2531d45e2b1302a67b428bcf7.HD-1080p-4.8Mbps-93701774.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Unstitched Festive 3-Piece',
      isActive: true,
    },
    {
      id: 'look-6',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/25172f623ccc4eeea74106503cea3889/25172f623ccc4eeea74106503cea3889.HD-1080p-4.8Mbps-92843632.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Designer Luxury Pret',
      isActive: true,
    },
    {
      id: 'look-7',
      videoUrl:
        'https://go.sanaullastore.com/cdn/shop/videos/c/vp/8cbce18d3f7f42ea8bacfa6e5c9c7ebc/8cbce18d3f7f42ea8bacfa6e5c9c7ebc.HD-1080p-4.8Mbps-92858380.mp4?v=0',
      productSlug: '',
      categorySlug: 'women',
      customTitle: 'Summer Pret Collection',
      isActive: true,
    },
  ],
  bestSellersSection: {
    enabled: true,
    tag: 'Trending Worldwide',
    title: 'Best Selling Designer Outfits',
    maxItems: 4,
    productSlugs: [],
  },
};

export async function getStorefrontBanners(): Promise<StorefrontBannerConfig> {
  try {
    const setting = await prisma.websiteSetting.findUnique({
      where: { key: BANNERS_SETTING_KEY },
    });
    if (!setting?.value) return DEFAULT_BANNERS;
    const parsed = JSON.parse(setting.value) as Partial<StorefrontBannerConfig>;
    return {
      heroSlides:
        Array.isArray(parsed.heroSlides) && parsed.heroSlides.length > 0
          ? parsed.heroSlides
          : DEFAULT_BANNERS.heroSlides,
      menSpotlight: { ...DEFAULT_BANNERS.menSpotlight, ...(parsed.menSpotlight || {}) },
      kidsSpotlight: { ...DEFAULT_BANNERS.kidsSpotlight, ...(parsed.kidsSpotlight || {}) },
      seasonalBanner: { ...DEFAULT_BANNERS.seasonalBanner, ...(parsed.seasonalBanner || {}) },
      shopTheLook:
        Array.isArray(parsed.shopTheLook) && parsed.shopTheLook.length > 0
          ? parsed.shopTheLook
          : DEFAULT_BANNERS.shopTheLook,
      bestSellersSection: {
        ...DEFAULT_BANNERS.bestSellersSection!,
        ...(parsed.bestSellersSection || {}),
      },
    };
  } catch {
    return DEFAULT_BANNERS;
  }
}
