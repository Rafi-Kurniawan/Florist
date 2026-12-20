'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { ShoppingBag, Sparkles, Search, MessageCircle, Menu, X, Home, Gift, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import NavbarUserButton from '@/components/NavbarUserButton';
import { buildAdminWhatsappUrl, DEFAULT_BOUQUET_WHATSAPP_MESSAGE } from '@/lib/whatsapp';

export default function Navbar({ adminWhatsapp }: { adminWhatsapp?: string }) {
  const pathname = usePathname();
  const { itemCount, loaded } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const waHref = buildAdminWhatsappUrl(DEFAULT_BOUQUET_WHATSAPP_MESSAGE, adminWhatsapp);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const desktopNavClass = (href: string) =>
    `inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-1.5 rounded-full text-xs xl:text-sm whitespace-nowrap transition-all ${isActive(href)
      ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white font-semibold shadow-sm'
      : 'font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50/70'
    }`;

  const mobileNavClass = (href: string) =>
    `flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm transition-all ${isActive(href)
      ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white font-semibold shadow-sm'
      : 'font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-600'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-rose-100/80 shadow-[0_1px_12px_rgba(225,29,72,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-[70px]">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="w-10 h-10 rounded-full bg-gradient-to-tr from-rose-600 to-pink-400 flex items-center justify-center text-white shadow-sm shadow-rose-200 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300">
              <span className="inline-block animate-wiggle">🌸</span>
            </span>
            <div className="flex flex-col">
              <span className="font-serif font-bold text-base sm:text-lg text-slate-900 tracking-tight leading-none group-hover:text-rose-600 transition-colors">
                Florist &amp; Hampers
              </span>
              <span className="text-[10px] text-rose-500 tracking-[0.18em] uppercase font-semibold mt-0.5">
                Studio Custom
              </span>
            </div>
          </Link>

          {/* Center Desktop Navigation Pill */}
          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-1 bg-slate-50/90 border border-slate-200/70 rounded-full p-1"
          >
            <Link href="/" className={desktopNavClass('/')}>
              <Home className={`w-4 h-4 ${isActive('/') ? 'text-white' : 'text-rose-500'}`} />
              Beranda
            </Link>
            <Link href="/katalog" className={desktopNavClass('/katalog')}>
              <Gift className={`w-4 h-4 ${isActive('/katalog') ? 'text-white' : 'text-rose-500'}`} />
              Katalog Hadiah
            </Link>
            <Link href="/rakit" className={desktopNavClass('/rakit')}>
              <Sparkles className={`w-4 h-4 ${isActive('/rakit') ? 'text-white' : 'text-rose-500'}`} />
              Rakit Kadomu
            </Link>
            <Link href="/pesanan" className={desktopNavClass('/pesanan')}>
              <ClipboardList className={`w-3.5 h-3.5 ${isActive('/pesanan') ? 'text-white' : 'text-rose-500'}`} />
              Riwayat Pesanan
            </Link>
            <Link href="/lacak" className={desktopNavClass('/lacak')}>
              <Search className={`w-3.5 h-3.5 ${isActive('/lacak') ? 'text-white' : 'text-rose-500'}`} />
              Lacak Pesanan
            </Link>
          </nav>

          {/* Right Action Group: WhatsApp, Cart, Divider, Account */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              title="WhatsApp Admin"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3 xl:px-3.5 rounded-full text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 hover:bg-emerald-100 hover:scale-105 active:scale-95 transition-all"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="hidden xl:inline">WhatsApp</span>
            </a>

            <Link
              href="/keranjang"
              className={`relative w-10 h-10 rounded-full flex items-center justify-center border hover:scale-105 active:scale-95 transition-all ${isActive('/keranjang')
                ? 'bg-rose-50 border-rose-300 text-rose-600'
                : 'bg-slate-50 border-slate-200/70 text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600'
                }`}
              aria-label="Keranjang Belanja"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {loaded && itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-bold min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center shadow-sm ring-2 ring-white animate-bounce">
                  {itemCount}
                </span>
              )}
            </Link>

            <span className="hidden sm:block h-6 w-px bg-slate-200/80 mx-0.5" aria-hidden="true" />

            <NavbarUserButton variant="desktop" />

            {/* Mobile / Tablet menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-700 bg-slate-50 border border-slate-200/70 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Nav dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-rose-100 bg-white/98 backdrop-blur-md px-4 pt-3 pb-5 space-y-2 shadow-xl animate-slide-down">
          <Link href="/" onClick={() => setMobileMenuOpen(false)} className={mobileNavClass('/')}>
            <Home className={`w-4 h-4 ${isActive('/') ? 'text-white' : 'text-rose-500'}`} />
            Beranda
          </Link>
          <Link
            href="/katalog"
            onClick={() => setMobileMenuOpen(false)}
            className={mobileNavClass('/katalog')}
          >
            <Gift className={`w-4 h-4 ${isActive('/katalog') ? 'text-white' : 'text-rose-500'}`} />
            Katalog Hadiah
          </Link>
          <Link
            href="/rakit"
            onClick={() => setMobileMenuOpen(false)}
            className={mobileNavClass('/rakit')}
          >
            <Sparkles className={`w-4 h-4 ${isActive('/rakit') ? 'text-white' : 'text-rose-500'}`} />
            Rakit Kadomu Sendiri
          </Link>
          <Link
            href="/pesanan"
            onClick={() => setMobileMenuOpen(false)}
            className={mobileNavClass('/pesanan')}
          >
            <ClipboardList className={`w-4 h-4 ${isActive('/pesanan') ? 'text-white' : 'text-rose-500'}`} />
            Riwayat Pesanan
          </Link>
          <Link
            href="/lacak"
            onClick={() => setMobileMenuOpen(false)}
            className={mobileNavClass('/lacak')}
          >
            <Search className={`w-4 h-4 ${isActive('/lacak') ? 'text-white' : 'text-rose-500'}`} />
            Lacak Pesanan
          </Link>

          <div className="pt-2 mt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <NavbarUserButton variant="mobile" onNavigate={() => setMobileMenuOpen(false)} />
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 hover:bg-emerald-100"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              WhatsApp Admin
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
