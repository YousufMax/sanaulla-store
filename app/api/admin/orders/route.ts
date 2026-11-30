import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { sendCustomerNotification } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.ORDERS_READ, req);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(status && status !== 'ALL' ? { status: status as never } : {}),
        ...(search
          ? {
              OR: [
                { orderNumber: { contains: search, mode: 'insensitive' } },
                { customerName: { contains: search, mode: 'insensitive' } },
                { customerEmail: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        payments: true,
        shipments: true,
        returns: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    return handleApiError(error, 'AdminOrdersGet');
  }
}

const courierAssignSchema = z.object({
  orderId: z.string().min(1),
  carrier: z.string().trim().min(2).max(80),
  trackingNumber: z.string().trim().min(3).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.ORDERS_MANAGE, req);
    const body = await req.json();
    const data = courierAssignSchema.parse(body);

    const order = await prisma.order.findUnique({ where: { id: data.orderId } });
    if (!order) throw new NotFoundError('Order not found');

    const shipment = await prisma.$transaction(async (tx) => {
      const existing = await tx.shipment.findFirst({ where: { orderId: order.id } });
      const saved = existing
        ? await tx.shipment.update({
            where: { id: existing.id },
            data: {
              carrier: data.carrier,
              trackingNumber: data.trackingNumber,
              status: 'IN_TRANSIT',
              shippedAt: new Date(),
            },
          })
        : await tx.shipment.create({
            data: {
              orderId: order.id,
              carrier: data.carrier,
              trackingNumber: data.trackingNumber,
              status: 'IN_TRANSIT',
              shippedAt: new Date(),
            },
          });

      await tx.order.update({
        where: { id: order.id },
        data: { status: 'SHIPPED' },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: 'SHIPPED',
          note: `Assigned to ${data.carrier} (Tracking: ${data.trackingNumber})`,
          changedBy: staffCtx.userId,
        },
      });

      return saved;
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'COURIER_ASSIGNED',
      entityType: 'Shipment',
      entityId: shipment.id,
      metadata: { orderNumber: order.orderNumber, carrier: data.carrier, trackingNumber: data.trackingNumber },
    });

    await sendCustomerNotification({
      userId: order.userId,
      email: order.customerEmail,
      type: 'SHIPMENT_NOTIFICATION',
      title: `Order ${order.orderNumber} Shipped`,
      message: `Your parcel has been dispatched via ${data.carrier}. Tracking #: ${data.trackingNumber}`,
      orderNumber: order.orderNumber,
    });

    return NextResponse.json({ success: true, data: shipment });
  } catch (error) {
    return handleApiError(error, 'AdminCourierAssign');
  }
}
