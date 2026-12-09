'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Calendar,
  MapPin,
  Settings,
  LogOut,
  Sparkles,
  PlusCircle,
  Menu,
  X,
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (pathname === '/admin/login') {
      setAuthChecked(true);
      return;
    }

    let cancelled = false;
    setAuthChecked(false);

    async function verifySession() {
      try {
        const res = await fetch('/api/admin/auth/me', { cache: 'no-store' });
        if (!res.ok) {
          if (!cancelled) router.replace('/admin/login');
          return;
        }
        if (!cancelled) setAuthChecked(true);
      } catch {
        if (!cancelled) router.replace('/admin/login');
      }
    }

    verifySession();
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  // If on login page, don't show admin sidebar
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-xs font-semibold text-slate-500">Memverifikasi sesi admin...</p>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
      router.push('/admin/login');
    } catch (e) {
      console.error(e);
    }
  };

  const navLinks = [
    { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Semua Pesanan', href: '/admin/pesanan', icon: ShoppingBag },
    { label: 'Buat Pesanan Manual', href: '/admin/pesanan/baru', icon: PlusCircle },
    { label: 'Produk Siap Beli', href: '/admin/produk', icon: Package },
    { label: 'Jenis & Varian Kado', href: '/admin/varian', icon: Layers },
    { label: 'Komponen & Stok', href: '/admin/komponen', icon: Sparkles },
    { label: 'Kuota Pengiriman', href: '/admin/kuota', icon: Calendar },
    { label: 'Zona Ongkos Kirim', href: '/admin/zona', icon: MapPin },
    { label: 'Pengaturan Toko', href: '/admin/pengaturan', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center text-white font-bold">
            🌸
          </span>
          <span className="font-bold text-sm tracking-tight">Admin Florist</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Desktop */}
      <aside
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } md:flex w-full md:w-64 bg-slate-900 text-slate-300 shrink-0 flex-col justify-between border-r border-slate-800 z-30`}
      >
        <div className="p-5 space-y-6">
          <div className="hidden md:flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center text-white text-lg font-bold shadow-md">
              🌸
            </span>
            <div>
              <h2 className="font-bold text-white text-sm tracking-tight">Florist Studio</h2>
              <span className="text-[10px] text-rose-400 uppercase tracking-wider font-semibold">
                Panel Admin
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-rose-600 text-white shadow-sm font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-center w-full px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            Lihat Toko Publik &rarr;
          </Link>

          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Keluar (Logout)
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl">
        {children}
      </main>
    </div>
  );
}
