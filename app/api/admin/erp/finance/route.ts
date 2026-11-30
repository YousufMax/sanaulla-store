import { NextRequest, NextResponse } from 'next/server';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { computeFinancialReport } from '@/lib/erp/finance';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.FINANCE_READ, req);
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get('period') || 'daily') as 'daily' | 'weekly' | 'monthly' | 'custom';
    const from = searchParams.get('from') || undefined;
    const to = searchParams.get('to') || undefined;
    const format = searchParams.get('format');

    const report = await computeFinancialReport({ period, from, to });

    if (format === 'csv') {
      const header = 'Period,BookedSalesUSD,DeliveredRevenueUSD,ExpensesUSD,NetProfitUSD\n';
      const rows = report.periodBreakdown
        .map(
          (r) =>
            `"${r.bucket}",${r.bookedSalesUSD},${r.deliveredRevenueUSD},${r.expensesUSD},${r.netProfitUSD}`
        )
        .join('\n');
      return new NextResponse(header + rows, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="sanaulla-pnl-${period}.csv"`,
        },
      });
    }

    return NextResponse.json({ success: true, data: report });
  } catch (error) {
    return handleApiError(error, 'ErpFinanceGet');
  }
}
