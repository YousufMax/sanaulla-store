import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { BANNERS_SETTING_KEY, getStorefrontBanners } from '@/lib/banners';
import { normalizeProductImageUrl } from '@/lib/image-url';

export const dynamic = 'force-dynamic';

const imageField = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || v.startsWith('/') || /^https?:\/\/.+/i.test(v),
    'Must be a valid http(s) URL or local /... image path'
  );

const heroSlideSchema = z.object({
  id: z.string().min(1),
  tag: z.string().trim().max(60).default(''),
  title: z.string().trim().max(140).default(''),
  subtitle: z.string().trim().max(240).default(''),
  cta: z.string().trim().max(60).default(''),
  link: z.string().trim().max(200).default('/'),
  image: imageField.refine((v) => v.length > 0, 'Slide image is required'),
  imageOpacity: z.number().min(10).max(100).optional(),
  overlayOpacity: z.number().min(0).max(90).optional(),
});

const spotlightSchema = z.object({
  tag: z.string().trim().max(60).default(''),
  title: z.string().trim().max(140).default(''),
  subtitle: z.string().trim().max(240).default(''),
  cta: z.string().trim().max(60).default(''),
  link: z.string().trim().max(200).default('/'),
  image: imageField,
  imageOpacity: z.number().min(10).max(100).optional(),
  overlayOpacity: z.number().min(0).max(90).optional(),
});

const shopTheLookItemSchema = z.object({
  id: z.string().min(1),
  videoUrl: z.string().trim().min(1, 'Video URL is required'),
  productSlug: z.string().trim().max(200).default(''),
  categorySlug: z.string().trim().max(120).default('all'),
  customTitle: z.string().trim().max(160).optional(),
  customImage: z.string().trim().max(500).optional(),
  customPriceUSD: z.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

const bestSellersSectionSchema = z.object({
  enabled: z.boolean().default(true),
  tag: z.string().trim().max(80).default('Trending Worldwide'),
  title: z.string().trim().max(140).default('Best Selling Designer Outfits'),
  maxItems: z.number().int().min(4).max(16).default(4),
  productSlugs: z.array(z.string()).optional(),
});

const bannersSchema = z.object({
  heroSlides: z.array(heroSlideSchema).min(1, 'At least 1 hero slide is required'),
  menSpotlight: spotlightSchema,
  kidsSpotlight: spotlightSchema,
  seasonalBanner: spotlightSchema,
  shopTheLook: z.array(shopTheLookItemSchema).optional(),
  bestSellersSection: bestSellersSectionSchema.optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
    const banners = await getStorefrontBanners();
    return NextResponse.json({ success: true, data: banners });
  } catch (error) {
    return handleApiError(error, 'AdminBannersGet');
  }
}

export async function PUT(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
    const body = await req.json();

    // Normalize Google Drive / external URLs before validating
    if (Array.isArray(body?.heroSlides)) {
      body.heroSlides = body.heroSlides.map((s: Record<string, unknown>) => ({
        ...s,
        image: typeof s.image === 'string' ? normalizeProductImageUrl(s.image) : '',
      }));
    }
    for (const key of ['menSpotlight', 'kidsSpotlight', 'seasonalBanner']) {
      if (body?.[key] && typeof body[key].image === 'string') {
        body[key].image = normalizeProductImageUrl(body[key].image);
      }
    }

    const parsed = bannersSchema.parse(body);

    await prisma.websiteSetting.upsert({
      where: { key: BANNERS_SETTING_KEY },
      update: { value: JSON.stringify(parsed) },
      create: {
        key: BANNERS_SETTING_KEY,
        value: JSON.stringify(parsed),
        group: 'media',
        isPublic: true,
      },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'BANNERS_UPDATED',
      entityType: 'WebsiteSetting',
      entityId: BANNERS_SETTING_KEY,
      metadata: { heroSlidesCount: parsed.heroSlides.length },
    });

    return NextResponse.json({ success: true, data: parsed });
  } catch (error) {
    return handleApiError(error, 'AdminBannersPut');
  }
}
