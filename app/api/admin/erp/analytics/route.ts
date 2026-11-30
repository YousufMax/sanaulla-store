import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { computeFinancialReport } from '@/lib/erp/finance';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.FINANCE_READ, req);
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from') || undefined;
    const to = searchParams.get('to') || undefined;

    const dateWhere =
      from || to
        ? {
            gte: from ? new Date(from) : undefined,
            lte: to ? new Date(to) : undefined,
          }
        : undefined;

    const [financial, orders, variants, coupons, payments, shipments] = await Promise.all([
      computeFinancialReport({ period: 'daily', from, to }),
      prisma.order.findMany({
        where: { deletedAt: null, ...(dateWhere ? { createdAt: dateWhere } : {}) },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: {
                      brand: { select: { name: true } },
                      category: { select: { name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.productVariant.findMany({
        include: { product: { select: { priceUSD: true } }, inventory: true },
      }),
      prisma.coupon.findMany({
        where: { deletedAt: null },
        select: { code: true, usedCount: true, discountType: true, value: true },
      }),
      prisma.payment.groupBy({
        by: ['method', 'status'],
        _count: { id: true },
        _sum: { amountUSD: true },
      }),
      prisma.shipment.groupBy({
        by: ['carrier', 'status'],
        _count: { id: true },
      }),
    ]);

    const brandSales = new Map<string, { brand: string; units: number; revenueUSD: number }>();
    const categorySales = new Map<string, { category: string; units: number; revenueUSD: number }>();

    for (const o of orders) {
      if (['CANCELLED', 'REFUNDED'].includes(o.status)) continue;
      for (const item of o.items) {
        const bName = item.variant?.product.brand.name ?? 'Other';
        const cName = item.variant?.product.category.name ?? 'Other';
        const rev = Number(item.totalPriceUSD);

        const bCurr = brandSales.get(bName) ?? { brand: bName, units: 0, revenueUSD: 0 };
        bCurr.units += item.quantity;
        bCurr.revenueUSD += rev;
        brandSales.set(bName, bCurr);

        const cCurr = categorySales.get(cName) ?? { category: cName, units: 0, revenueUSD: 0 };
        cCurr.units += item.quantity;
        cCurr.revenueUSD += rev;
        categorySales.set(cName, cCurr);
      }
    }

    // Inventory Valuation
    let totalUnits = 0;
    let retailValuationUSD = 0;
    for (const v of variants) {
      const qty = v.inventory?.quantityAvailable ?? 0;
      const price = Number(v.priceUSD ?? v.product.priceUSD);
      totalUnits += qty;
      retailValuationUSD += qty * price;
    }

    return NextResponse.json({
      success: true,
      data: {
        financial,
        brandAnalytics: Array.from(brandSales.values()).sort((a, b) => b.revenueUSD - a.revenueUSD),
        categoryAnalytics: Array.from(categorySales.values()).sort((a, b) => b.revenueUSD - a.revenueUSD),
        inventoryValuation: {
          totalVariants: variants.length,
          totalUnits,
          retailValuationUSD: Number(retailValuationUSD.toFixed(2)),
          estimatedCostUSD: Number((retailValuationUSD * 0.58).toFixed(2)),
        },
        couponAnalytics: coupons,
        paymentAnalytics: payments.map((p) => ({
          method: p.method,
          status: p.status,
          count: p._count.id,
          amountUSD: Number(p._sum.amountUSD ?? 0),
        })),
        deliveryAnalytics: shipments.map((s) => ({
          carrier: s.carrier,
          status: s.status,
          count: s._count.id,
        })),
      },
    });
  } catch (error) {
    return handleApiError(error, 'ErpAnalyticsGet');
  }
}
