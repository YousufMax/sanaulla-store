'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  ShoppingBag,
  Users,
  Package,
  AlertTriangle,
  TrendingUp,
  Clock,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

interface OverviewData {
  kpis: {
    totalSalesUSD: number;
    bookedSalesUSD: number;
    deliveredRevenueUSD: number;
    totalOrders: number;
    pendingOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    grossProfitUSD: number;
    netProfitUSD: number;
  };
  orderStatusBreakdown: Array<{ status: string; count: number }>;
  salesSeries: Array<{ date: string; sales: number; orders: number }>;
  topProducts: Array<{ title: string; units: number; revenue: number }>;
  topBrands: Array<{ id: string; name: string; productsCount: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    status: string;
    totalUSD: string;
    createdAt: string;
  }>;
  recentCustomers: Array<{
    id: string;
    name: string;
    email: string;
    _count: { orders: number };
  }>;
  inventoryAlerts: Array<{
    id: string;
    sku: string;
    size: string;
    productTitle: string;
    quantityAvailable: number;
    reorderPoint: number;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    const res = await fetch(`/api/admin/overview?${params.toString()}`);
    if (res.ok) {
      setData((await res.json()).data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const { kpis } = data;
  const maxSales = Math.max(1, ...data.salesSeries.map((s) => s.sales));

  const KPI_CARDS = [
    { label: 'Total Sales', value: `$${kpis.totalSalesUSD.toFixed(2)}`, icon: DollarSign, color: 'text-emerald-500' },
    { label: 'Booked Sales', value: `$${kpis.bookedSalesUSD.toFixed(2)}`, icon: TrendingUp, color: 'text-blue-500' },
    { label: 'Delivered Revenue', value: `$${kpis.deliveredRevenueUSD.toFixed(2)}`, icon: CheckCircle2, color: 'text-[#e00078]' },
    { label: 'Gross Profit', value: `$${kpis.grossProfitUSD.toFixed(2)}`, icon: DollarSign, color: 'text-amber-500' },
    { label: 'Net Profit', value: `$${kpis.netProfitUSD.toFixed(2)}`, icon: DollarSign, color: 'text-emerald-600' },
    { label: 'Total Orders', value: kpis.totalOrders, icon: ShoppingBag, color: 'text-indigo-500' },
    { label: 'Pending Orders', value: kpis.pendingOrders, icon: Clock, color: 'text-amber-500' },
    { label: 'Total Customers', value: kpis.totalCustomers, icon: Users, color: 'text-cyan-500' },
    { label: 'Total Products', value: kpis.totalProducts, icon: Package, color: 'text-purple-500' },
    { label: 'Low Stock Variants', value: kpis.lowStockCount, icon: AlertTriangle, color: 'text-orange-500' },
    { label: 'Out of Stock', value: kpis.outOfStockCount, icon: AlertTriangle, color: 'text-red-500' },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-serif-heading">Executive Overview</h1>
          <p className="text-xs text-slate-500">
            Real-time metrics computed directly from PostgreSQL records.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="border border-slate-300 dark:border-slate-700 bg-transparent rounded px-2.5 py-1.5"
          />
          <span>to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="border border-slate-300 dark:border-slate-700 bg-transparent rounded px-2.5 py-1.5"
          />
        </div>
      </div>

      {/* 11 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <p className="text-xl font-black mt-2">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Interactive Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue & Sales Chart */}
        <div className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-4">
            Revenue &amp; Sales Trend
          </h2>
          {data.salesSeries.length === 0 ? (
            <p className="text-xs text-slate-400 py-12 text-center">
              No completed orders in the selected date range yet.
            </p>
          ) : (
            <div className="h-48 flex items-end gap-3 pt-6">
              {data.salesSeries.map((pt) => (
                <div key={pt.date} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <span className="text-[10px] font-bold text-[#e00078]">
                    ${pt.sales.toFixed(0)}
                  </span>
                  <div
                    className="w-full max-w-[44px] bg-[#e00078] rounded-t transition-all group-hover:opacity-80"
                    style={{ height: `${Math.max(12, Math.round((pt.sales / maxSales) * 140))}px` }}
                    title={`${pt.date}: $${pt.sales.toFixed(2)} (${pt.orders} orders)`}
                  />
                  <span className="text-[10px] text-slate-400">{pt.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Order Status Breakdown Chart */}
        <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-4">
            Order Status Distribution
          </h2>
          {data.orderStatusBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 py-12 text-center">No orders recorded yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {data.orderStatusBreakdown.map((item) => {
                const pct = Math.round((item.count / Math.max(1, kpis.totalOrders)) * 100);
                return (
                  <div key={item.status}>
                    <div className="flex justify-between font-semibold mb-1">
                      <span>{item.status}</span>
                      <span>
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#e00078] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tables Row: Top Products, Top Brands, Inventory Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Top Products</h2>
          {data.topProducts.length === 0 ? (
            <p className="text-xs text-slate-400">No product sales recorded yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {data.topProducts.map((tp) => (
                <div key={tp.title} className="flex justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="font-semibold truncate">{tp.title}</span>
                  <span className="font-bold text-[#e00078] whitespace-nowrap">
                    {tp.units} sold (${tp.revenue.toFixed(0)})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Top Designer Brands</h2>
          <div className="space-y-3 text-xs">
            {data.topBrands.map((b) => (
              <div key={b.id} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="font-semibold">{b.name}</span>
                <span className="text-slate-400">{b.productsCount} SKUs</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">Inventory Alerts</h2>
            <Link href="/admin/inventory" className="text-xs font-bold text-[#e00078] hover:underline">
              Manage
            </Link>
          </div>
          {data.inventoryAlerts.length === 0 ? (
            <p className="text-xs text-emerald-500 font-semibold">All variants are well-stocked.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {data.inventoryAlerts.map((inv) => (
                <div key={inv.id} className="flex justify-between items-center p-2 rounded bg-amber-500/10">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{inv.productTitle}</p>
                    <p className="text-[10px] text-slate-400">
                      {inv.sku} ({inv.size})
                    </p>
                  </div>
                  <span className="font-black text-red-500 ml-2">{inv.quantityAvailable} left</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders & Recent Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-bold text-[#e00078] hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {data.recentOrders.map((o) => (
              <div key={o.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <span className="font-mono font-bold">{o.orderNumber}</span>
                  <p className="text-slate-400">{o.customerName}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#e00078]">${Number(o.totalUSD).toFixed(2)}</span>
                  <p className="text-[10px] uppercase font-bold">{o.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">Recent Customers</h2>
            <Link href="/admin/customers" className="text-xs font-bold text-[#e00078] hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {data.recentCustomers.map((c) => (
              <div key={c.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <span className="font-bold">{c.name}</span>
                  <p className="text-slate-400">{c.email}</p>
                </div>
                <span className="font-semibold">{c._count.orders} order(s)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
