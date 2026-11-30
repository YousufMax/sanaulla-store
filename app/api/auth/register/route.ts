import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { registerSchema } from '@/lib/validators';
import { createSessionForUser, hashPassword, SESSION_COOKIE_NAME } from '@/lib/auth';
import { ConflictError, handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { enforceRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, 'auth:register', 10, 60_000);
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          phone: data.phone ?? null,
          passwordHash,
          userType: 'CUSTOMER',
        },
      });

      await tx.customerProfile.create({
        data: {
          userId: createdUser.id,
          preferredCurrency: data.preferredCurrency ?? 'USD',
        },
      });

      await tx.rewardPoint.create({
        data: {
          userId: createdUser.id,
          points: 100,
          type: 'EARNED',
          note: 'Welcome registration bonus',
        },
      });

      return createdUser;
    });

    const { jwtToken, expiresAt } = await createSessionForUser({
      userId: user.id,
      userType: 'CUSTOMER',
      userAgent: req.headers.get('user-agent'),
      ipAddress: req.headers.get('x-forwarded-for'),
    });

    await recordAuditLog({
      userId: user.id,
      action: 'CUSTOMER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
    });

    const res = NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            userType: user.userType,
          },
          token: jwtToken,
        },
      },
      { status: 201 }
    );

    res.cookies.set(SESSION_COOKIE_NAME, jwtToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      expires: expiresAt,
      path: '/',
    });

    return res;
  } catch (error) {
    return handleApiError(error, 'AuthRegister');
  }
}
