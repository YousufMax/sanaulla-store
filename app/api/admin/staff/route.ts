import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { staffCreateSchema } from '@/lib/validators';
import { ConflictError, handleApiError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.STAFF_MANAGE, req);

    const staff = await prisma.staff.findMany({
      where: { deletedAt: null },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true } },
        role: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: staff });
  } catch (error) {
    return handleApiError(error, 'StaffList');
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminCtx = await requireStaffPermission(PERMISSIONS.STAFF_MANAGE, req);
    const body = await req.json();
    const data = staffCreateSchema.parse(body);

    const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      throw new ConflictError('A user with this email already exists');
    }

    const role = await prisma.role.findUnique({ where: { slug: data.roleSlug } });
    if (!role) {
      throw new NotFoundError(`Role '${data.roleSlug}' not found`);
    }

    const passwordHash = await hashPassword(data.password);

    const staff = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
          userType: 'STAFF',
          emailVerifiedAt: new Date(),
        },
      });

      return tx.staff.create({
        data: {
          userId: user.id,
          roleId: role.id,
          employeeCode: data.employeeCode,
          department: data.department ?? null,
        },
        include: {
          user: { select: { id: true, name: true, email: true, userType: true } },
          role: { select: { id: true, name: true, slug: true } },
        },
      });
    });

    await recordAuditLog({
      userId: adminCtx.userId,
      action: 'STAFF_CREATED',
      entityType: 'Staff',
      entityId: staff.id,
      metadata: { roleSlug: role.slug, employeeCode: staff.employeeCode },
    });

    return NextResponse.json({ success: true, data: staff }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'StaffCreate');
  }
}
