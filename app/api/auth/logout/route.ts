import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedContext, SESSION_COOKIE_NAME } from '@/lib/auth';
import { handleApiError } from '@/lib/errors';

export async function POST(req: NextRequest) {
  try {
    const ctx = await getAuthenticatedContext(req);
    if (ctx) {
      await prisma.session.update({
        where: { id: ctx.sessionId },
        data: { revokedAt: new Date() },
      });
    }

    const res = NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    });

    res.cookies.set(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      expires: new Date(0),
      path: '/',
    });

    return res;
  } catch (error) {
    return handleApiError(error, 'AuthLogout');
  }
}
