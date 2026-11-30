import { prisma } from '../db';

export interface FinancialSummary {
  period: string;
  from: string | null;
  to: string | null;
  bookedSalesUSD: number;
  deliveredRevenueUSD: number;
  cashCollectionUSD: number;
  outstandingBalanceUSD: number;
  cogsUSD: number;
  operatingExpensesUSD: number;
  deliveryExpensesUSD: number;
  gatewayChargesUSD: number;
  refundsUSD: number;
  grossProfitUSD: number;
  netProfitUSD: number;
  ordersCount: {
    total: number;
    booked: number;
    delivered: number;
    cancelled: number;
    refunded: number;
  };
  incomeRecords: Array<{
    orderNumber: string;
    date: string;
    status: string;
    paymentStatus: string;
    amountUSD: number;
  }>;
  expenseRecords: Array<{
    id: string;
    title: string;
    category: string;
    amountUSD: number;
    date: string;
  }>;
  periodBreakdown: Array<{
    bucket: string;
    bookedSalesUSD: number;
    deliveredRevenueUSD: number;
    expensesUSD: number;
    netProfitUSD: number;
  }>;
}

const DEFAULT_COGS_RATIO = 0.58;
const GATEWAY_FEE_RATIO = 0.025;

export async function computeFinancialReport(params: {
  period?: 'daily' | 'weekly' | 'monthly' | 'custom';
  from?: string;
  to?: string;
}): Promise<FinancialSummary> {
  const period = params.period ?? 'daily';
  const dateWhere =
    params.from || params.to
      ? {
          gte: params.from ? new Date(params.from) : undefined,
          lte: params.to ? new Date(params.to) : undefined,
        }
      : undefined;

  const [orders, payments, refunds, expenses] = await Promise.all([
    prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(dateWhere ? { createdAt: dateWhere } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        subtotalUSD: true,
        totalUSD: true,
        shippingUSD: true,
        createdAt: true,
      },
    }),
    prisma.payment.findMany({
      where: {
        status: 'CAPTURED',
        ...(dateWhere ? { createdAt: dateWhere } : {}),
      },
      select: { amountUSD: true, method: true, orderId: true },
    }),
    prisma.refund.findMany({
      where: {
        status: 'PROCESSED',
        ...(dateWhere ? { createdAt: dateWhere } : {}),
      },
      select: { amountUSD: true },
    }),
    prisma.expense.findMany({
      where: {
        deletedAt: null,
        ...(dateWhere ? { incurredAt: dateWhere } : {}),
      },
      orderBy: { incurredAt: 'desc' },
    }),
  ]);

  // Strict deduplication by Order ID
  const seenOrderIds = new Set<string>();
  const uniqueOrders = orders.filter((o) => {
    if (seenOrderIds.has(o.id)) return false;
    seenOrderIds.add(o.id);
    return true;
  });

  // Never count cancelled or refunded orders as revenue
  const bookedOrders = uniqueOrders.filter(
    (o) => !['CANCELLED', 'REFUNDED'].includes(o.status)
  );
  const deliveredOrders = uniqueOrders.filter((o) => o.status === 'DELIVERED');
  const cancelledOrders = uniqueOrders.filter((o) => o.status === 'CANCELLED');
  const refundedOrders = uniqueOrders.filter((o) => o.status === 'REFUNDED');

  const bookedSalesUSD = Number(
    bookedOrders.reduce((s, o) => s + Number(o.totalUSD), 0).toFixed(2)
  );
  const deliveredRevenueUSD = Number(
    deliveredOrders.reduce((s, o) => s + Number(o.totalUSD), 0).toFixed(2)
  );

  // Pending orders are NEVER treated as collected revenue
  const grossCapturedUSD = payments.reduce((s, p) => s + Number(p.amountUSD), 0);
  const refundsUSD = Number(
    refunds.reduce((s, r) => s + Number(r.amountUSD), 0).toFixed(2)
  );
  const cashCollectionUSD = Number(Math.max(0, grossCapturedUSD - refundsUSD).toFixed(2));
  const outstandingBalanceUSD = Number(
    Math.max(0, bookedSalesUSD - cashCollectionUSD).toFixed(2)
  );

  const cogsUSD = Number(
    (deliveredOrders.reduce((s, o) => s + Number(o.subtotalUSD), 0) * DEFAULT_COGS_RATIO).toFixed(2)
  );

  const operatingExpensesUSD = Number(
    expenses.reduce((s, e) => s + Number(e.amountUSD), 0).toFixed(2)
  );
  const deliveryExpensesUSD = Number(
    expenses
      .filter((e) => e.category.toLowerCase().includes('ship') || e.category.toLowerCase().includes('deliv'))
      .reduce((s, e) => s + Number(e.amountUSD), 0)
      .toFixed(2)
  );

  const gatewayChargesUSD = Number(
    payments
      .filter((p) => p.method === 'CARD' || p.method === 'WALLET' || p.method === 'PAYPAL')
      .reduce((s, p) => s + Number(p.amountUSD) * GATEWAY_FEE_RATIO, 0)
      .toFixed(2)
  );

  const grossProfitUSD = Number((deliveredRevenueUSD - cogsUSD).toFixed(2));
  const netProfitUSD = Number(
    (grossProfitUSD - operatingExpensesUSD - gatewayChargesUSD - refundsUSD).toFixed(2)
  );

  const getBucketKey = (d: Date) => {
    if (period === 'monthly') return d.toISOString().slice(0, 7);
    if (period === 'weekly') {
      const start = new Date(d);
      start.setDate(d.getDate() - d.getDay());
      return start.toISOString().slice(0, 10);
    }
    return d.toISOString().slice(0, 10);
  };

  const buckets = new Map<
    string,
    { bucket: string; bookedSalesUSD: number; deliveredRevenueUSD: number; expensesUSD: number; netProfitUSD: number }
  >();

  for (const o of bookedOrders) {
    const key = getBucketKey(o.createdAt);
    const curr = buckets.get(key) ?? {
      bucket: key,
      bookedSalesUSD: 0,
      deliveredRevenueUSD: 0,
      expensesUSD: 0,
      netProfitUSD: 0,
    };
    curr.bookedSalesUSD += Number(o.totalUSD);
    if (o.status === 'DELIVERED') {
      curr.deliveredRevenueUSD += Number(o.totalUSD);
    }
    buckets.set(key, curr);
  }

  for (const ex of expenses) {
    const key = getBucketKey(ex.incurredAt);
    const curr = buckets.get(key) ?? {
      bucket: key,
      bookedSalesUSD: 0,
      deliveredRevenueUSD: 0,
      expensesUSD: 0,
      netProfitUSD: 0,
    };
    curr.expensesUSD += Number(ex.amountUSD);
    buckets.set(key, curr);
  }

  const periodBreakdown = Array.from(buckets.values())
    .map((b) => ({
      ...b,
      bookedSalesUSD: Number(b.bookedSalesUSD.toFixed(2)),
      deliveredRevenueUSD: Number(b.deliveredRevenueUSD.toFixed(2)),
      expensesUSD: Number(b.expensesUSD.toFixed(2)),
      netProfitUSD: Number(
        (b.deliveredRevenueUSD * (1 - DEFAULT_COGS_RATIO) - b.expensesUSD).toFixed(2)
      ),
    }))
    .sort((a, b) => a.bucket.localeCompare(b.bucket));

  return {
    period,
    from: params.from ?? null,
    to: params.to ?? null,
    bookedSalesUSD,
    deliveredRevenueUSD,
    cashCollectionUSD,
    outstandingBalanceUSD,
    cogsUSD,
    operatingExpensesUSD,
    deliveryExpensesUSD,
    gatewayChargesUSD,
    refundsUSD,
    grossProfitUSD,
    netProfitUSD,
    ordersCount: {
      total: uniqueOrders.length,
      booked: bookedOrders.length,
      delivered: deliveredOrders.length,
      cancelled: cancelledOrders.length,
      refunded: refundedOrders.length,
    },
    incomeRecords: bookedOrders.slice(0, 30).map((o) => ({
      orderNumber: o.orderNumber,
      date: o.createdAt.toISOString(),
      status: o.status,
      paymentStatus: o.paymentStatus,
      amountUSD: Number(o.totalUSD),
    })),
    expenseRecords: expenses.slice(0, 30).map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      amountUSD: Number(e.amountUSD),
      date: e.incurredAt.toISOString(),
    })),
    periodBreakdown,
  };
}
