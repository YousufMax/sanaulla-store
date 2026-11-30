import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { handleApiError } from '@/lib/errors';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const profile = await prisma.customerProfile.findUnique({
      where: { userId: ctx.userId },
    });

    return NextResponse.json({
      success: true,
      data: {
        userId: ctx.userId,
        email: ctx.email,
        name: ctx.name,
        userType: ctx.userType,
        role: ctx.roleSlug,
        permissions: ctx.permissions,
        profile,
      },
    });
  } catch (error) {
    return handleApiError(error, 'AuthMe');
  }
}
