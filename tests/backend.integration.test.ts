import assert from 'node:assert/strict';
import { prisma } from '../lib/db';
import { NextRequest } from 'next/server';
import { GET as healthGet } from '../app/api/health/route';
import { POST as registerPost } from '../app/api/auth/register/route';
import { POST as loginPost } from '../app/api/auth/login/route';
import { POST as logoutPost } from '../app/api/auth/logout/route';
import { GET as meGet } from '../app/api/auth/me/route';
import { POST as resetReqPost, PATCH as resetConfirmPatch } from '../app/api/auth/password-reset/route';
import { GET as productsGet, POST as productsPost } from '../app/api/products/route';
import { PATCH as productPatch, DELETE as productDelete } from '../app/api/products/[id]/route';
import { GET as cartGet, POST as cartPost } from '../app/api/cart/route';
import { POST as ordersPost } from '../app/api/orders/route';
import { PATCH as orderPatch } from '../app/api/orders/[id]/route';
import { GET as staffGet } from '../app/api/admin/staff/route';

function makeRequest(url: string, options: { method?: string; body?: unknown; token?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (options.token) {
    headers.set('authorization', `Bearer ${options.token}`);
  }
  return new NextRequest(url, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
}

async function runTests() {
  console.log('=== Starting Phase 02 Backend Integration Tests ===\n');
  let passed = 0;

  // 1. Health Check & Database Connection
  {
    const res = await healthGet();
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.database, 'connected');
    console.log('PASS [1/10]: Health check & PostgreSQL connection');
    passed++;
  }

  // 2. Seeded Data & Relationships Check
  {
    const [rolesCount, permsCount, productsCount, couponsCount] = await Promise.all([
      prisma.role.count(),
      prisma.permission.count(),
      prisma.product.count(),
      prisma.coupon.count(),
    ]);
    assert.equal(rolesCount, 9, 'Expected 9 RBAC roles');
    assert.equal(permsCount, 16, 'Expected 16 permissions');
    assert.ok(productsCount >= 26, 'Expected seeded products');
    assert.ok(couponsCount >= 3, 'Expected seeded coupons');
    console.log(`PASS [2/10]: Seeded schema verified (${rolesCount} roles, ${permsCount} permissions, ${productsCount} products)`);
    passed++;
  }

  // 3. Input Validation & Customer Registration + Duplicate Rejection
  const testEmail = `testbuyer_${Date.now()}@sanaulla.local`;
  let customerToken = '';
  {
    // Bad payload
    const badRes = await registerPost(
      makeRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: { name: 'A', email: 'not-an-email', password: 'weak' },
      })
    );
    assert.equal(badRes.status, 422);

    // Valid registration
    const res = await registerPost(
      makeRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: { name: 'Test Buyer', email: testEmail, password: 'Password123' },
      })
    );
    const json = await res.json();
    assert.equal(res.status, 201);
    assert.ok(json.data.token);
    customerToken = json.data.token;

    // Duplicate email -> 409
    const dupRes = await registerPost(
      makeRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: { name: 'Test Buyer', email: testEmail, password: 'Password123' },
      })
    );
    assert.equal(dupRes.status, 409);
    console.log('PASS [3/10]: Customer registration, Zod validation (422) & duplicate check (409)');
    passed++;
  }

  // 4. Customer Login, /api/auth/me, Password Reset & Session Revocation
  {
    const meRes = await meGet(makeRequest('http://localhost:3000/api/auth/me', { token: customerToken }));
    assert.equal(meRes.status, 200);

    // Request password reset
    const resetReq = await resetReqPost(
      makeRequest('http://localhost:3000/api/auth/password-reset', {
        method: 'POST',
        body: { email: testEmail },
      })
    );
    const resetJson = await resetReq.json();
    assert.equal(resetReq.status, 200);
    assert.ok(resetJson.devResetToken);

    // Confirm reset
    const confirmRes = await resetConfirmPatch(
      makeRequest('http://localhost:3000/api/auth/password-reset', {
        method: 'PATCH',
        body: { token: resetJson.devResetToken, newPassword: 'NewPassword99' },
      })
    );
    assert.equal(confirmRes.status, 200);

    // Old token must now be revoked
    const oldMeRes = await meGet(makeRequest('http://localhost:3000/api/auth/me', { token: customerToken }));
    assert.equal(oldMeRes.status, 401);

    // Login with new password
    const loginRes = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: { email: testEmail, password: 'NewPassword99' },
      })
    );
    const loginJson = await loginRes.json();
    assert.equal(loginRes.status, 200);
    customerToken = loginJson.data.token;
    console.log('PASS [4/10]: Password reset, old session revocation & re-login');
    passed++;
  }

  // 5. Staff Logins & RBAC Permission Matrix Verification
  let productMgrToken = '';
  let orderMgrToken = '';
  let superAdminToken = '';
  {
    const pmLogin = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: { email: 'products@sanaulla.local', password: 'DevAdmin#2026' },
      })
    );
    productMgrToken = (await pmLogin.json()).data.token;

    const omLogin = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: { email: 'orders@sanaulla.local', password: 'DevAdmin#2026' },
      })
    );
    orderMgrToken = (await omLogin.json()).data.token;

    const saLogin = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        body: { email: 'superadmin@sanaulla.local', password: 'DevAdmin#2026' },
      })
    );
    superAdminToken = (await saLogin.json()).data.token;

    // Product Manager CANNOT access /api/admin/staff -> 403
    const pmStaffRes = await staffGet(makeRequest('http://localhost:3000/api/admin/staff', { token: productMgrToken }));
    assert.equal(pmStaffRes.status, 403);

    // Super Admin CAN access /api/admin/staff -> 200
    const saStaffRes = await staffGet(makeRequest('http://localhost:3000/api/admin/staff', { token: superAdminToken }));
    assert.equal(saStaffRes.status, 200);
    console.log('PASS [5/10]: Staff authentication & RBAC staff-access enforcement');
    passed++;
  }

  // 6. Product CRUD + RBAC (Customer & Order Manager blocked, Product Manager allowed)
  let createdProductId = '';
  {
    const brand = await prisma.brand.findFirstOrThrow();
    const category = await prisma.category.findFirstOrThrow();
    const payload = {
      title: 'Test Couture Suit 2026',
      slug: `test-couture-${Date.now()}`,
      skuPrefix: `TST-${Date.now()}`,
      brandId: brand.id,
      categoryId: category.id,
      priceUSD: 100,
      images: [{ url: 'https://example.com/test.jpg', isPrimary: true }],
      variants: [{ sku: `TST-VAR-${Date.now()}`, size: 'M', initialStock: 10 }],
    };

    // Customer blocked (403)
    const custCreate = await productsPost(
      makeRequest('http://localhost:3000/api/products', { method: 'POST', body: payload, token: customerToken })
    );
    assert.equal(custCreate.status, 403);

    // Order Manager blocked (403)
    const omCreate = await productsPost(
      makeRequest('http://localhost:3000/api/products', { method: 'POST', body: payload, token: orderMgrToken })
    );
    assert.equal(omCreate.status, 403);

    // Product Manager allowed (201)
    const pmCreate = await productsPost(
      makeRequest('http://localhost:3000/api/products', { method: 'POST', body: payload, token: productMgrToken })
    );
    const pmJson = await pmCreate.json();
    assert.equal(pmCreate.status, 201);
    createdProductId = pmJson.data.id;

    // Update product
    const patchRes = await productPatch(
      makeRequest(`http://localhost:3000/api/products/${createdProductId}`, {
        method: 'PATCH',
        body: { priceUSD: 120 },
        token: productMgrToken,
      }),
      { params: { id: createdProductId } }
    );
    assert.equal(patchRes.status, 200);

    // Public list works
    const listRes = await productsGet(makeRequest('http://localhost:3000/api/products?limit=5'));
    assert.equal(listRes.status, 200);
    console.log('PASS [6/10]: Product CRUD & RBAC enforcement');
    passed++;
  }

  // 7. Cart Operations & Stock Validation
  let testVariantId = '';
  {
    const variant = await prisma.productVariant.findFirstOrThrow({
      where: { productId: createdProductId },
      include: { inventory: true },
    });
    testVariantId = variant.id;

    // Exceeding stock -> 400
    const overRes = await cartPost(
      makeRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: { variantId: testVariantId, quantity: 15 },
        token: customerToken,
      })
    );
    assert.equal(overRes.status, 400);

    // Valid add -> 201
    const addRes = await cartPost(
      makeRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: { variantId: testVariantId, quantity: 2 },
        token: customerToken,
      })
    );
    assert.equal(addRes.status, 201);

    const getRes = await cartGet(makeRequest('http://localhost:3000/api/cart', { token: customerToken }));
    const getJson = await getRes.json();
    assert.equal(getJson.data.items.length, 1);
    console.log('PASS [7/10]: Cart CRUD & stock limit validation');
    passed++;
  }

  // 8. Transactional Order Creation, Coupon Calculation & Inventory Deduction
  let createdOrderId = '';
  {
    const orderRes = await ordersPost(
      makeRequest('http://localhost:3000/api/orders', {
        method: 'POST',
        token: customerToken,
        body: {
          customerName: 'Test Buyer',
          customerEmail: testEmail,
          customerPhone: '+92-300-9999999',
          currency: 'USD',
          paymentMethod: 'COD',
          couponCode: 'BLESSED30',
          shippingAddress: {
            line1: '123 Clifton Block 5',
            city: 'Karachi',
            postalCode: '75600',
            country: 'Pakistan',
          },
          items: [{ variantId: testVariantId, quantity: 2 }],
        },
      })
    );
    const orderJson = await orderRes.json();
    assert.equal(orderRes.status, 201);
    createdOrderId = orderJson.data.id;

    // Price was updated to $120 x 2 = $240; 30% off = $72 discount; free shipping >= $150 -> $168 total
    assert.equal(Number(orderJson.data.subtotalUSD), 240);
    assert.equal(Number(orderJson.data.discountUSD), 72);
    assert.equal(Number(orderJson.data.shippingUSD), 0);
    assert.equal(Number(orderJson.data.totalUSD), 168);

    // Inventory must be decremented from 10 to 8
    const inv = await prisma.inventory.findUniqueOrThrow({ where: { variantId: testVariantId } });
    assert.equal(inv.quantityAvailable, 8);
    console.log('PASS [8/10]: Transactional order, server-side coupon math & inventory decrement');
    passed++;
  }

  // 9. Order Status Management (Order Manager allowed, Product Manager blocked)
  {
    const pmAttempt = await orderPatch(
      makeRequest(`http://localhost:3000/api/orders/${createdOrderId}`, {
        method: 'PATCH',
        body: { status: 'CONFIRMED' },
        token: productMgrToken,
      }),
      { params: { id: createdOrderId } }
    );
    assert.equal(pmAttempt.status, 403);

    const omAttempt = await orderPatch(
      makeRequest(`http://localhost:3000/api/orders/${createdOrderId}`, {
        method: 'PATCH',
        body: { status: 'CONFIRMED', note: 'Verified by Order Manager' },
        token: orderMgrToken,
      }),
      { params: { id: createdOrderId } }
    );
    assert.equal(omAttempt.status, 200);
    console.log('PASS [9/10]: Order status management & RBAC');
    passed++;
  }

  // 10. Soft Delete & Logout + Cleanup
  {
    const delRes = await productDelete(
      makeRequest(`http://localhost:3000/api/products/${createdProductId}`, {
        method: 'DELETE',
        token: productMgrToken,
      }),
      { params: { id: createdProductId } }
    );
    assert.equal(delRes.status, 200);

    const logoutRes = await logoutPost(
      makeRequest('http://localhost:3000/api/auth/logout', { method: 'POST', token: customerToken })
    );
    assert.equal(logoutRes.status, 200);

    // Clean up test records from DB
    await prisma.order.delete({ where: { id: createdOrderId } });
    await prisma.product.delete({ where: { id: createdProductId } });
    await prisma.user.delete({ where: { email: testEmail } });
    console.log('PASS [10/10]: Soft delete, logout & test cleanup');
    passed++;
  }

  console.log(`\n=== All ${passed}/10 Backend Integration Tests PASSED ===`);
}

runTests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
