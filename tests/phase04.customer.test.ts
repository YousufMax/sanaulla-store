import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../lib/db';
import { POST as registerPost } from '../app/api/auth/register/route';
import { PATCH as profilePatch } from '../app/api/account/profile/route';
import { POST as addressPost } from '../app/api/account/addresses/route';
import { POST as wishlistPost, GET as wishlistGet } from '../app/api/wishlist/route';
import { GET as shippingGet } from '../app/api/shipping/route';
import { POST as quotePost } from '../app/api/cart/quote/route';
import { POST as ordersPost } from '../app/api/orders/route';
import { GET as trackGet } from '../app/api/orders/track/route';
import { GET as invoiceGet } from '../app/api/orders/[id]/invoice/route';
import { POST as cancelPost } from '../app/api/orders/[id]/cancel/route';
import { POST as paymentInitiatePost } from '../app/api/payments/initiate/route';

function makeReq(url: string, opts: { method?: string; body?: unknown; token?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (opts.token) headers.set('authorization', `Bearer ${opts.token}`);
  return new NextRequest(url, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
}

async function runPhase04Tests() {
  console.log('=== Starting Phase 04 End-to-End Customer E-Commerce Tests ===\n');
  const email = `journey_${Date.now()}@sanaulla.local`;
  let token = '';
  let orderId = '';
  let orderNumber = '';

  // 1. Customer Registration
  {
    const res = await registerPost(
      makeReq('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: { name: 'Zoya Khan', email, password: 'Password123' },
      })
    );
    assert.equal(res.status, 201);
    token = (await res.json()).data.token;
    console.log('PASS [1/8]: Customer registration');
  }

  // 2. Profile Update & Address Book
  {
    const profRes = await profilePatch(
      makeReq('http://localhost:3000/api/account/profile', {
        method: 'PATCH',
        token,
        body: { name: 'Zoya Khan Updated', phone: '+8801711000000', preferredCurrency: 'PKR' },
      })
    );
    assert.equal(profRes.status, 200);

    const addrRes = await addressPost(
      makeReq('http://localhost:3000/api/account/addresses', {
        method: 'POST',
        token,
        body: {
          label: 'Home',
          fullName: 'Zoya Khan',
          phone: '+8801711000000',
          line1: 'House 12, Road 4, Dhanmondi',
          city: 'Dhaka',
          postalCode: '1205',
          country: 'Bangladesh',
          isDefault: true,
        },
      })
    );
    assert.equal(addrRes.status, 201);
    console.log('PASS [2/8]: Profile management & Address Book');
  }

  // 3. Persistent Wishlist
  const product = await prisma.product.findFirstOrThrow({
    where: { isActive: true, deletedAt: null },
    include: { variants: { include: { inventory: true } } },
  });
  const variant = product.variants[0];
  const initialStock = variant.inventory!.quantityAvailable;
  {
    const wPost = await wishlistPost(
      makeReq('http://localhost:3000/api/wishlist', {
        method: 'POST',
        token,
        body: { productId: product.id },
      })
    );
    assert.equal(wPost.status, 201);

    const wGet = await wishlistGet(makeReq('http://localhost:3000/api/wishlist', { token }));
    const wJson = await wGet.json();
    assert.equal(wJson.data.length, 1);
    console.log('PASS [3/8]: Persistent customer wishlist');
  }

  // 4. Shipping Zones (Dhaka, Outside Dhaka, International) & Server-Side Quote
  let dhakaMethodId = '';
  {
    const shipRes = await shippingGet();
    const shipJson = await shipRes.json();
    const dhakaZone = shipJson.data.find((z: { name: string }) => z.name === 'Dhaka Delivery');
    assert.ok(dhakaZone, 'Dhaka Delivery zone must exist');
    dhakaMethodId = dhakaZone.methods[0].id;

    const quoteRes = await quotePost(
      makeReq('http://localhost:3000/api/cart/quote', {
        method: 'POST',
        body: {
          items: [{ productId: product.id, size: variant.size, quantity: 1 }],
          couponCode: 'FLAT15',
          shippingMethodId: dhakaMethodId,
        },
      })
    );
    const quoteJson = await quoteRes.json();
    assert.equal(quoteRes.status, 200);
    assert.ok(quoteJson.data.totalUSD > 0);
    console.log('PASS [4/8]: Dhaka shipping zone & server-side cart quote verified');
  }

  // 5. Checkout Order Placement & COD Payment Initiation
  {
    const orderRes = await ordersPost(
      makeReq('http://localhost:3000/api/orders', {
        method: 'POST',
        token,
        body: {
          customerName: 'Zoya Khan',
          customerEmail: email,
          customerPhone: '+8801711000000',
          currency: 'USD',
          shippingMethodId: dhakaMethodId,
          paymentMethod: 'COD',
          couponCode: 'FLAT15',
          shippingAddress: {
            line1: 'House 12, Road 4, Dhanmondi',
            city: 'Dhaka',
            postalCode: '1205',
            country: 'Bangladesh',
          },
          items: [{ productId: product.id, size: variant.size, quantity: 1 }],
        },
      })
    );
    const orderJson = await orderRes.json();
    assert.equal(orderRes.status, 201);
    orderId = orderJson.data.id;
    orderNumber = orderJson.data.orderNumber;

    const payRes = await paymentInitiatePost(
      makeReq('http://localhost:3000/api/payments/initiate', {
        method: 'POST',
        body: { orderId },
      })
    );
    assert.equal(payRes.status, 200);
    assert.equal((await payRes.json()).data.provider, 'cod');
    console.log('PASS [5/8]: Order placed & COD payment initiated');
  }

  // 6. Order Tracking & Invoice Download
  {
    const trackRes = await trackGet(
      makeReq(
        `http://localhost:3000/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`
      )
    );
    assert.equal(trackRes.status, 200);

    const invRes = await invoiceGet(
      makeReq(`http://localhost:3000/api/orders/${orderId}/invoice`, { token }),
      { params: { id: orderId } }
    );
    assert.equal(invRes.status, 200);
    const invHtml = await invRes.text();
    assert.ok(invHtml.includes(orderNumber));
    console.log('PASS [6/8]: Order tracking & invoice download verified');
  }

  // 7. Customer Order Cancellation & Transactional Inventory Restock
  {
    const cancelRes = await cancelPost(
      makeReq(`http://localhost:3000/api/orders/${orderId}/cancel`, {
        method: 'POST',
        token,
        body: { reason: 'Changed mind' },
      }),
      { params: { id: orderId } }
    );
    assert.equal(cancelRes.status, 200);

    const invAfter = await prisma.inventory.findUniqueOrThrow({ where: { variantId: variant.id } });
    assert.equal(invAfter.quantityAvailable, initialStock, 'Inventory must restock on cancel');
    console.log('PASS [7/8]: Order cancellation & transactional inventory restock verified');
  }

  // 8. Cleanup
  {
    await prisma.order.delete({ where: { id: orderId } });
    await prisma.user.delete({ where: { email } });
    console.log('PASS [8/8]: Test data cleanup complete');
  }

  console.log('\n=== All 8/8 Phase 04 Customer E-Commerce Tests PASSED ===');
}

runPhase04Tests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
