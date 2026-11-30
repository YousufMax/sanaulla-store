import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedContext, requireAuth } from '@/lib/auth';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { orderCreateSchema } from '@/lib/validators';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { sendCustomerNotification } from '@/lib/notifications';
import { enforceRateLimit } from '@/lib/rate-limit';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const canReadAll = ctx.userType === 'STAFF' && hasPermission(ctx.permissions, PERMISSIONS.ORDERS_READ);

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(canReadAll ? {} : { userId: ctx.userId }),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        payments: true,
        shipments: true,
      },
    });

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    return handleApiError(error, 'OrdersList');
  }
}

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, 'orders:create', 20, 60_000);
    const ctx = await getAuthenticatedContext(req);
    const body = await req.json();
    const data = orderCreateSchema.parse(body);

    const order = await prisma.$transaction(async (tx) => {
      let subtotalUSD = 0;
      const preparedItems: Array<{
        variantId: string;
        inventoryId: string;
        productTitle: string;
        sku: string;
        size: string;
        quantity: number;
        unitPriceUSD: number;
        totalPriceUSD: number;
      }> = [];

      // 1. Validate variants & lock/check stock
      for (const item of data.items) {
        let variant = item.variantId
          ? await tx.productVariant.findUnique({
              where: { id: item.variantId },
              include: {
                product: true,
                inventory: true,
              },
            })
          : null;

        if (!variant && item.productId) {
          const product = await tx.product.findFirst({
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
          throw new NotFoundError(`Product variant ${item.variantId || item.productId} not found`);
        }

        const available = variant.inventory?.quantityAvailable ?? 0;
        if (!variant.inventory || available < item.quantity) {
          throw new AppError(
            `Insufficient stock for ${variant.product.title} (${variant.size})`,
            400,
            'INSUFFICIENT_STOCK'
          );
        }

        const unitPriceUSD = Number(variant.priceUSD ?? variant.product.priceUSD);
        const totalPriceUSD = Number((unitPriceUSD * item.quantity).toFixed(2));
        subtotalUSD += totalPriceUSD;

        preparedItems.push({
          variantId: variant.id,
          inventoryId: variant.inventory.id,
          productTitle: variant.product.title,
          sku: variant.sku,
          size: variant.size,
          quantity: item.quantity,
          unitPriceUSD,
          totalPriceUSD,
        });
      }

      // 2. Server-side coupon validation
      let discountUSD = 0;
      let appliedCouponId: string | null = null;
      if (data.couponCode) {
        const coupon = await tx.coupon.findUnique({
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
            `Minimum order of $${coupon.minOrderUSD} required for this coupon`,
            400,
            'COUPON_MIN_NOT_MET'
          );
        }

        discountUSD =
          coupon.discountType === 'PERCENTAGE'
            ? Number(((subtotalUSD * Number(coupon.value)) / 100).toFixed(2))
            : Math.min(subtotalUSD, Number(coupon.value));
        appliedCouponId = coupon.id;
      }

      // 3. Shipping cost calculation
      let shippingUSD = subtotalUSD >= 150 ? 0 : 15;
      if (data.shippingMethodId) {
        const method = await tx.shippingMethod.findUnique({
          where: { id: data.shippingMethodId },
        });
        if (method && method.isActive) {
          shippingUSD =
            method.freeAboveUSD && subtotalUSD >= Number(method.freeAboveUSD)
              ? 0
              : Number(method.baseCostUSD);
        }
      }

      const totalUSD = Number(Math.max(0, subtotalUSD - discountUSD + shippingUSD).toFixed(2));
      const orderNumber = `SAN-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      // 4. Create Order
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: ctx?.userId ?? null,
          customerEmail: data.customerEmail,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          shippingMethodId: data.shippingMethodId ?? null,
          shippingAddressJson: data.shippingAddress,
          currency: data.currency,
          subtotalUSD,
          discountUSD,
          shippingUSD,
          totalUSD,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          notes: data.notes,
          items: {
            create: preparedItems.map((pi) => ({
              variantId: pi.variantId,
              productTitle: pi.productTitle,
              sku: pi.sku,
              size: pi.size,
              quantity: pi.quantity,
              unitPriceUSD: pi.unitPriceUSD,
              totalPriceUSD: pi.totalPriceUSD,
            })),
          },
          statusHistory: {
            create: {
              status: 'PENDING',
              note: 'Order placed',
              changedBy: ctx?.userId ?? null,
            },
          },
        },
        include: { items: true },
      });

      // 5. Decrement inventory & log stock movements
      for (const pi of preparedItems) {
        await tx.inventory.update({
          where: { id: pi.inventoryId },
          data: {
            quantityAvailable: { decrement: pi.quantity },
            quantityReserved: { increment: pi.quantity },
          },
        });

        await tx.stockMovement.create({
          data: {
            inventoryId: pi.inventoryId,
            userId: ctx?.userId ?? null,
            type: 'OUTBOUND',
            quantity: -pi.quantity,
            reference: createdOrder.orderNumber,
            notes: 'Order checkout deduction',
          },
        });
      }

      // 6. Record Coupon Usage
      if (appliedCouponId) {
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: {
            couponId: appliedCouponId,
            userId: ctx?.userId ?? null,
            orderId: createdOrder.id,
          },
        });
      }

      // 7. Create Payment record
      await tx.payment.create({
        data: {
          orderId: createdOrder.id,
          method: data.paymentMethod,
          status: 'PENDING',
          amountUSD: totalUSD,
          currency: data.currency,
          transactions: {
            create: {
              provider: data.paymentMethod.toLowerCase(),
              amountUSD: totalUSD,
              status: 'PENDING',
            },
          },
        },
      });

      // 8. Clear authenticated user's cart
      if (ctx?.userId) {
        const userCart = await tx.cart.findFirst({ where: { userId: ctx.userId } });
        if (userCart) {
          await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
        }
      }

      return createdOrder;
    });

    await recordAuditLog({
      userId: ctx?.userId ?? null,
      action: 'ORDER_CREATED',
      entityType: 'Order',
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, totalUSD: Number(order.totalUSD) },
    });

    await sendCustomerNotification({
      userId: ctx?.userId ?? null,
      email: order.customerEmail,
      type: 'ORDER_CONFIRMATION',
      title: `Order ${order.orderNumber} Confirmed`,
      message: `Thank you ${order.customerName}! Your order ${order.orderNumber} for $${Number(order.totalUSD).toFixed(2)} has been received.`,
      orderNumber: order.orderNumber,
    });

    return NextResponse.json({ success: true, data: order }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'OrderCreate');
  }
}
