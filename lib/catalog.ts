import { prisma } from './db';
import { Prisma } from '@prisma/client';

export interface ProductImageDTO {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVariantDTO {
  id: string;
  sku: string;
  size: string;
  color: string | null;
  stitchingType: string;
  priceUSD: number | null;
  quantityAvailable: number;
}

export interface ProductAttributeDTO {
  name: string;
  value: string;
}

export interface ProductReviewDTO {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  authorName: string;
  createdAt: string;
  images: string[];
}

export interface CatalogProductDTO {
  id: string;
  slug: string;
  skuPrefix: string;
  title: string;
  description: string | null;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  subcategory: { id: string; name: string; slug: string } | null;
  priceUSD: number;
  originalPriceUSD: number | null;
  discountPercent: number | null;
  fabric: string | null;
  color: string | null;
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  ratingAvg: number;
  reviewsCount: number;
  totalStock: number;
  images: ProductImageDTO[];
  variants: ProductVariantDTO[];
  attributes: ProductAttributeDTO[];
  reviews?: ProductReviewDTO[];
}

type PrismaProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    brand: { select: { id: true; name: true; slug: true } };
    category: { select: { id: true; name: true; slug: true } };
    subcategory: { select: { id: true; name: true; slug: true } };
    images: true;
    variants: { include: { inventory: true } };
    attributes: true;
  };
}>;

export function mapProductToDTO(p: PrismaProductWithRelations): CatalogProductDTO {
  const priceUSD = Number(p.priceUSD);
  const originalPriceUSD = p.originalPriceUSD ? Number(p.originalPriceUSD) : null;
  const discountPercent =
    originalPriceUSD && originalPriceUSD > priceUSD
      ? Math.round(((originalPriceUSD - priceUSD) / originalPriceUSD) * 100)
      : null;

  const variants: ProductVariantDTO[] = p.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    size: v.size,
    color: v.color,
    stitchingType: v.stitchingType,
    priceUSD: v.priceUSD ? Number(v.priceUSD) : null,
    quantityAvailable: v.inventory?.quantityAvailable ?? 0,
  }));

  const totalStock = variants.reduce((sum, v) => sum + v.quantityAvailable, 0);

  return {
    id: p.id,
    slug: p.slug,
    skuPrefix: p.skuPrefix,
    title: p.title,
    description: p.description,
    brand: p.brand,
    category: p.category,
    subcategory: p.subcategory,
    priceUSD,
    originalPriceUSD,
    discountPercent,
    fabric: p.fabric,
    color: p.color,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isFeatured: p.isFeatured,
    ratingAvg: Number(p.ratingAvg),
    reviewsCount: p.reviewsCount,
    totalStock,
    images: [...p.images]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((img) => ({
        id: img.id,
        url: img.url,
        alt: img.alt || p.title,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
      })),
    variants,
    attributes: p.attributes.map((a) => ({ name: a.name, value: a.value })),
  };
}

