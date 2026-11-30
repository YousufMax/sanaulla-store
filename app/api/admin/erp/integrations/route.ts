import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { getTelegramIntegrationStatus, sendTelegramAlert } from '@/lib/integrations/telegram';
import { getGoogleSheetsStatus, syncEntityToGoogleSheets, SheetSyncEntity } from '@/lib/integrations/google-sheets';
import { getCourierIntegrationsStatus } from '@/lib/integrations/courier';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);

    // Check PostgreSQL connectivity
    let dbConnected = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
    } catch {
      dbConnected = false;
    }

    const sslConfigured = Boolean(
      process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD
    );

    const [telegram, googleSheets] = await Promise.all([
      Promise.resolve(getTelegramIntegrationStatus()),
      getGoogleSheetsStatus(),
    ]);

    const couriers = getCourierIntegrationsStatus();

    const integrations = [
      {
        id: 'postgresql',
        name: 'PostgreSQL 18 + Prisma ORM',
        status: dbConnected ? 'CONNECTED' : 'ERROR',
        lastSuccessfulSync: new Date().toISOString(),
        details: dbConnected
          ? 'Primary source of truth active and healthy.'
          : 'Database connection failed.',
      },
      {
        id: 'sslcommerz',
        name: 'SSLCOMMERZ Payment Gateway',
        status: sslConfigured ? 'CONNECTED' : 'CONFIGURATION_REQUIRED',
        lastSuccessfulSync: null,
        details: sslConfigured
          ? `Configured (${process.env.SSLCOMMERZ_IS_SANDBOX !== 'false' ? 'Sandbox' : 'Live'} mode).`
          : 'Missing SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD.',
      },
      telegram,
      googleSheets,
      ...couriers,
    ];

    return NextResponse.json({ success: true, data: integrations });
  } catch (error) {
    return handleApiError(error, 'ErpIntegrationsGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
    const body = await req.json();

    if (body.action === 'sync-sheets') {
      const entity = (body.entity || 'orders') as SheetSyncEntity;
      const result = await syncEntityToGoogleSheets(entity);
      return NextResponse.json({ success: true, data: result });
    }

    if (body.action === 'test-telegram') {
      const result = await sendTelegramAlert({
        type: 'BUSINESS_ALERT',
        title: 'Test Business Alert',
        body: 'Sanaulla ERP Telegram integration check triggered by admin.',
      });
      return NextResponse.json({ success: true, data: result });
    }

    return NextResponse.json({ success: false, error: { message: 'Unknown action' } }, { status: 400 });
  } catch (error) {
    return handleApiError(error, 'ErpIntegrationsPost');
  }
}
