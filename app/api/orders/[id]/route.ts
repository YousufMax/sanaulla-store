import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, requireStaffPermission } from '@/lib/auth';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { orderStatusUpdateSchema } from '@/lib/validators';
import { ForbiddenError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireAuth(req);

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: params.id }, { orderNumber: params.id }],
        deletedAt: null,
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        payments: { include: { transactions: true } },
        shipments: true,
      },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    const canReadAll = ctx.userType === 'STAFF' && hasPermission(ctx.permissions, PERMISSIONS.ORDERS_READ);
    if (!canReadAll && order.userId !== ctx.userId) {
      throw new ForbiddenError('You do not have access to this order');
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return handleApiError(error, 'OrderDetail');
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.ORDERS_MANAGE, req);
    const body = await req.json();
    const { status, note } = orderStatusUpdateSchema.parse(body);

    const existing = await prisma.order.findFirst({
      where: { id: params.id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundError('Order not found');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.update({
        where: { id: params.id },
        data: { status },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status,
          note: note ?? `Status updated to ${status}`,
          changedBy: staffCtx.userId,
        },
      });

      return order;
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: updated.id,
      metadata: { from: existing.status, to: status },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'OrderStatusUpdate');
  }
}
