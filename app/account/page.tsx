'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore, CURRENCY_RATES } from '@/context/StoreContext';
import type { CurrencyCode } from '@/types';
import {
  User,
  MapPin,
  Package,
  Heart,
  Bell,
  Lock,
  LogOut,
  Trash2,
  Plus,
  Award,
  ExternalLink,
} from 'lucide-react';

interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalUSD: string | number;
  createdAt: string;
  items: Array<{ id: string; productTitle: string; size: string; quantity: number }>;
}

interface AddressRecord {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: string;
  readAt: string | null;
  createdAt: string;
}

export default function AccountDashboardPage() {
  const router = useRouter();
  const { user, logout, refreshUser, formatPrice, addToCart } = useStore();
  const [tab, setTab] = useState<'overview' | 'orders' | 'addresses' | 'wishlist' | 'security'>('overview');

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [dbWishlist, setDbWishlist] = useState<Array<{ id: string; product: { id: string; slug: string; title: string; priceUSD: string; brand: { name: string }; images: Array<{ url: string }> } }>>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [rewardPoints, setRewardPoints] = useState(0);

  // Profile form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState<CurrencyCode>('USD');
  const [profileMsg, setProfileMsg] = useState('');

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  // Address form
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    city: 'Dhaka',
    postalCode: '',
    country: 'Bangladesh',
    isDefault: true,
  });

  useEffect(() => {
    if (user) {
      setName(user.name);
      loadAccountData();
    }
  }, [user]);

  const loadAccountData = async () => {
    const [ordersRes, addrRes, wishRes, notifRes] = await Promise.all([
      fetch('/api/orders'),
      fetch('/api/account/addresses'),
      fetch('/api/wishlist'),
      fetch('/api/account/notifications'),
    ]);
    if (ordersRes.ok) setOrders((await ordersRes.json()).data || []);
    if (addrRes.ok) setAddresses((await addrRes.json()).data || []);
    if (wishRes.ok) setDbWishlist((await wishRes.json()).data || []);
    if (notifRes.ok) {
      const nd = (await notifRes.json()).data;
      setNotifications(nd.notifications || []);
      setRewardPoints(nd.rewardPointsBalance || 0);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-2xl font-black text-gray-900 font-serif-heading">
          Sign in to access your Account Dashboard
        </h1>
        <p className="text-xs text-gray-500 max-w-md">
          Manage your profile, saved addresses, wishlist, reward points, and order tracking.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className="bg-[#e00078] text-white text-xs font-bold px-6 py-3 rounded uppercase">
            Sign In
          </Link>
          <Link href="/register" className="border border-gray-300 text-gray-800 text-xs font-bold px-6 py-3 rounded uppercase">
            Register
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone: phone || null, preferredCurrency }),
    });
    if (res.ok) {
      setProfileMsg('Profile updated successfully.');
      await refreshUser();
    } else {
      setProfileMsg('Failed to update profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    const res = await fetch('/api/account/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const json = await res.json();
    setPwdMsg(res.ok ? 'Password changed successfully.' : json?.error?.message || 'Error changing password');
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addrForm),
    });
    if (res.ok) {
      setAddrForm({ ...addrForm, line1: '', postalCode: '' });
      loadAccountData();
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/account/addresses/${id}`, { method: 'DELETE' });
    loadAccountData();
  };

  const handleRemoveWishlist = async (productId: string) => {
    await fetch(`/api/wishlist?productId=${encodeURIComponent(productId)}`, { method: 'DELETE' });
    loadAccountData();
  };

  return (
    <div className="bg-gray-50 min-h-screen py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Banner */}
        <div className="bg-white rounded-lg p-6 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#e00078]">
              Sanaulla Customer Portal
            </span>
            <h1 className="text-2xl font-black text-gray-900 font-serif-heading">
              Welcome, {user.name}
            </h1>
            <p className="text-xs text-gray-500">{user.email}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-amber-50 border border-amber-200 px-4 py-2 rounded-lg text-xs flex items-center gap-2">
              <Award className="w-4 h-4 text-[#dca626]" />
              <span>
                <strong>{rewardPoints}</strong> Reward Points
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/');
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-red-600 border border-gray-200 px-4 py-2 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar Tabs */}
          <aside className="lg:col-span-3 space-y-1">
            {[
              { id: 'overview', label: 'Profile & Notifications', icon: User },
              { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
              { id: 'addresses', label: `Address Book (${addresses.length})`, icon: MapPin },
              { id: 'wishlist', label: `Saved Wishlist (${dbWishlist.length})`, icon: Heart },
              { id: 'security', label: 'Password & Security', icon: Lock },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-bold transition ${
                    tab === t.id
                      ? 'bg-[#e00078] text-white shadow-sm'
                      : 'bg-white text-gray-700 hover:bg-pink-50 border border-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Content Panel */}
          <div className="lg:col-span-9 space-y-6">
            {tab === 'overview' && (
              <>
                <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                    Profile Information
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full text-xs border border-gray-300 rounded px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Phone</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full text-xs border border-gray-300 rounded px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">Preferred Currency</label>
                      <select
                        value={preferredCurrency}
                        onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
                        className="w-full text-xs border border-gray-300 rounded px-3 py-2"
                      >
                        {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map((c) => (
                          <option key={c} value={c}>
                            {c} ({CURRENCY_RATES[c].symbol})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="bg-[#e00078] text-white text-xs font-bold px-5 py-2.5 rounded uppercase"
                  >
                    Save Changes
                  </button>
                  {profileMsg && <p className="text-xs text-emerald-600 font-semibold">{profileMsg}</p>}
                </form>

                {/* Notifications */}
                <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#e00078]" /> Recent Notifications
                    </h2>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-gray-400">No notifications yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-3 bg-gray-50 rounded border border-gray-100 text-xs">
                          <div className="flex justify-between font-bold text-gray-900">
                            <span>{n.title}</span>
                            <span className="text-[10px] text-gray-400">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-gray-600 mt-1">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'orders' && (
              <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Your Orders
                </h2>
                {orders.length === 0 ? (
                  <p className="text-xs text-gray-500">You have not placed any orders yet.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {orders.map((o) => (
                      <div key={o.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-gray-900">{o.orderNumber}</span>
                            <span className="px-2 py-0.5 rounded bg-pink-50 text-[#e00078] font-bold text-[10px]">
                              {o.status}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold text-[10px]">
                              Payment: {o.paymentStatus}
                            </span>
                          </div>
                          <p className="text-gray-500 mt-1">
                            {new Date(o.createdAt).toLocaleDateString()} • {o.items.length} item(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-black text-gray-900">
                            {formatPrice(Number(o.totalUSD))}
                          </span>
                          <Link
                            href={`/orders/${o.orderNumber}`}
                            className="inline-flex items-center gap-1 bg-black hover:bg-[#e00078] text-white font-bold px-3 py-1.5 rounded transition"
                          >
                            <span>Manage</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Address Book
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div key={a.id} className="p-4 border border-gray-200 rounded-lg text-xs relative">
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(a.id)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-500"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <span className="font-bold text-[#e00078] uppercase">{a.label}</span>
                      <p className="font-bold text-gray-900 mt-1">{a.fullName}</p>
                      <p className="text-gray-600">{a.line1}</p>
                      <p className="text-gray-600">
                        {a.city}, {a.postalCode}, {a.country}
                      </p>
                      <p className="text-gray-500 mt-1">{a.phone}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddAddress} className="pt-4 border-t border-gray-100 space-y-3">
                  <h3 className="text-xs font-bold uppercase text-gray-700 flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add New Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={addrForm.fullName}
                      onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      className="text-xs border border-gray-300 rounded px-3 py-2"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Phone"
                      value={addrForm.phone}
                      onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                      className="text-xs border border-gray-300 rounded px-3 py-2"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Street Address"
                      value={addrForm.line1}
                      onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                      className="text-xs border border-gray-300 rounded px-3 py-2 sm:col-span-2"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City (e.g. Dhaka, London)"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="text-xs border border-gray-300 rounded px-3 py-2"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Postal Code"
                      value={addrForm.postalCode}
                      onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                      className="text-xs border border-gray-300 rounded px-3 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-black hover:bg-[#e00078] text-white text-xs font-bold px-5 py-2.5 rounded uppercase"
                  >
                    Save Address
                  </button>
                </form>
              </div>
            )}

            {tab === 'wishlist' && (
              <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Persistent Wishlist
                </h2>
                {dbWishlist.length === 0 ? (
                  <p className="text-xs text-gray-500">No items saved in your database wishlist yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {dbWishlist.map((w) => (
                      <div key={w.id} className="flex gap-3 p-3 border border-gray-100 rounded-lg">
                        <img
                          src={w.product.images[0]?.url || ''}
                          alt={w.product.title}
                          className="w-16 h-20 object-cover rounded"
                        />
                        <div className="flex-1 min-w-0 text-xs">
                          <Link href={`/products/${w.product.slug}`} className="font-bold text-gray-900 hover:text-[#e00078] line-clamp-2">
                            {w.product.title}
                          </Link>
                          <p className="text-[#e00078] font-bold mt-1">
                            {formatPrice(Number(w.product.priceUSD))}
                          </p>
                          <div className="flex gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() =>
                                addToCart({
                                  id: w.product.id,
                                  slug: w.product.slug,
                                  title: w.product.title,
                                  brand: w.product.brand.name,
                                  priceUSD: Number(w.product.priceUSD),
                                  image: w.product.images[0]?.url || '',
                                  category: 'women',
                                })
                              }
                              className="bg-[#e00078] text-white px-2.5 py-1 rounded font-bold"
                            >
                              Move to Bag
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveWishlist(w.product.id)}
                              className="text-gray-400 hover:text-red-500 px-2 py-1"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'security' && (
              <form onSubmit={handleChangePassword} className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
                  Change Password
                </h2>
                <div className="max-w-sm space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Current Password</label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full text-xs border border-gray-300 rounded px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">New Password</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      className="w-full text-xs border border-gray-300 rounded px-3 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-[#e00078] text-white text-xs font-bold px-5 py-2.5 rounded uppercase"
                  >
                    Update Password
                  </button>
                  {pwdMsg && <p className="text-xs font-semibold text-gray-700">{pwdMsg}</p>}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
