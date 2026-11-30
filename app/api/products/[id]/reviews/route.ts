import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { ConflictError, handleApiError, NotFoundError } from '@/lib/errors';

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120).optional(),
  comment: z.string().trim().min(5).max(2000),
  images: z.array(z.string().url()).max(5).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const data = reviewSchema.parse(body);

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: params.id }, { slug: params.id }], deletedAt: null },
      include: { variants: { select: { id: true } } },
    });

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const existing = await prisma.review.findUnique({
      where: { productId_userId: { productId: product.id, userId: ctx.userId } },
    });
    if (existing) {
      throw new ConflictError('You have already reviewed this product');
    }

    // Check if user has a delivered/confirmed order containing this product
    const variantIds = product.variants.map((v) => v.id);
    const verifiedOrder = await prisma.order.findFirst({
      where: {
        userId: ctx.userId,
        deletedAt: null,
        status: { in: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
        items: { some: { variantId: { in: variantIds } } },
      },
    });

    const created = await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          productId: product.id,
          userId: ctx.userId,
          rating: data.rating,
          title: data.title ?? null,
          comment: data.comment,
          isVerifiedPurchase: Boolean(verifiedOrder),
          isApproved: true,
          ...(data.images && data.images.length > 0
            ? {
                images: {
                  create: data.images.map((url) => ({ url })),
                },
              }
            : {}),
        },
        include: {
          user: { select: { name: true } },
          images: true,
        },
      });

      const stats = await tx.review.aggregate({
        where: { productId: product.id, isApproved: true, deletedAt: null },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: product.id },
        data: {
          ratingAvg: stats._avg.rating ?? data.rating,
          reviewsCount: stats._count.rating,
        },
      });

      return review;
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'ProductReviewCreate');
  }
}
