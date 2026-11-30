import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { hashPassword, requireAuth, verifyPassword } from '@/lib/auth';
import { AppError, handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number'),
});

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: ctx.userId } });
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: ctx.userId },
        data: { passwordHash },
      });
      await tx.session.updateMany({
        where: { userId: ctx.userId, id: { not: ctx.sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await recordAuditLog({
      userId: ctx.userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: ctx.userId,
    });

    return NextResponse.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    return handleApiError(error, 'AccountPasswordChange');
  }
}
