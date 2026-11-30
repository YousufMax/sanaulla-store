import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../lib/db';
import { middleware } from '../middleware';
import { POST as registerPost } from '../app/api/auth/register/route';
import { POST as loginPost } from '../app/api/auth/login/route';
import { POST as productsPost } from '../app/api/products/route';
import { DELETE as productDelete } from '../app/api/products/[id]/route';
import { POST as inventoryPost } from '../app/api/admin/inventory/route';
import { POST as quotePost } from '../app/api/cart/quote/route';
import { POST as ordersPost } from '../app/api/orders/route';
import { PATCH as orderStatusPatch } from '../app/api/orders/[id]/route';
import { POST as courierAssignPost } from '../app/api/admin/orders/route';
import { GET as trackGet } from '../app/api/orders/track/route';
import { GET as invoiceGet } from '../app/api/orders/[id]/invoice/route';
import { GET as courierSlipGet } from '../app/api/admin/orders/[id]/courier-slip/route';
import { POST as paymentInitiatePost } from '../app/api/payments/initiate/route';
import { GET as financeGet } from '../app/api/admin/erp/finance/route';
import { getCatalogProducts, getProductDetailBySlug } from '../lib/catalog';
import { escapeHtml } from '../lib/sanitize';

function makeReq(url: string, opts: { method?: string; body?: unknown; token?: string; ip?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (opts.token) headers.set('authorization', `Bearer ${opts.token}`);
  if (opts.ip) headers.set('x-forwarded-for', opts.ip);
  return new NextRequest(url, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
}

async function runPhase07Tests() {
  console.log('=== Starting Phase 07 Final Security, SEO & Full-Journey E2E Tests ===\n');

  // 1. Security: Edge Middleware Protection for /admin & /account
  {
    const adminRes = middleware(new NextRequest('http://localhost:3000/admin/orders'));
    assert.equal(adminRes.status, 307);
    assert.ok(adminRes.headers.get('location')?.includes('/admin/login'));

    const accRes = middleware(new NextRequest('http://localhost:3000/account'));
    assert.equal(accRes.status, 307);
    assert.ok(accRes.headers.get('location')?.includes('/login'));

    const adminLoginRes = middleware(new NextRequest('http://localhost:3000/admin/login'));
    assert.equal(adminLoginRes.status, 200);
    console.log('PASS [1/5]: Edge middleware protection for /admin and /account verified');
  }

  // 2. Security: Rate Limiter & XSS Escaping
  {
    assert.equal(escapeHtml('<script>alert("xss")</script>'), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

    // Test rate limiter triggers 429 on 16th rapid login attempt from dedicated test IP
    const testIp = `10.99.99.${Math.floor(Math.random() * 200) + 1}`;
    let hit429 = false;
    for (let i = 0; i < 17; i++) {
      const r = await loginPost(
        makeReq('http://localhost:3000/api/auth/login', {
          method: 'POST',
          ip: testIp,
          body: { email: 'nonexistent@sanaulla.local', password: 'wrong' },
        })
      );
      if (r.status === 429) {
        hit429 = true;
        break;
      }
    }
    assert.ok(hit429, 'Rate limiter must enforce 429 on brute-force login attempts');
    console.log('PASS [2/5]: HTML XSS sanitization & Auth rate limiting (429) verified');
  }

  // 3. Complete Admin + Customer Journey E2E
  const adminLogin = await loginPost(
    makeReq('http://localhost:3000/api/auth/login', {
      method: 'POST',
      ip: '10.1.1.1',
      body: { email: 'superadmin@sanaulla.local', password: 'DevAdmin#2026' },
    })
  );
  const adminToken = (await adminLogin.json()).data.token;

  const custEmail = `e2e_${Date.now()}@sanaulla.local`;
  const regRes = await registerPost(
    makeReq('http://localhost:3000/api/auth/register', {
      method: 'POST',
      ip: '10.1.1.2',
      body: { name: 'Hina <script>Buyer</script>', email: custEmail, password: 'Password123' },
    })
  );
  assert.equal(regRes.status, 201);
  const custToken = (await regRes.json()).data.token;

  // Admin creates product -> updates stock
  const brand = await prisma.brand.findFirstOrThrow();
  const category = await prisma.category.findFirstOrThrow();
  const prodSlug = `e2e-suit-${Date.now()}`;
  const prodRes = await productsPost(
    makeReq('http://localhost:3000/api/products', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'E2E Verification Suit',
        slug: prodSlug,
        skuPrefix: `E2E-${Date.now()}`,
        brandId: brand.id,
        categoryId: category.id,
        priceUSD: 100,
        images: [{ url: 'https://example.com/e2e.jpg', isPrimary: true }],
        variants: [{ sku: `E2E-M-${Date.now()}`, size: 'M', initialStock: 5 }],
      },
    })
  );
  assert.equal(prodRes.status, 201);
  const createdProd = (await prodRes.json()).data;
  const variant = createdProd.variants[0];

  // Admin adds +5 stock
  const stockRes = await inventoryPost(
    makeReq('http://localhost:3000/api/admin/inventory', {
      method: 'POST',
      token: adminToken,
      body: { inventoryId: variant.inventory.id, type: 'INBOUND', quantity: 5, notes: 'E2E stock in' },
    })
  );
  assert.equal(stockRes.status, 200);
  assert.equal((await stockRes.json()).data.quantityAvailable, 10);

  // Customer browses -> views product -> gets server quote with BLESSED30 -> places order -> initiates COD
  const catalogRes = await getCatalogProducts({ search: 'E2E Verification Suit' });
  assert.ok(catalogRes.items.some((p) => p.id === createdProd.id));

  const detail = await getProductDetailBySlug(prodSlug);
  assert.ok(detail !== null);

  const quoteRes = await quotePost(
    makeReq('http://localhost:3000/api/cart/quote', {
      method: 'POST',
      body: {
        items: [{ variantId: variant.id, quantity: 2 }],
        couponCode: 'BLESSED30',
      },
    })
  );
  const quoteJson = await quoteRes.json();
  assert.equal(quoteJson.data.subtotalUSD, 200);
  assert.equal(quoteJson.data.discountUSD, 60);
  assert.equal(quoteJson.data.shippingUSD, 0);
  assert.equal(quoteJson.data.totalUSD, 140);

  const orderRes = await ordersPost(
    makeReq('http://localhost:3000/api/orders', {
      method: 'POST',
      token: custToken,
      ip: '10.1.1.3',
      body: {
        customerName: 'Hina <script>Buyer</script>',
        customerEmail: custEmail,
        customerPhone: '+8801711111111',
        paymentMethod: 'COD',
        couponCode: 'BLESSED30',
        shippingAddress: {
          line1: 'House 9, Gulshan 2',
          city: 'Dhaka',
          postalCode: '1212',
          country: 'Bangladesh',
        },
        items: [{ variantId: variant.id, quantity: 2 }],
      },
    })
  );
  assert.equal(orderRes.status, 201);
  const order = (await orderRes.json()).data;

  const payRes = await paymentInitiatePost(
    makeReq('http://localhost:3000/api/payments/initiate', {
      method: 'POST',
      body: { orderId: order.id },
    })
  );
  assert.equal(payRes.status, 200);
  console.log('PASS [3/5]: Complete Customer Journey (Register -> Browse -> Quote -> Checkout -> COD) verified');

  // 4. Admin Fulfillment Journey: Confirm -> Assign Courier (Ship) -> Deliver -> Invoice (XSS check) -> Finance Report
  {
    const confRes = await orderStatusPatch(
      makeReq(`http://localhost:3000/api/orders/${order.id}`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'CONFIRMED' },
      }),
      { params: { id: order.id } }
    );
    assert.equal(confRes.status, 200);

    const shipRes = await courierAssignPost(
      makeReq('http://localhost:3000/api/admin/orders', {
        method: 'POST',
        token: adminToken,
        body: { orderId: order.id, carrier: 'DHL Express', trackingNumber: `DHL-${Date.now()}` },
      })
    );
    assert.equal(shipRes.status, 200);

    const delivRes = await orderStatusPatch(
      makeReq(`http://localhost:3000/api/orders/${order.id}`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'DELIVERED' },
      }),
      { params: { id: order.id } }
    );
    assert.equal(delivRes.status, 200);

    // Track Order
    const trackRes = await trackGet(
      makeReq(`http://localhost:3000/api/orders/track?orderNumber=${order.orderNumber}&email=${encodeURIComponent(custEmail)}`)
    );
    assert.equal(trackRes.status, 200);

    // Invoice XSS check
    const invRes = await invoiceGet(
      makeReq(`http://localhost:3000/api/orders/${order.id}/invoice`, { token: custToken }),
      { params: { id: order.id } }
    );
    const invHtml = await invRes.text();
    assert.ok(!invHtml.includes('<script>Buyer</script>'), 'XSS payload must be escaped in invoice');
    assert.ok(invHtml.includes('&lt;script&gt;Buyer&lt;/script&gt;'));

    // Courier Slip XSS check
    const slipRes = await courierSlipGet(
      makeReq(`http://localhost:3000/api/admin/orders/${order.id}/courier-slip`, { token: adminToken }),
      { params: { id: order.id } }
    );
    const slipHtml = await slipRes.text();
    assert.ok(!slipHtml.includes('<script>Buyer</script>'), 'XSS payload must be escaped in courier slip');

    // Financial report includes delivered order
    const finRes = await financeGet(
      makeReq('http://localhost:3000/api/admin/erp/finance?period=daily', { token: adminToken })
    );
    const finJson = await finRes.json();
    assert.ok(finJson.data.deliveredRevenueUSD >= 140);
    console.log('PASS [4/5]: Complete Admin Journey (Stock -> Confirm -> Ship -> Deliver -> Invoice -> Finance) verified');
  }

  // 5. Cleanup
  {
    await prisma.order.delete({ where: { id: order.id } });
    await productDelete(
      makeReq(`http://localhost:3000/api/products/${createdProd.id}`, { method: 'DELETE', token: adminToken }),
      { params: { id: createdProd.id } }
    );
    await prisma.product.delete({ where: { id: createdProd.id } });
    await prisma.user.delete({ where: { email: custEmail } });
    console.log('PASS [5/5]: E2E test cleanup complete');
  }

  console.log('\n=== All 5/5 Phase 07 Final Security, SEO & E2E Tests PASSED ===');
}

runPhase07Tests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
