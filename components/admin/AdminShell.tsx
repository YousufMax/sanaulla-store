'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Boxes,
  TicketPercent,
  UserCog,
  CreditCard,
  Truck,
  Star,
  Sparkles,
  BarChart3,
  Settings,
  ShieldAlert,
  Landmark,
  LineChart,
  Plug,
  Sun,
  Moon,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Image as ImageIcon,
  FolderTree,
  Ruler,
  FileSpreadsheet,
} from 'lucide-react';

export const ADMIN_NAV_ITEMS = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Bulk Import CSV', href: '/admin/products/import', icon: FileSpreadsheet },
  { label: 'Categories', href: '/admin/categories', icon: FolderTree },
  { label: 'Size Profiles', href: '/admin/sizes', icon: Ruler },
  { label: 'Banners & Media', href: '/admin/banners', icon: ImageIcon },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Inventory', href: '/admin/inventory', icon: Boxes },
  { label: 'Coupons', href: '/admin/coupons', icon: TicketPercent },
  { label: 'Staff & Roles', href: '/admin/staff', icon: UserCog },
  { label: 'Payments', href: '/admin/payments', icon: CreditCard },
  { label: 'Shipping', href: '/admin/shipping', icon: Truck },
  { label: 'Reviews', href: '/admin/reviews', icon: Star },
  { label: 'Promotions & Rewards', href: '/admin/promotions', icon: Sparkles },
  { label: 'Reports & Finance', href: '/admin/reports', icon: BarChart3 },
  { label: 'ERP Finance & P&L', href: '/admin/erp-finance', icon: Landmark },
  { label: 'Business Analytics', href: '/admin/analytics', icon: LineChart },
  { label: 'Integrations', href: '/admin/integrations', icon: Plug },
  { label: 'Content & Settings', href: '/admin/settings', icon: Settings },
  { label: 'Audit Logs', href: '/admin/audit-logs', icon: ShieldAlert },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useStore();

  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [checkedAuth, setCheckedAuth] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('sanaulla_admin_theme');
      if (saved === 'dark') setDarkMode(true);
    } catch {}
    const t = setTimeout(() => setCheckedAuth(true), 300);
    return () => clearTimeout(t);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('sanaulla_admin_theme', next ? 'dark' : 'light');
    } catch {}
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (!checkedAuth) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center p-8">
        <div className="max-w-md w-full space-y-4 animate-pulse">
          <div className="h-8 bg-black/[0.06] rounded-xl w-1/2 mx-auto" />
          <div className="h-4 bg-black/[0.05] rounded-lg w-3/4 mx-auto" />
          <div className="h-32 bg-white rounded-2xl border border-black/[0.06] shadow-sm" />
        </div>
      </div>
    );
  }

  if (!user || user.userType !== 'STAFF') {
    return (
      <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e00078]">
          Restricted Enterprise Portal
        </span>
        <h1 className="text-3xl font-semibold tracking-tight">
          Staff Authentication Required
        </h1>
        <p className="text-sm text-[#6E6E73] max-w-md">
          Please sign in with an authorized Sanaulla staff account to access the administration dashboard.
        </p>
        <Link
          href="/admin/login"
          className="bg-[#1D1D1F] hover:bg-black text-white text-xs font-semibold px-6 py-3 rounded-full tracking-wide transition shadow-sm"
        >
          Go to Admin Login
        </Link>
      </div>
    );
  }

  return (
    <div
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", var(--font-montserrat), system-ui, sans-serif',
      }}
      className={`min-h-screen flex transition-colors duration-200 ${
        darkMode ? 'dark bg-[#0B0B0E] text-[#F5F5F7]' : 'bg-[#F5F5F7] text-[#1D1D1F]'
      }`}
    >
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 flex-shrink-0 flex flex-col border-r transition-transform duration-200 backdrop-blur-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${
          darkMode
            ? 'bg-[#141417]/95 border-white/[0.08] text-[#E5E5EA]'
            : 'bg-white/85 border-black/[0.07] text-[#1D1D1F]'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08]">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-white">
              Sanaulla
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e00078]/10 text-[#e00078] tracking-wide">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#6E6E73] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/admin' || item.href === '/admin/products'
                ? pathname === item.href
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                  isActive
                    ? darkMode
                      ? 'bg-white text-[#1D1D1F] shadow-sm font-semibold'
                      : 'bg-[#1D1D1F] text-white shadow-sm font-semibold'
                    : darkMode
                    ? 'text-[#A1A1A6] hover:bg-white/[0.07] hover:text-white'
                    : 'text-[#6E6E73] hover:bg-black/[0.04] hover:text-[#1D1D1F]'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1">
          <Link
            href="/"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-[12px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.07] hover:text-[#1D1D1F] dark:hover:text-white transition"
          >
            <span>View Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/admin/login');
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-[12px] font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className={`h-16 px-4 sm:px-8 border-b flex items-center justify-between gap-4 sticky top-0 z-30 backdrop-blur-xl ${
            darkMode
              ? 'bg-[#141417]/80 border-white/[0.08]'
              : 'bg-white/80 border-black/[0.07]'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-black/[0.08] dark:border-white/[0.1]"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quickSearch.trim()) {
                  router.push(`/admin/orders?search=${encodeURIComponent(quickSearch.trim())}`);
                }
              }}
              className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full text-xs w-72 transition ${
                darkMode
                  ? 'bg-white/[0.07] text-white placeholder:text-[#8E8E93]'
                  : 'bg-black/[0.045] text-[#1D1D1F] placeholder:text-[#6E6E73]'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#8E8E93]" />
              <input
                type="text"
                placeholder="Search orders by # or email..."
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                className="bg-transparent border-none focus:ring-0 focus:outline-none w-full text-xs"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className={`p-2 rounded-full transition ${
                darkMode
                  ? 'bg-white/[0.07] hover:bg-white/[0.12] text-amber-400'
                  : 'bg-black/[0.045] hover:bg-black/[0.08] text-[#1D1D1F]'
              }`}
              aria-label="Toggle Light/Dark theme"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              href="/admin/audit-logs"
              className={`p-2 rounded-full transition relative ${
                darkMode
                  ? 'bg-white/[0.07] hover:bg-white/[0.12]'
                  : 'bg-black/[0.045] hover:bg-black/[0.08]'
              }`}
              aria-label="Audit logs & alerts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#e00078]" />
            </Link>

            <div className="flex items-center gap-2.5 pl-3 ml-1 border-l border-black/[0.08] dark:border-white/[0.1] text-xs">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1D1D1F] to-[#434347] dark:from-white dark:to-slate-300 text-white dark:text-[#1D1D1F] flex items-center justify-center font-semibold text-xs shadow-sm">
                {user.name[0]}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="font-semibold text-[12px]">{user.name}</p>
                <p className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93] font-medium">
                  {user.role || 'Staff'}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
