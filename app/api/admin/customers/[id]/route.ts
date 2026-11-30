import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

const updateCustomerSchema = z.object({
  isActive: z.boolean().optional(),
  loyaltyTier: z.string().trim().max(40).optional(),
  note: z.string().trim().max(500).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.USERS_MANAGE, req);
    const body = await req.json();
    const data = updateCustomerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { id: params.id } });
    if (!existing) throw new NotFoundError('Customer not found');

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: params.id },
        data: {
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });
      if (data.loyaltyTier) {
        await tx.customerProfile.upsert({
          where: { userId: params.id },
          update: { loyaltyTier: data.loyaltyTier },
          create: { userId: params.id, loyaltyTier: data.loyaltyTier },
        });
      }
      return user;
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'CUSTOMER_UPDATED',
      entityType: 'User',
      entityId: params.id,
      metadata: { isActive: data.isActive, loyaltyTier: data.loyaltyTier, note: data.note },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminCustomerPatch');
  }
}
