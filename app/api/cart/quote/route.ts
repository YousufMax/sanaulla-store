import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';

const quoteSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().optional(),
        productId: z.string().optional(),
        size: z.string().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  couponCode: z.string().trim().max(50).optional(),
  shippingMethodId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = quoteSchema.parse(body);

    let subtotalUSD = 0;
    const resolvedItems: Array<{
      variantId: string;
      sku: string;
      title: string;
      size: string;
      quantity: number;
      unitPriceUSD: number;
      lineTotalUSD: number;
      stockAvailable: number;
    }> = [];

    for (const item of data.items) {
      let variant = item.variantId
        ? await prisma.productVariant.findUnique({
            where: { id: item.variantId },
            include: { product: true, inventory: true },
          })
        : null;

      if (!variant && item.productId) {
        const product = await prisma.product.findFirst({
          where: {
            OR: [
              { id: item.productId },
              { slug: item.productId },
              { skuPrefix: item.productId.toUpperCase() },
            ],
            deletedAt: null,
          },
          include: {
            variants: { where: { isActive: true }, include: { inventory: true } },
          },
        });
        if (product && product.variants.length > 0) {
          const matched =
            product.variants.find(
              (v) => v.size.toLowerCase() === (item.size || '').toLowerCase()
            ) ?? product.variants[0];
          variant = { ...matched, product };
        }
      }

      if (!variant || !variant.isActive || variant.product.deletedAt !== null) {
        throw new NotFoundError('One or more selected products are no longer available');
      }

      const available = variant.inventory?.quantityAvailable ?? 0;
      if (available < item.quantity) {
        throw new AppError(
          `Only ${available} left in stock for ${variant.product.title} (${variant.size})`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      const unitPriceUSD = Number(variant.priceUSD ?? variant.product.priceUSD);
      const lineTotalUSD = Number((unitPriceUSD * item.quantity).toFixed(2));
      subtotalUSD += lineTotalUSD;

      resolvedItems.push({
        variantId: variant.id,
        sku: variant.sku,
        title: variant.product.title,
        size: variant.size,
        quantity: item.quantity,
        unitPriceUSD,
        lineTotalUSD,
        stockAvailable: available,
      });
    }

    let discountUSD = 0;
    let couponApplied: string | null = null;
    if (data.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: data.couponCode.toUpperCase() },
      });
      const now = new Date();
      if (
        !coupon ||
        !coupon.isActive ||
        coupon.deletedAt !== null ||
        (coupon.startsAt && coupon.startsAt > now) ||
        (coupon.expiresAt && coupon.expiresAt < now) ||
        (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses)
      ) {
        throw new AppError('Coupon code is invalid or expired', 400, 'INVALID_COUPON');
      }
      if (coupon.minOrderUSD && subtotalUSD < Number(coupon.minOrderUSD)) {
        throw new AppError(
          `Minimum order of $${coupon.minOrderUSD} required for ${coupon.code}`,
          400,
          'COUPON_MIN_NOT_MET'
        );
      }
      discountUSD =
        coupon.discountType === 'PERCENTAGE'
          ? Number(((subtotalUSD * Number(coupon.value)) / 100).toFixed(2))
          : Math.min(subtotalUSD, Number(coupon.value));
      couponApplied = coupon.code;
    }

    let shippingUSD = subtotalUSD >= 150 ? 0 : 15;
    let shippingLabel = 'Standard Worldwide Dispatch';
    if (data.shippingMethodId) {
      const method = await prisma.shippingMethod.findUnique({
        where: { id: data.shippingMethodId },
        include: { zone: true },
      });
      if (method && method.isActive) {
        shippingUSD =
          method.freeAboveUSD && subtotalUSD >= Number(method.freeAboveUSD)
            ? 0
            : Number(method.baseCostUSD);
        shippingLabel = `${method.zone.name} — ${method.name}`;
      }
    }

    const totalUSD = Number(Math.max(0, subtotalUSD - discountUSD + shippingUSD).toFixed(2));

    return NextResponse.json({
      success: true,
      data: {
        items: resolvedItems,
        subtotalUSD,
        discountUSD,
        couponApplied,
        shippingUSD,
        shippingLabel,
        totalUSD,
      },
    });
  } catch (error) {
    return handleApiError(error, 'CartQuote');
  }
}
