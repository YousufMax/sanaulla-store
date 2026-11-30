import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { handleApiError } from '@/lib/errors';

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(25),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().min(2).max(30),
  country: z.string().trim().min(2).max(100),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const addresses = await prisma.address.findMany({
      where: { userId: ctx.userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({ success: true, data: addresses });
  } catch (error) {
    return handleApiError(error, 'AddressList');
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth(req);
    const body = await req.json();
    const data = addressSchema.parse(body);

    const address = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId: ctx.userId },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          userId: ctx.userId,
          label: data.label,
          fullName: data.fullName,
          phone: data.phone,
          line1: data.line1,
          line2: data.line2 ?? null,
          city: data.city,
          state: data.state ?? null,
          postalCode: data.postalCode,
          country: data.country,
          isDefault: data.isDefault ?? false,
        },
      });
    });

    return NextResponse.json({ success: true, data: address }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'AddressCreate');
  }
}
