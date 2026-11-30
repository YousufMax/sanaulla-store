import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

const staffUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  roleSlug: z.string().optional(),
  department: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const adminCtx = await requireStaffPermission(PERMISSIONS.STAFF_MANAGE, req);
    const body = await req.json();
    const data = staffUpdateSchema.parse(body);

    const existing = await prisma.staff.findUnique({ where: { id: params.id } });
    if (!existing) throw new NotFoundError('Staff member not found');

    let roleId = existing.roleId;
    if (data.roleSlug) {
      const role = await prisma.role.findUnique({ where: { slug: data.roleSlug } });
      if (!role) throw new NotFoundError(`Role '${data.roleSlug}' not found`);
      roleId = role.id;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const staff = await tx.staff.update({
        where: { id: params.id },
        data: {
          roleId,
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.department !== undefined ? { department: data.department } : {}),
        },
        include: {
          user: { select: { id: true, name: true, email: true, isActive: true } },
          role: { select: { id: true, name: true, slug: true } },
        },
      });

      if (data.isActive !== undefined) {
        await tx.user.update({
          where: { id: existing.userId },
          data: { isActive: data.isActive },
        });
      }

      return staff;
    });

    await recordAuditLog({
      userId: adminCtx.userId,
      action: 'STAFF_UPDATED',
      entityType: 'Staff',
      entityId: params.id,
      metadata: data,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminStaffPatch');
  }
}
