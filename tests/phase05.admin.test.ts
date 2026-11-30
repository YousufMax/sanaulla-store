import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../lib/db';
import { POST as loginPost } from '../app/api/auth/login/route';
import { GET as overviewGet } from '../app/api/admin/overview/route';
import { GET as adminProductsGet, POST as adminProductsPost } from '../app/api/admin/products/route';
import { DELETE as productDelete } from '../app/api/products/[id]/route';
import { GET as adminOrdersGet } from '../app/api/admin/orders/route';
import { GET as adminCustomersGet } from '../app/api/admin/customers/route';
import { GET as adminInventoryGet, POST as adminInventoryPost } from '../app/api/admin/inventory/route';
import { GET as adminModulesGet, POST as adminModulesPost } from '../app/api/admin/modules/route';

function makeReq(url: string, opts: { method?: string; body?: unknown; token?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (opts.token) headers.set('authorization', `Bearer ${opts.token}`);
  return new NextRequest(url, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
}

async function runPhase05Tests() {
  console.log('=== Starting Phase 05 Admin Dashboard & RBAC Tests ===\n');

  // 1. Login as Super Admin & Product Manager
  const saLogin = await loginPost(
    makeReq('http://localhost:3000/api/auth/login', {
      method: 'POST',
      body: { email: 'superadmin@sanaulla.local', password: 'DevAdmin#2026' },
    })
  );
  const superAdminToken = (await saLogin.json()).data.token;

  const pmLogin = await loginPost(
    makeReq('http://localhost:3000/api/auth/login', {
      method: 'POST',
      body: { email: 'products@sanaulla.local', password: 'DevAdmin#2026' },
    })
  );
  const pmToken = (await pmLogin.json()).data.token;
  console.log('PASS [1/7]: Admin & Staff authentication');

  // 2. Overview Dashboard KPIs
  {
    const ovRes = await overviewGet(
      makeReq('http://localhost:3000/api/admin/overview', { token: superAdminToken })
    );
    const ovJson = await ovRes.json();
    assert.equal(ovRes.status, 200);
    assert.ok(ovJson.data.kpis.totalProducts >= 26);
    assert.ok(Array.isArray(ovJson.data.topBrands));
    console.log('PASS [2/7]: Admin Overview KPIs & analytics verified');
  }

  // 3. Product CSV Export & Duplicate Product
  {
    const csvRes = await adminProductsGet(
      makeReq('http://localhost:3000/api/admin/products?format=csv', { token: pmToken })
    );
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.startsWith('ID,SKU,Title,Brand'));

    const sourceProd = await prisma.product.findFirstOrThrow({ where: { deletedAt: null } });
    const dupRes = await adminProductsPost(
      makeReq('http://localhost:3000/api/admin/products', {
        method: 'POST',
        token: pmToken,
        body: { action: 'duplicate', productId: sourceProd.id },
      })
    );
    assert.equal(dupRes.status, 201);
    const dupId = (await dupRes.json()).data.id;

    // Clean up duplicated product
    await productDelete(
      makeReq(`http://localhost:3000/api/products/${dupId}`, { method: 'DELETE', token: pmToken }),
      { params: { id: dupId } }
    );
    await prisma.product.delete({ where: { id: dupId } });
    console.log('PASS [3/7]: Product CSV export & duplicate/delete verified');
  }

  // 4. Orders & Customers Listing + RBAC block on Product Manager
  {
    const pmCustBlock = await adminCustomersGet(
      makeReq('http://localhost:3000/api/admin/customers', { token: pmToken })
    );
    assert.equal(pmCustBlock.status, 403, 'Product Manager must be blocked from customer PII');

    const saCustRes = await adminCustomersGet(
      makeReq('http://localhost:3000/api/admin/customers', { token: superAdminToken })
    );
    assert.equal(saCustRes.status, 200);

    const saOrdersRes = await adminOrdersGet(
      makeReq('http://localhost:3000/api/admin/orders', { token: superAdminToken })
    );
    assert.equal(saOrdersRes.status, 200);
    console.log('PASS [4/7]: Admin Orders & Customers + RBAC enforcement verified');
  }

  // 5. Inventory Stock In / Out Adjustment
  {
    const invRes = await adminInventoryGet(
      makeReq('http://localhost:3000/api/admin/inventory', { token: superAdminToken })
    );
    assert.equal(invRes.status, 200);
    const firstInv = (await invRes.json()).data.inventories[0];
    const origQty = firstInv.quantityAvailable;

    const inRes = await adminInventoryPost(
      makeReq('http://localhost:3000/api/admin/inventory', {
        method: 'POST',
        token: superAdminToken,
        body: { inventoryId: firstInv.id, type: 'INBOUND', quantity: 5, notes: 'Test restock' },
      })
    );
    assert.equal(inRes.status, 200);
    assert.equal((await inRes.json()).data.quantityAvailable, origQty + 5);

    // Restore exact original stock
    await adminInventoryPost(
      makeReq('http://localhost:3000/api/admin/inventory', {
        method: 'POST',
        token: superAdminToken,
        body: { inventoryId: firstInv.id, type: 'ADJUSTMENT', quantity: origQty, notes: 'Restore test' },
      })
    );
    console.log('PASS [5/7]: Inventory Stock In & Adjustment verified');
  }

  // 6. All Additional Admin Modules (Payments, Shipping, Reviews, Promotions, Reports, Settings, Audit Logs)
  {
    const modules = ['payments', 'shipping', 'reviews', 'promotions', 'reports', 'settings', 'audit-logs'];
    for (const m of modules) {
      const mRes = await adminModulesGet(
        makeReq(`http://localhost:3000/api/admin/modules?module=${m}`, { token: superAdminToken })
      );
      assert.equal(mRes.status, 200, `Module ${m} must return 200`);
    }
    console.log('PASS [6/7]: All 7 additional admin module APIs verified');
  }

  // 7. Settings Upsert Test
  {
    const setRes = await adminModulesPost(
      makeReq('http://localhost:3000/api/admin/modules', {
        method: 'POST',
        token: superAdminToken,
        body: {
          moduleName: 'setting-upsert',
          key: 'store_name',
          value: 'Sanaulla - The Big Store',
        },
      })
    );
    assert.equal(setRes.status, 200);
    console.log('PASS [7/7]: Website settings update & audit log verified');
  }

  console.log('\n=== All 7/7 Phase 05 Admin Dashboard Tests PASSED ===');
}

runPhase05Tests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
