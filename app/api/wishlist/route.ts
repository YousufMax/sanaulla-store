import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { handleApiError, NotFoundError } from '@/lib/errors';

const wishlistToggleSchema = z.object({
  productId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const items = await prisma.wishlist.findMany({
      where: { userId: ctx.userId },
      include: {
        product: {
          include: {
            brand: { select: { name: true, slug: true } },
            category: { select: { name: true, slug: true } },
            images: { where: { isPrimary: true }, take: 1 },
            variants: { include: { inventory: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: items });
  } catch (error) {
    return handleApiError(error, 'WishlistGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const { productId } = wishlistToggleSchema.parse(body);

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: productId }, { slug: productId }], deletedAt: null },
    });
    if (!product) throw new NotFoundError('Product not found');

    const item = await prisma.wishlist.upsert({
      where: { userId_productId: { userId: ctx.userId, productId: product.id } },
      update: {},
      create: { userId: ctx.userId, productId: product.id },
    });

    return NextResponse.json({ success: true, data: item }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'WishlistAdd');
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');

    if (productId) {
      await prisma.wishlist.deleteMany({
        where: { userId: ctx.userId, productId },
      });
    } else {
      await prisma.wishlist.deleteMany({ where: { userId: ctx.userId } });
    }

    return NextResponse.json({ success: true, message: 'Wishlist updated' });
  } catch (error) {
    return handleApiError(error, 'WishlistDelete');
  }
}
