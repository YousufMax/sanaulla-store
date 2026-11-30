import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.ORDERS_READ, req);

    const { searchParams } = new URL(req.url);
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');

    const dateFilter =
      fromParam || toParam
        ? {
            createdAt: {
              ...(fromParam ? { gte: new Date(fromParam) } : {}),
              ...(toParam ? { lte: new Date(toParam) } : {}),
            },
          }
        : {};

    const [
      orders,
      totalCustomers,
      totalProducts,
      inventories,
      expensesAgg,
      recentOrders,
      recentCustomers,
      topBrandsRaw,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { deletedAt: null, ...dateFilter },
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          totalUSD: true,
          subtotalUSD: true,
          createdAt: true,
          items: { select: { productTitle: true, quantity: true, totalPriceUSD: true } },
        },
      }),
      prisma.user.count({ where: { userType: 'CUSTOMER', deletedAt: null } }),
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.inventory.findMany({
        include: {
          variant: {
            include: {
              product: { select: { id: true, title: true, slug: true } },
            },
          },
        },
      }),
      prisma.expense.aggregate({
        where: { deletedAt: null },
        _sum: { amountUSD: true },
      }),
      prisma.order.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          customerEmail: true,
          status: true,
          paymentStatus: true,
          totalUSD: true,
          createdAt: true,
        },
      }),
      prisma.user.findMany({
        where: { userType: 'CUSTOMER', deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
      }),
      prisma.brand.findMany({
        where: { deletedAt: null },
        take: 6,
        include: { _count: { select: { products: true } } },
        orderBy: { products: { _count: 'desc' } },
      }),
    ]);

    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === 'PENDING').length;

    const nonCancelled = orders.filter((o) => !['CANCELLED', 'REFUNDED'].includes(o.status));
    const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');

    const bookedSalesUSD = nonCancelled.reduce((s, o) => s + Number(o.totalUSD), 0);
    const deliveredRevenueUSD = deliveredOrders.reduce((s, o) => s + Number(o.totalUSD), 0);
    const totalSalesUSD = orders.reduce((s, o) => s + Number(o.totalUSD), 0);

    const totalExpensesUSD = Number(expensesAgg._sum.amountUSD ?? 0);
    const grossProfitUSD = Number((bookedSalesUSD * 0.38).toFixed(2));
    const netProfitUSD = Number((grossProfitUSD - totalExpensesUSD).toFixed(2));

    const lowStockAlerts = inventories.filter(
      (i) => i.quantityAvailable > 0 && i.quantityAvailable <= i.reorderPoint
    );
    const outOfStockAlerts = inventories.filter((i) => i.quantityAvailable <= 0);

    // Order status breakdown for chart
    const statusMap = new Map<string, number>();
    for (const o of orders) {
      statusMap.set(o.status, (statusMap.get(o.status) ?? 0) + 1);
    }
    const orderStatusBreakdown = Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    // Daily sales series (last 7 entries)
    const dailyMap = new Map<string, { date: string; sales: number; orders: number }>();
    for (const o of nonCancelled) {
      const day = o.createdAt.toISOString().slice(0, 10);
      const curr = dailyMap.get(day) ?? { date: day, sales: 0, orders: 0 };
      curr.sales += Number(o.totalUSD);
      curr.orders += 1;
      dailyMap.set(day, curr);
    }
    const salesSeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Top products by units sold
    const prodSales = new Map<string, { title: string; units: number; revenue: number }>();
    for (const o of nonCancelled) {
      for (const item of o.items) {
        const curr = prodSales.get(item.productTitle) ?? {
          title: item.productTitle,
          units: 0,
          revenue: 0,
        };
        curr.units += item.quantity;
        curr.revenue += Number(item.totalPriceUSD);
        prodSales.set(item.productTitle, curr);
      }
    }
    const topProducts = Array.from(prodSales.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return NextResponse.json({
      success: true,
      data: {
        kpis: {
          totalSalesUSD,
          bookedSalesUSD,
          deliveredRevenueUSD,
          totalOrders,
          pendingOrders,
          totalCustomers,
          totalProducts,
          lowStockCount: lowStockAlerts.length,
          outOfStockCount: outOfStockAlerts.length,
          grossProfitUSD,
          netProfitUSD,
        },
        orderStatusBreakdown,
        salesSeries,
        topProducts,
        topBrands: topBrandsRaw.map((b) => ({
          id: b.id,
          name: b.name,
          productsCount: b._count.products,
        })),
        recentOrders,
        recentCustomers,
        inventoryAlerts: [...outOfStockAlerts, ...lowStockAlerts].slice(0, 8).map((inv) => ({
          id: inv.id,
          sku: inv.variant.sku,
          size: inv.variant.size,
          productTitle: inv.variant.product.title,
          quantityAvailable: inv.quantityAvailable,
          reorderPoint: inv.reorderPoint,
        })),
      },
    });
  } catch (error) {
    return handleApiError(error, 'AdminOverview');
  }
}
