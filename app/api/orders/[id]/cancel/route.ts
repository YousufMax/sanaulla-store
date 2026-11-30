import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { AppError, ForbiddenError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { sendCustomerNotification } from '@/lib/notifications';

const cancelSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const { reason } = cancelSchema.parse(body);

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: params.id }, { orderNumber: params.id }], deletedAt: null },
      include: { items: true },
    });

    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== ctx.userId && ctx.userType !== 'STAFF') {
      throw new ForbiddenError('You cannot cancel this order');
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new AppError(
        `Order cannot be cancelled once it is ${order.status}`,
        400,
        'CANNOT_CANCEL_ORDER'
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: 'CANCELLED',
          note: reason || 'Cancelled by customer',
          changedBy: ctx.userId,
        },
      });

      // Restock items
      for (const item of order.items) {
        if (!item.variantId) continue;
        const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
        if (inv) {
          await tx.inventory.update({
            where: { id: inv.id },
            data: {
              quantityAvailable: { increment: item.quantity },
              quantityReserved: { decrement: Math.min(inv.quantityReserved, item.quantity) },
            },
          });
          await tx.stockMovement.create({
            data: {
              inventoryId: inv.id,
              userId: ctx.userId,
              type: 'RETURN_RESTOCK',
              quantity: item.quantity,
              reference: order.orderNumber,
              notes: 'Restocked on customer cancellation',
            },
          });
        }
      }

      return cancelled;
    });

    await recordAuditLog({
      userId: ctx.userId,
      action: 'ORDER_CANCELLED',
      entityType: 'Order',
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, reason },
    });

    await sendCustomerNotification({
      userId: order.userId,
      email: order.customerEmail,
      type: 'CANCELLATION_NOTIFICATION',
      title: `Order ${order.orderNumber} Cancelled`,
      message: `Your order ${order.orderNumber} has been cancelled and inventory released.`,
      orderNumber: order.orderNumber,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'OrderCancel');
  }
}
