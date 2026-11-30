import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { handleApiError } from '@/lib/errors';

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(25).optional().nullable(),
  preferredCurrency: z.enum(['USD', 'PKR', 'GBP', 'EUR', 'AED', 'CAD', 'SAR']).optional(),
  newsletterOptIn: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const data = profileUpdateSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: ctx.userId },
        data: {
          name: data.name,
          phone: data.phone ?? null,
        },
        select: { id: true, name: true, email: true, phone: true },
      });

      const profile = await tx.customerProfile.upsert({
        where: { userId: ctx.userId },
        update: {
          ...(data.preferredCurrency ? { preferredCurrency: data.preferredCurrency } : {}),
          ...(data.newsletterOptIn !== undefined ? { newsletterOptIn: data.newsletterOptIn } : {}),
        },
        create: {
          userId: ctx.userId,
          preferredCurrency: data.preferredCurrency ?? 'USD',
          newsletterOptIn: data.newsletterOptIn ?? false,
        },
      });

      return { user, profile };
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AccountProfileUpdate');
  }
}
