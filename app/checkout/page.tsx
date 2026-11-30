'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { ShieldCheck, Truck, CreditCard, CheckCircle2, ArrowRight, Tag } from 'lucide-react';

interface ShippingMethod {
  id: string;
  name: string;
  carrier: string;
  baseCostUSD: string | number;
  freeAboveUSD: string | number | null;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
}

interface ShippingZone {
  id: string;
  name: string;
  methods: ShippingMethod[];
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, currency, formatPrice, clearCart } = useStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [postalCode, setPostalCode] = useState('1205');
  const [country, setCountry] = useState('Bangladesh');

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'CARD' | 'WALLET'>('COD');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');

  const [quote, setQuote] = useState<{
    subtotalUSD: number;
    discountUSD: number;
    shippingUSD: number;
    totalUSD: number;
  } | null>(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name);
      setCustomerEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    fetch('/api/shipping')
      .then((r) => r.json())
      .then((j) => {
        const list: ShippingZone[] = j.data || [];
        setZones(list);
        const firstMethod = list[0]?.methods[0];
        if (firstMethod) setSelectedMethodId(firstMethod.id);
      })
      .catch(() => null);
  }, []);

  // Recompute server-side quote whenever cart, shippingMethod, or coupon changes
  useEffect(() => {
    if (cart.length === 0) return;
    fetch('/api/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((c) => ({
          productId: c.product.id,
          size: c.selectedSize,
          quantity: c.quantity,
        })),
        shippingMethodId: selectedMethodId || undefined,
        couponCode: appliedCoupon || undefined,
      }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) {
          setQuote(j.data);
          setError('');
        } else {
          setError(j?.error?.message || 'Unable to verify pricing');
        }
      })
      .catch(() => null);
  }, [cart, selectedMethodId, appliedCoupon]);

  if (cart.length === 0) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-2xl font-black text-gray-900 font-serif-heading">
          Your Shopping Bag is Empty
        </h1>
        <Link href="/women" className="bg-[#e00078] text-white text-xs font-bold px-6 py-3 rounded uppercase">
          Explore Collections
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          currency,
          shippingMethodId: selectedMethodId || undefined,
          paymentMethod,
          couponCode: appliedCoupon || undefined,
          shippingAddress: { line1, city, postalCode, country },
          items: cart.map((c) => ({
            productId: c.product.id,
            size: c.selectedSize,
            quantity: c.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Order placement failed');
        return;
      }

      const createdOrder = json.data;

      // Initiate payment via provider architecture
      const payRes = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: createdOrder.id }),
      });
      const payJson = await payRes.json();

      if (paymentMethod !== 'COD' && payRes.ok && payJson.data?.redirectUrl) {
        clearCart();
        window.location.href = payJson.data.redirectUrl;
        return;
      }

      if (paymentMethod !== 'COD' && !payRes.ok) {
        // Order created as PENDING; notify user if sandbox credentials aren't set yet
        clearCart();
        router.push(`/order-confirmation/${createdOrder.orderNumber}?paymentNotice=${encodeURIComponent(payJson?.error?.message || 'Pending payment')}`);
        return;
      }

      clearCart();
      router.push(`/order-confirmation/${createdOrder.orderNumber}`);
    } catch {
      setError('Network error while placing order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 font-serif-heading mb-6">
          Secure Worldwide Checkout
        </h1>

        {/* Step Indicator */}
        <div className="grid grid-cols-5 gap-2 mb-8 text-[11px] font-bold uppercase tracking-wider">
          {[
            { num: 1, label: '1. Customer' },
            { num: 2, label: '2. Address' },
            { num: 3, label: '3. Shipping' },
            { num: 4, label: '4. Payment' },
            { num: 5, label: '5. Review' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num as typeof step)}
              className={`py-2.5 px-2 rounded text-center border transition ${
                step === s.num
                  ? 'bg-[#e00078] text-white border-[#e00078]'
                  : step > s.num
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-white text-gray-500 border-gray-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-6 p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form Steps */}
          <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-lg shadow-sm border border-gray-100 space-y-6">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Step 1: Customer Information {user ? '' : '(Guest Checkout Enabled)'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number (for courier)"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5 sm:col-span-2"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!customerName || !customerEmail || !customerPhone) {
                      setError('Please complete name, email, and phone');
                      return;
                    }
                    setError('');
                    setStep(2);
                  }}
                  className="bg-[#e00078] text-white text-xs font-bold px-6 py-3 rounded uppercase inline-flex items-center gap-2"
                >
                  Continue to Delivery Address <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Step 2: Delivery Address
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Street Address / House & Road"
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5 sm:col-span-2"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City (e.g. Dhaka, Chattogram, London)"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Postal Code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-3 py-2.5 sm:col-span-2"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!line1 || !city || !postalCode || !country) {
                      setError('Please complete all address fields');
                      return;
                    }
                    setError('');
                    setStep(3);
                  }}
                  className="bg-[#e00078] text-white text-xs font-bold px-6 py-3 rounded uppercase inline-flex items-center gap-2"
                >
                  Continue to Shipping Method <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#e00078]" /> Step 3: Shipping Method
                </h2>
                <div className="space-y-3">
                  {zones.map((zone) =>
                    zone.methods.map((m) => (
                      <label
                        key={m.id}
                        className={`flex items-center justify-between p-4 border rounded-lg cursor-pointer transition ${
                          selectedMethodId === m.id
                            ? 'border-[#e00078] bg-pink-50/40'
                            : 'border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="shippingMethod"
                            checked={selectedMethodId === m.id}
                            onChange={() => setSelectedMethodId(m.id)}
                            className="text-[#e00078] focus:ring-0"
                          />
                          <div className="text-xs">
                            <p className="font-bold text-gray-900">
                              {zone.name} — {m.name}
                            </p>
                            <p className="text-gray-500">
                              Carrier: {m.carrier} • Est. {m.estimatedDaysMin}–{m.estimatedDaysMax} days
                              {m.freeAboveUSD ? ` • Free above ${formatPrice(Number(m.freeAboveUSD))}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-black text-gray-900">
                          {formatPrice(Number(m.baseCostUSD))}
                        </span>
                      </label>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="bg-[#e00078] text-white text-xs font-bold px-6 py-3 rounded uppercase inline-flex items-center gap-2"
                >
                  Continue to Payment Method <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#e00078]" /> Step 4: Payment Method
                </h2>
                <div className="space-y-3 text-xs">
                  {[
                    {
                      id: 'COD' as const,
                      title: 'Cash on Delivery (COD)',
                      desc: 'Pay in cash when your parcel arrives at your doorstep.',
                    },
                    {
                      id: 'CARD' as const,
                      title: 'Online Card Payment (Visa / Mastercard via SSLCOMMERZ)',
                      desc: 'Encrypted checkout with server-side payment verification.',
                    },
                    {
                      id: 'WALLET' as const,
                      title: 'Mobile Financial Services (bKash / Nagad / Rocket via SSLCOMMERZ)',
                      desc: 'Instant MFS checkout verified via SSLCOMMERZ.',
                    },
                  ].map((pm) => (
                    <label
                      key={pm.id}
                      className={`flex items-start gap-3 p-4 border rounded-lg cursor-pointer transition ${
                        paymentMethod === pm.id
                          ? 'border-[#e00078] bg-pink-50/40'
                          : 'border-gray-200 hover:border-gray-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === pm.id}
                        onChange={() => setPaymentMethod(pm.id)}
                        className="mt-0.5 text-[#e00078] focus:ring-0"
                      />
                      <div>
                        <p className="font-bold text-gray-900">{pm.title}</p>
                        <p className="text-gray-500 mt-0.5">{pm.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="bg-[#e00078] text-white text-xs font-bold px-6 py-3 rounded uppercase inline-flex items-center gap-2"
                >
                  Review &amp; Confirm Order <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Step 5: Order Review
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <div>
                    <p className="font-bold text-gray-400 uppercase text-[10px]">Contact &amp; Delivery</p>
                    <p className="font-bold text-gray-900 mt-1">{customerName}</p>
                    <p className="text-gray-600">{customerEmail} • {customerPhone}</p>
                    <p className="text-gray-600 mt-1">
                      {line1}, {city}, {postalCode}, {country}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-gray-400 uppercase text-[10px]">Payment Method</p>
                    <p className="font-bold text-gray-900 mt-1">{paymentMethod}</p>
                    <p className="text-emerald-600 font-semibold mt-1">
                      Server-validated inventory &amp; pricing
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePlaceOrder}
                  className="w-full bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-4 rounded uppercase tracking-wider shadow-md transition disabled:opacity-50"
                >
                  {submitting ? 'Processing Order...' : 'Place Order Now'}
                </button>
              </div>
            )}
          </div>

          {/* Right Server-Calculated Order Summary */}
          <div className="lg:col-span-4 bg-white p-6 rounded-lg shadow-sm border border-gray-100 h-fit space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 border-b pb-3">
              Order Summary ({cart.length})
            </h2>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {cart.map((c) => (
                <div key={`${c.product.id}-${c.selectedSize}`} className="flex gap-3 text-xs">
                  <img
                    src={c.product.image}
                    alt={c.product.title}
                    className="w-12 h-16 object-cover rounded border"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{c.product.title}</p>
                    <p className="text-gray-500">
                      Size: {c.selectedSize} × {c.quantity}
                    </p>
                    <p className="font-bold text-[#e00078]">
                      {formatPrice(c.product.priceUSD * c.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Input */}
            <div className="flex gap-2 pt-3 border-t border-gray-100">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Coupon (BLESSED30)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="w-full text-xs pl-8 pr-3 py-2 border border-gray-300 rounded uppercase"
                />
              </div>
              <button
                type="button"
                onClick={() => setAppliedCoupon(couponCode.trim())}
                className="bg-black text-white text-xs font-bold px-3 rounded uppercase"
              >
                Apply
              </button>
            </div>

            {quote && (
              <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Server Subtotal</span>
                  <span>{formatPrice(quote.subtotalUSD)}</span>
                </div>
                {quote.discountUSD > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Discount ({appliedCoupon})</span>
                    <span>-{formatPrice(quote.discountUSD)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>
                    {quote.shippingUSD === 0 ? 'FREE' : formatPrice(quote.shippingUSD)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-gray-900 pt-2 border-t">
                  <span>Grand Total</span>
                  <span className="text-[#e00078]">{formatPrice(quote.totalUSD)}</span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 pt-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Prices, coupons &amp; stock verified on server</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
