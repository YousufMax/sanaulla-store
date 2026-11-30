import { NextRequest, NextResponse } from 'next/server';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { generateProductCsvTemplate } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
    const csv = generateProductCsvTemplate();
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="sanaulla-bulk-import-template.csv"',
      },
    });
  } catch (error) {
    return handleApiError(error, 'ImportTemplateGet');
  }
}
