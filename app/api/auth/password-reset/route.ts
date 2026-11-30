import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { passwordResetConfirmSchema, passwordResetRequestSchema } from '@/lib/validators';
import { generateSecureToken, hashPassword, hashToken } from '@/lib/auth';
import { AppError, handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { enforceRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, 'auth:pwd-reset', 5, 60_000);
    const body = await req.json();
    const { email } = passwordResetRequestSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt !== null) {
      // Return generic success to prevent email enumeration
      return NextResponse.json({
        success: true,
        message: 'If an account exists for that email, a reset link has been generated.',
      });
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: 'If an account exists for that email, a reset link has been generated.',
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
    });
  } catch (error) {
    return handleApiError(error, 'PasswordResetRequest');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, newPassword } = passwordResetConfirmSchema.parse(body);

    const tokenHash = hashToken(token);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!record || record.usedAt !== null || record.expiresAt < new Date()) {
      throw new AppError('Password reset token is invalid or expired', 400, 'INVALID_RESET_TOKEN');
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });

      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      // Revoke all active sessions on password reset
      await tx.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await recordAuditLog({
      userId: record.userId,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: record.userId,
    });

    return NextResponse.json({
      success: true,
      message: 'Password has been reset successfully. Please log in again.',
    });
  } catch (error) {
    return handleApiError(error, 'PasswordResetConfirm');
  }
}
