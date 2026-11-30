import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { AppError, handleApiError } from '@/lib/errors';
import { generateBarcodeSvg, generateQrCodeSvg } from '@/lib/erp/barcode';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.ORDERS_READ, req);
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q')?.trim();

    if (!q) {
      throw new AppError('Search query (Order #, Tracking #, or SKU) is required', 400, 'MISSING_QUERY');
    }

    const [orders, variants] = await Promise.all([
      prisma.order.findMany({
        where: {
          deletedAt: null,
          OR: [
            { orderNumber: { contains: q, mode: 'insensitive' } },
            { shipments: { some: { trackingNumber: { contains: q, mode: 'insensitive' } } } },
          ],
        },
        take: 10,
        include: { items: true, shipments: true },
      }),
      prisma.productVariant.findMany({
        where: { sku: { contains: q, mode: 'insensitive' } },
        take: 10,
        include: {
          product: { select: { title: true, slug: true, priceUSD: true } },
          inventory: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        query: q,
        barcodeSvg: generateBarcodeSvg(q),
        qrSvg: generateQrCodeSvg(q),
        orders,
        variants,
      },
    });
  } catch (error) {
    return handleApiError(error, 'ErpLookup');
  }
}
