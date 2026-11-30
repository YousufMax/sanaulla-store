import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../lib/db';
import { POST as loginPost } from '../app/api/auth/login/route';
import { GET as financeGet } from '../app/api/admin/erp/finance/route';
import { GET as lookupGet } from '../app/api/admin/erp/lookup/route';
import { GET as loyaltyGet, POST as loyaltyPost } from '../app/api/admin/erp/loyalty/route';
import { GET as analyticsGet } from '../app/api/admin/erp/analytics/route';
import { GET as integrationsGet, POST as integrationsPost } from '../app/api/admin/erp/integrations/route';
import { generateBarcodeSvg, generateQrCodeSvg } from '../lib/erp/barcode';

function makeReq(url: string, opts: { method?: string; body?: unknown; token?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (opts.token) headers.set('authorization', `Bearer ${opts.token}`);
  return new NextRequest(url, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
}

async function runPhase06Tests() {
  console.log('=== Starting Phase 06 ERP, Finance & Analytics Tests ===\n');

  const saLogin = await loginPost(
    makeReq('http://localhost:3000/api/auth/login', {
      method: 'POST',
      body: { email: 'superadmin@sanaulla.local', password: 'DevAdmin#2026' },
    })
  );
  const superAdminToken = (await saLogin.json()).data.token;

  // 1. Strict Financial Accounting & CSV Export
  {
    const finRes = await financeGet(
      makeReq('http://localhost:3000/api/admin/erp/finance?period=daily', { token: superAdminToken })
    );
    const finJson = await finRes.json();
    assert.equal(finRes.status, 200);
    assert.ok(typeof finJson.data.bookedSalesUSD === 'number');
    assert.ok(typeof finJson.data.deliveredRevenueUSD === 'number');
    assert.ok(typeof finJson.data.cashCollectionUSD === 'number');
    assert.ok(finJson.data.cashCollectionUSD <= finJson.data.bookedSalesUSD + 0.01);

    const csvRes = await financeGet(
      makeReq('http://localhost:3000/api/admin/erp/finance?period=daily&format=csv', { token: superAdminToken })
    );
    assert.equal(csvRes.status, 200);
    assert.ok((await csvRes.text()).startsWith('Period,BookedSalesUSD'));
    console.log('PASS [1/6]: Strict financial accounting & P&L CSV export verified');
  }

  // 2. Barcode & QR SVG Generation + Lookup API
  {
    const barcode = generateBarcodeSvg('SAN-2026-001');
    const qr = generateQrCodeSvg('SAN-2026-001');
    assert.ok(barcode.includes('<svg') && barcode.includes('SAN-2026-001'));
    assert.ok(qr.includes('<svg') && qr.includes('<rect'));

    const variant = await prisma.productVariant.findFirstOrThrow();
    const lookupRes = await lookupGet(
      makeReq(`http://localhost:3000/api/admin/erp/lookup?q=${encodeURIComponent(variant.sku)}`, {
        token: superAdminToken,
      })
    );
    const lookupJson = await lookupRes.json();
    assert.equal(lookupRes.status, 200);
    assert.ok(lookupJson.data.variants.length >= 1);
    console.log('PASS [2/6]: Barcode/QR SVG generation & SKU/Order lookup verified');
  }

  // 3. Loyalty & Brand Coins (Earn, Redeem & Insufficient Balance Guard)
  {
    const customer = await prisma.user.findUniqueOrThrow({
      where: { email: 'customer@sanaulla.local' },
    });

    const earnRes = await loyaltyPost(
      makeReq('http://localhost:3000/api/admin/erp/loyalty', {
        method: 'POST',
        token: superAdminToken,
        body: { userId: customer.id, type: 'EARNED', points: 50, note: 'Phase 06 test earn' },
      })
    );
    assert.equal(earnRes.status, 201);
    const earnId = (await earnRes.json()).data.id;

    // Attempting to redeem 99999 points must fail with 400
    const overRedeem = await loyaltyPost(
      makeReq('http://localhost:3000/api/admin/erp/loyalty', {
        method: 'POST',
        token: superAdminToken,
        body: { userId: customer.id, type: 'REDEEMED', points: 99999, note: 'Over-redeem test' },
      })
    );
    assert.equal(overRedeem.status, 400);

    const getRes = await loyaltyGet(
      makeReq('http://localhost:3000/api/admin/erp/loyalty', { token: superAdminToken })
    );
    assert.equal(getRes.status, 200);

    await prisma.rewardPoint.delete({ where: { id: earnId } });
    console.log('PASS [3/6]: Reward Points & Brand Coins balance guard verified');
  }

  // 4. 11-Dimension Business Analytics & Inventory Valuation
  {
    const anRes = await analyticsGet(
      makeReq('http://localhost:3000/api/admin/erp/analytics', { token: superAdminToken })
    );
    const anJson = await anRes.json();
    assert.equal(anRes.status, 200);
    assert.ok(anJson.data.inventoryValuation.totalUnits > 0);
    assert.ok(anJson.data.inventoryValuation.retailValuationUSD > 0);
    console.log('PASS [4/6]: Business Analytics & Inventory Valuation verified');
  }

  // 5. Integration Status Center (No Secrets Exposed + Honest Status)
  {
    const intRes = await integrationsGet(
      makeReq('http://localhost:3000/api/admin/erp/integrations', { token: superAdminToken })
    );
    const intJson = await intRes.json();
    assert.equal(intRes.status, 200);
    const rawStr = JSON.stringify(intJson.data);
    assert.ok(!rawStr.includes('Yousuf'), 'Must never expose DB password');

    const pg = intJson.data.find((i: { id: string }) => i.id === 'postgresql');
    const tg = intJson.data.find((i: { id: string }) => i.id === 'telegram');
    assert.equal(pg.status, 'CONNECTED');
    assert.equal(tg.status, 'CONFIGURATION_REQUIRED');
    console.log('PASS [5/6]: Integration Status Center & secret redaction verified');
  }

  // 6. Google Sheets Export Prep & Telegram Graceful Fallback
  {
    const syncRes = await integrationsPost(
      makeReq('http://localhost:3000/api/admin/erp/integrations', {
        method: 'POST',
        token: superAdminToken,
        body: { action: 'sync-sheets', entity: 'products' },
      })
    );
    const syncJson = await syncRes.json();
    assert.equal(syncRes.status, 200);
    assert.equal(syncJson.data.status, 'CONFIGURATION_REQUIRED');
    assert.ok(syncJson.data.rowCount >= 26);
    console.log('PASS [6/6]: Google Sheets export prep & graceful unconfigured handling verified');
  }

  console.log('\n=== All 6/6 Phase 06 ERP & Analytics Tests PASSED ===');
}

runPhase06Tests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
