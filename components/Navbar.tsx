'use client';

import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { ShoppingBag, Sparkles, Search, MessageCircle, Menu, X } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { itemCount, loaded } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-rose-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-2 group">
            <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-rose-500 to-pink-400 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              🌸
            </span>
            <div className="flex flex-col">
              <span className="font-bold text-lg text-slate-800 tracking-tight leading-none group-hover:text-rose-600 transition-colors">
                Florist & Hampers
              </span>
              <span className="text-[10px] text-rose-500 tracking-widest uppercase font-semibold">
                Studio Custom
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            <Link
              href="/"
              className="text-sm font-medium text-slate-600 hover:text-rose-600 transition-colors"
            >
              Beranda
            </Link>
            <Link
              href="/katalog"
              className="text-sm font-medium text-slate-600 hover:text-rose-600 transition-colors"
            >
              Katalog Hadiah
            </Link>
            <Link
              href="/rakit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 hover:border-rose-300 transition-all shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-rose-500" />
              Rakit Kadomu
            </Link>
            <Link
              href="/lacak"
              className="text-sm font-medium text-slate-600 hover:text-rose-600 transition-colors inline-flex items-center gap-1"
            >
              <Search className="w-4 h-4" />
              Lacak Pesanan
            </Link>
          </nav>

          {/* Action Buttons: Cart & WhatsApp */}
          <div className="flex items-center gap-3">
            <Link
              href="https://wa.me/6281234567890?text=Halo%20Admin%20Florist,%20saya%20ingin%20bertanya%20tentang%20pemesanan%20kado"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              WhatsApp Admin
            </Link>

            <Link
              href="/keranjang"
              className="relative p-2 rounded-full text-slate-700 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              aria-label="Keranjang Belanja"
            >
              <ShoppingBag className="w-6 h-6" />
              {loaded && itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md animate-pulse">
                  {itemCount}
                </span>
              )}
            </Link>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-rose-100 bg-white px-4 pt-3 pb-5 space-y-3 shadow-lg">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-600"
          >
            Beranda
          </Link>
          <Link
            href="/katalog"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-600"
          >
            Katalog Hadiah
          </Link>
          <Link
            href="/rakit"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-base font-semibold text-rose-600 bg-rose-50 border border-rose-200"
          >
            <Sparkles className="w-5 h-5 text-rose-500" />
            Rakit Kadomu Sendiri
          </Link>
          <Link
            href="/lacak"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-600"
          >
            Lacak Pesanan
          </Link>
          <Link
            href="https://wa.me/6281234567890?text=Halo%20Admin%20Florist,%20saya%20ingin%20bertanya%20tentang%20pemesanan%20kado"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-emerald-700 bg-emerald-50"
          >
            <MessageCircle className="w-5 h-5 text-emerald-600" />
            Hubungi WhatsApp Admin
          </Link>
        </div>
      )}
    </header>
  );
}
