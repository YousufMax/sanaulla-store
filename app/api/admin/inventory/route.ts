import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.INVENTORY_READ, req);
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get('filter'); // 'low' | 'out' | 'all'

    const [inventories, movements] = await Promise.all([
      prisma.inventory.findMany({
        include: {
          variant: {
            include: {
              product: { select: { id: true, title: true, slug: true, skuPrefix: true } },
            },
          },
        },
        orderBy: { quantityAvailable: 'asc' },
      }),
      prisma.stockMovement.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: {
          inventory: {
            include: { variant: { select: { sku: true, size: true } } },
          },
          user: { select: { name: true } },
        },
      }),
    ]);

    const filtered =
      filter === 'out'
        ? inventories.filter((i) => i.quantityAvailable <= 0)
        : filter === 'low'
        ? inventories.filter((i) => i.quantityAvailable > 0 && i.quantityAvailable <= i.reorderPoint)
        : inventories;

    return NextResponse.json({
      success: true,
      data: { inventories: filtered, movements },
    });
  } catch (error) {
    return handleApiError(error, 'AdminInventoryGet');
  }
}

const adjustSchema = z.object({
  inventoryId: z.string().cuid(),
  type: z.enum(['INBOUND', 'OUTBOUND', 'ADJUSTMENT']),
  quantity: z.number().int().min(1).max(10000),
  notes: z.string().trim().max(300).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.INVENTORY_MANAGE, req);
    const body = await req.json();
    const data = adjustSchema.parse(body);

    const inv = await prisma.inventory.findUnique({ where: { id: data.inventoryId } });
    if (!inv) throw new NotFoundError('Inventory record not found');

    const delta = data.type === 'OUTBOUND' ? -data.quantity : data.quantity;
    const newQty =
      data.type === 'ADJUSTMENT' ? data.quantity : inv.quantityAvailable + delta;

    if (newQty < 0) {
      throw new AppError('Resulting stock cannot be negative', 400, 'NEGATIVE_STOCK');
    }

    const movementQty =
      data.type === 'ADJUSTMENT' ? newQty - inv.quantityAvailable : delta;

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.inventory.update({
        where: { id: inv.id },
        data: { quantityAvailable: newQty },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          userId: staffCtx.userId,
          type: data.type,
          quantity: movementQty,
          notes: data.notes || `Manual ${data.type}`,
        },
      });

      return record;
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'INVENTORY_ADJUSTED',
      entityType: 'Inventory',
      entityId: updated.id,
      metadata: { type: data.type, from: inv.quantityAvailable, to: newQty },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminInventoryAdjust');
  }
}
