import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { ForbiddenError, handleApiError, NotFoundError } from '@/lib/errors';

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireAuth(req);
    const addr = await prisma.address.findUnique({ where: { id: params.id } });
    if (!addr) throw new NotFoundError('Address not found');
    if (addr.userId !== ctx.userId) throw new ForbiddenError();

    await prisma.address.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true, message: 'Address deleted' });
  } catch (error) {
    return handleApiError(error, 'AddressDelete');
  }
}
