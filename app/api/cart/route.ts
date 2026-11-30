import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { cartItemSchema } from '@/lib/validators';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const cart = await prisma.cart.findFirst({
      where: { userId: ctx.userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: { where: { isPrimary: true }, take: 1 },
                    brand: { select: { name: true } },
                  },
                },
                inventory: { select: { quantityAvailable: true } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: cart ?? { userId: ctx.userId, items: [] },
    });
  } catch (error) {
    return handleApiError(error, 'CartGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const { variantId, quantity } = cartItemSchema.parse(body);

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { inventory: true, product: true },
    });

    if (!variant || !variant.isActive || variant.product.deletedAt !== null) {
      throw new NotFoundError('Product variant not found');
    }

    const available = variant.inventory?.quantityAvailable ?? 0;
    if (available < quantity) {
      throw new AppError(`Only ${available} item(s) available in stock`, 400, 'INSUFFICIENT_STOCK');
    }

    const cart = await prisma.$transaction(async (tx) => {
      let userCart = await tx.cart.findFirst({ where: { userId: ctx.userId } });
      if (!userCart) {
        userCart = await tx.cart.create({ data: { userId: ctx.userId } });
      }

      const existingItem = await tx.cartItem.findUnique({
        where: { cartId_variantId: { cartId: userCart.id, variantId } },
      });

      if (existingItem) {
        const newQty = existingItem.quantity + quantity;
        if (newQty > available) {
          throw new AppError(`Only ${available} item(s) available in stock`, 400, 'INSUFFICIENT_STOCK');
        }
        await tx.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: newQty },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: userCart.id,
            variantId,
            quantity,
          },
        });
      }

      return tx.cart.findUnique({
        where: { id: userCart.id },
        include: { items: true },
      });
    });

    return NextResponse.json({ success: true, data: cart }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'CartAdd');
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const { searchParams } = new URL(req.url);
    const variantId = searchParams.get('variantId');

    const userCart = await prisma.cart.findFirst({ where: { userId: ctx.userId } });
    if (!userCart) {
      return NextResponse.json({ success: true, message: 'Cart already empty' });
    }

    if (variantId) {
      await prisma.cartItem.deleteMany({
        where: { cartId: userCart.id, variantId },
      });
    } else {
      await prisma.cartItem.deleteMany({
        where: { cartId: userCart.id },
      });
    }

    return NextResponse.json({ success: true, message: 'Cart updated' });
  } catch (error) {
    return handleApiError(error, 'CartDelete');
  }
}
