import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.USERS_READ, req);
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim();

    const customers = await prisma.user.findMany({
      where: {
        userType: 'CUSTOMER',
        deletedAt: null,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        customerProfile: true,
        addresses: true,
        orders: {
          orderBy: { createdAt: 'desc' },
          select: { id: true, orderNumber: true, totalUSD: true, status: true, createdAt: true },
        },
      },
    });

    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    return handleApiError(error, 'AdminCustomersGet');
  }
}
