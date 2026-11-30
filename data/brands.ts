export interface BrandInfo {
  name: string;
  slug: string;
  count: number;
  featured?: boolean;
}

export const FEATURED_BRANDS: BrandInfo[] = [
  { name: 'Maria.B', slug: 'maria-b', count: 48, featured: true },
  { name: 'Sana Safinaz', slug: 'sana-safinaz', count: 36, featured: true },
  { name: 'Asim Jofa', slug: 'asim-jofa', count: 52, featured: true },
  { name: 'Baroque', slug: 'baroque', count: 42, featured: true },
  { name: 'Gul Ahmed', slug: 'gul-ahmed', count: 64, featured: true },
  { name: 'Khaadi', slug: 'khaadi', count: 58, featured: true },
  { name: 'Sapphire', slug: 'sapphire', count: 39, featured: true },
  { name: 'Suffuse by Sana Yasir', slug: 'suffuse', count: 24, featured: true },
  { name: 'Nishat Linen', slug: 'nishat-linen', count: 31, featured: true },
  { name: 'Zaha by Khadijah Shah', slug: 'zaha', count: 19, featured: true },
  { name: 'Elan', slug: 'elan', count: 27, featured: true },
  { name: 'Crimson', slug: 'crimson', count: 22, featured: true },
  { name: 'Republic Menswear', slug: 'republic', count: 18, featured: true },
  { name: 'J. Junaid Jamshed', slug: 'junaid-jamshed', count: 45, featured: true },
];