export interface CatalogQueryParams {
  categorySlugs?: string[];
  brandSlug?: string;
  brandName?: string;
  subCategory?: string;
  fabric?: string;
  color?: string;
  size?: string;
  gender?: string;
  season?: string;
  inStockOnly?: boolean;
  isNew?: boolean;
  isBestseller?: boolean;
  onSaleOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export async function getCatalogProducts(params: CatalogQueryParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(500, Math.max(1, params.limit ?? 12));

  const andConditions: Prisma.ProductWhereInput[] = [
    { isActive: true, deletedAt: null },
  ];

  if (params.categorySlugs && params.categorySlugs.length > 0) {
    andConditions.push({ category: { slug: { in: params.categorySlugs } } });
  }
  if (params.brandSlug) {
    andConditions.push({ brand: { slug: params.brandSlug } });
  }
  if (params.brandName) {
    andConditions.push({ brand: { name: { equals: params.brandName, mode: 'insensitive' } } });
  }
  if (params.subCategory) {
    andConditions.push({ subcategory: { name: { equals: params.subCategory, mode: 'insensitive' } } });
  }
  if (params.fabric) {
    andConditions.push({ fabric: { contains: params.fabric, mode: 'insensitive' } });
  }
  if (params.color) {
    andConditions.push({ color: { contains: params.color, mode: 'insensitive' } });
  }
  if (params.size) {
    andConditions.push({
      variants: { some: { size: { equals: params.size, mode: 'insensitive' }, isActive: true } },
    });
  }
  if (params.gender) {
    andConditions.push({
      attributes: { some: { name: 'Gender', value: { equals: params.gender, mode: 'insensitive' } } },
    });
  }
  if (params.season) {
    andConditions.push({
      attributes: { some: { name: 'Season', value: { contains: params.season, mode: 'insensitive' } } },
    });
  }
  if (params.inStockOnly) {
    andConditions.push({
      variants: { some: { isActive: true, inventory: { quantityAvailable: { gt: 0 } } } },
    });
  }
  if (params.isNew) {
    andConditions.push({ isNew: true });
  }
  if (params.isBestseller) {
    andConditions.push({ isBestseller: true });
  }
  if (params.onSaleOnly) {
    andConditions.push({ originalPriceUSD: { not: null } });
  }
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    andConditions.push({
      priceUSD: {
        ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}),
        ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {}),
      },
    });
  }
  if (params.search) {
    andConditions.push({
      OR: [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
        { fabric: { contains: params.search, mode: 'insensitive' } },
        { brand: { name: { contains: params.search, mode: 'insensitive' } } },
      ],
    });
  }

  const where: Prisma.ProductWhereInput = { AND: andConditions };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    params.sortBy === 'price-low'
      ? [{ priceUSD: 'asc' }]
      : params.sortBy === 'price-high'
      ? [{ priceUSD: 'desc' }]
      : params.sortBy === 'bestselling'
      ? [{ isBestseller: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }]
      : params.sortBy === 'newest'
      ? [{ createdAt: 'desc' }]
      : [
          { category: { sortOrder: 'asc' } },
          { isFeatured: 'desc' },
          { sortOrder: 'asc' },
          { createdAt: 'desc' },
        ];

  const [total, rawItems] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, include: { inventory: true } },
        attributes: true,
      },
    }),
  ]);

  return {
    items: rawItems.map(mapProductToDTO),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getFilterFacetOptions(categorySlugs?: string[]) {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
    deletedAt: null,
    ...(categorySlugs && categorySlugs.length > 0 ? { category: { slug: { in: categorySlugs } } } : {}),
  };

  const products = await prisma.product.findMany({
    where,
    select: {
      fabric: true,
      color: true,
      brand: { select: { name: true, slug: true } },
      subcategory: { select: { name: true } },
      variants: { where: { isActive: true }, select: { size: true } },
      attributes: { select: { name: true, value: true } },
    },
  });

  const brands = new Set<string>();
  const subCategories = new Set<string>();
  const fabrics = new Set<string>();
  const colors = new Set<string>();
  const sizes = new Set<string>();
  const genders = new Set<string>();
  const seasons = new Set<string>();

  for (const p of products) {
    brands.add(p.brand.name);
    if (p.subcategory?.name) subCategories.add(p.subcategory.name);
    if (p.fabric) fabrics.add(p.fabric);
    if (p.color) colors.add(p.color);
    for (const v of p.variants) sizes.add(v.size);
    for (const a of p.attributes) {
      if (a.name === 'Gender') genders.add(a.value);
      if (a.name === 'Season') seasons.add(a.value);
    }
  }

  return {
    brands: Array.from(brands).sort(),
    subCategories: Array.from(subCategories).sort(),
    fabrics: Array.from(fabrics).sort(),
    colors: Array.from(colors).sort(),
    sizes: Array.from(sizes),
    genders: Array.from(genders).sort(),
    seasons: Array.from(seasons).sort(),
  };
}

export async function getProductDetailBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: { OR: [{ slug }, { id: slug }], isActive: true, deletedAt: null },
    include: {
      brand: { select: { id: true, name: true, slug: true } },
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { where: { isActive: true }, include: { inventory: true } },
      attributes: true,
      reviews: {
        where: { isApproved: true, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true } },
          images: true,
        },
      },
    },
  });

  if (!product) return null;

  const dto = mapProductToDTO(product);
  dto.reviews = product.reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    isVerifiedPurchase: r.isVerifiedPurchase,
    authorName: r.user.name,
    createdAt: r.createdAt.toISOString(),
    images: r.images.map((img) => img.url),
  }));

  const [relatedRaw, similarRaw, fbtRaw] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        id: { not: product.id },
        categoryId: product.categoryId,
      },
      take: 4,
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, include: { inventory: true } },
        attributes: true,
      },
    }),
    prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        id: { not: product.id },
        OR: [
          { brandId: product.brandId },
          ...(product.fabric ? [{ fabric: { contains: product.fabric.split(' ')[0], mode: 'insensitive' as const } }] : []),
        ],
      },
      take: 4,
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, include: { inventory: true } },
        attributes: true,
      },
    }),
    prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        id: { not: product.id },
        isBestseller: true,
      },
      take: 2,
      include: {
        brand: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, include: { inventory: true } },
        attributes: true,
      },
    }),
  ]);

  return {
    product: dto,
    relatedProducts: relatedRaw.map(mapProductToDTO),
    similarProducts: similarRaw.map(mapProductToDTO),
    frequentlyBoughtTogether: fbtRaw.map(mapProductToDTO),
  };
}

export async function getAllBrandsWithCounts() {
  return prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
    include: {
      _count: {
        select: { products: { where: { isActive: true, deletedAt: null } } },
      },
    },
  });
}

export async function getActiveStorefrontCategories() {
  return prisma.category.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      slug: true,
      sortOrder: true,
      _count: {
        select: { products: { where: { isActive: true, deletedAt: null } } },
      },
    },
  });
}
