import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { loginSchema } from '@/lib/validators';
import { createSessionForUser, SESSION_COOKIE_NAME, verifyPassword } from '@/lib/auth';
import { handleApiError, UnauthorizedError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { enforceRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, 'auth:login', 15, 60_000);
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        staff: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (!user || user.deletedAt !== null || !user.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const { jwtToken, expiresAt } = await createSessionForUser({
      userId: user.id,
      userType: user.userType,
      userAgent: req.headers.get('user-agent'),
      ipAddress: req.headers.get('x-forwarded-for'),
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'USER_LOGGED_IN',
      entityType: 'User',
      entityId: user.id,
    });

    const roleSlug = user.staff?.isActive ? user.staff.role.slug : null;
    const permissions = user.staff?.isActive
      ? user.staff.role.permissions.map((rp) => rp.permission.code)
      : [];

    const res = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          userType: user.userType,
          role: roleSlug,
          permissions,
        },
        token: jwtToken,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, jwtToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      expires: expiresAt,
      path: '/',
    });

    return res;
  } catch (error) {
    return handleApiError(error, 'AuthLogin');
  }
}
