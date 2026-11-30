import { prisma } from '../db';
import { logEvent } from '../logger';

export type SheetSyncEntity = 'orders' | 'customers' | 'products' | 'inventory' | 'sales_report';

export async function getGoogleSheetsStatus() {
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  const lastSyncRow = await prisma.websiteSetting.findUnique({
    where: { key: 'sheets_last_sync_at' },
  });

  if (!webhookUrl) {
    return {
      id: 'google-sheets',
      name: 'Google Sheets ERP Sync',
      status: 'CONFIGURATION_REQUIRED' as const,
      lastSuccessfulSync: lastSyncRow?.value ?? null,
      details: 'Missing GOOGLE_SHEETS_WEBHOOK_URL in environment.',
    };
  }

  return {
    id: 'google-sheets',
    name: 'Google Sheets ERP Sync',
    status: 'CONNECTED' as const,
    lastSuccessfulSync: lastSyncRow?.value ?? null,
    details: 'PostgreSQL primary source of truth; ready for incremental sync.',
  };
}

async function fetchPayloadForEntity(entity: SheetSyncEntity) {
  if (entity === 'orders') {
    return prisma.order.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 200,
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
    });
  }
  if (entity === 'customers') {
    return prisma.user.findMany({
      where: { userType: 'CUSTOMER', deletedAt: null },
      select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true },
    });
  }
  if (entity === 'products') {
    return prisma.product.findMany({
      where: { deletedAt: null },
      select: { id: true, skuPrefix: true, title: true, priceUSD: true, isActive: true },
    });
  }
  if (entity === 'inventory') {
    return prisma.inventory.findMany({
      include: { variant: { select: { sku: true, size: true } } },
    });
  }
  return prisma.order.findMany({
    where: { deletedAt: null, status: { notIn: ['CANCELLED', 'REFUNDED'] } },
    select: { orderNumber: true, totalUSD: true, status: true, createdAt: true },
  });
}

export async function syncEntityToGoogleSheets(entity: SheetSyncEntity) {
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  const rows = await fetchPayloadForEntity(entity);
  const syncId = `${entity}-${new Date().toISOString().slice(0, 16)}`;

  if (!webhookUrl) {
    return {
      synced: false,
      status: 'CONFIGURATION_REQUIRED',
      rowCount: rows.length,
      syncId,
      message: 'PostgreSQL export prepared, but GOOGLE_SHEETS_WEBHOOK_URL is not configured.',
    };
  }

  // Retry up to 3 times with exponential backoff
  let lastErr = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncId, entity, source: 'postgresql', rows }),
      });
      if (res.ok) {
        const nowIso = new Date().toISOString();
        await prisma.websiteSetting.upsert({
          where: { key: 'sheets_last_sync_at' },
          update: { value: nowIso },
          create: { key: 'sheets_last_sync_at', value: nowIso, group: 'integrations', isPublic: false },
        });
        return { synced: true, status: 'CONNECTED', rowCount: rows.length, syncId, syncedAt: nowIso };
      }
      lastErr = `HTTP ${res.status}`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, attempt * 400));
  }

  logEvent('ERROR', 'GoogleSheetsSync', 'Sync failed after 3 retries', { entity, lastErr });
  return { synced: false, status: 'ERROR', rowCount: rows.length, syncId, message: lastErr };
}
