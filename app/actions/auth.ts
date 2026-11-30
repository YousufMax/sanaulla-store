'use server';

import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { getAuthenticatedContext, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function getServerSessionAction() {
  return getAuthenticatedContext();
}

export async function logoutServerAction() {
  const ctx = await getAuthenticatedContext();
  if (ctx) {
    await prisma.session.update({
      where: { id: ctx.sessionId },
      data: { revokedAt: new Date() },
    });
  }
  cookies().delete(SESSION_COOKIE_NAME);
  return { success: true };
}
