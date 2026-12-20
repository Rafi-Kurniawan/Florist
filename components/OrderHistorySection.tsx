'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { formatRupiah } from '@/lib/pricing';
import { FULFILLMENT_LABELS, PAYMENT_LABELS } from '@/lib/orders';
import {
  ShoppingBag,
  Calendar,
  ExternalLink,
  AlertCircle,
  Sparkles,
  Search,
  LogIn,
} from 'lucide-react';

interface UserOrderSummary {
  id: string;
  code: string;
  access_token: string;
  delivery_date: string;
  payment_status: keyof typeof PAYMENT_LABELS;
  fulfillment_status: keyof typeof FULFILLMENT_LABELS;
  total: number;
  created_at: string;
  items: Array<{
    id: string;
    name_snapshot: string;
    qty: number;
  }>;
}

type OrderFilter = 'ALL' | 'UNPAID' | 'ACTIVE' | 'DONE';

interface OrderHistorySectionProps {
  hideIfUnauthenticated?: boolean;
  title?: string;
  subtitle?: string;
}

export default function OrderHistorySection({
  hideIfUnauthenticated = false,
  title = 'Riwayat Pesanan',
  subtitle = 'Daftar pesanan yang dibuat saat Anda masuk ke akun ini.',
}: OrderHistorySectionProps) {
  const [orders, setOrders] = useState<UserOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<OrderFilter>('ALL');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/profile/orders', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setUnauthenticated(true);
        setOrders([]);
        return;
      }

      if (!res.ok) {
        setError(data.error || 'Gagal memuat riwayat pesanan.');
        return;
      }

      setUnauthenticated(false);
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setError('Terjadi kesalahan jaringan saat memuat riwayat pesanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();

    const handleAuthChange = () => {
      loadOrders();
    };
    window.addEventListener('florist-auth-change', handleAuthChange);
    return () => {
      window.removeEventListener('florist-auth-change', handleAuthChange);
    };
  }, [loadOrders]);

  if (!loading && unauthenticated && hideIfUnauthenticated) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <p className="text-xs text-slate-600">
          Sudah punya akun? Masuk untuk melihat semua <strong>riwayat pesanan</strong> Anda tanpa perlu memasukkan kode.
        </p>
        <Link
          href="/masuk?next=/pesanan"
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
        >
          <LogIn className="w-3.5 h-3.5" />
          Masuk
        </Link>
      </div>
    );
  }

  const filterCounts = {
    ALL: orders.length,
    UNPAID: orders.filter(
      (o) => o.payment_status === 'PENDING' && o.fulfillment_status !== 'CANCELLED'
    ).length,
    ACTIVE: orders.filter(
      (o) =>
        o.fulfillment_status === 'NEW' ||
        o.fulfillment_status === 'PREPARING' ||
        o.fulfillment_status === 'SHIPPED'
    ).length,
    DONE: orders.filter(
      (o) => o.fulfillment_status === 'DONE' || o.fulfillment_status === 'CANCELLED'
    ).length,
  };

  const filteredOrders = orders.filter((order) => {
    if (filter === 'UNPAID') {
      return order.payment_status === 'PENDING' && order.fulfillment_status !== 'CANCELLED';
    }
    if (filter === 'ACTIVE') {
      return (
        order.fulfillment_status === 'NEW' ||
        order.fulfillment_status === 'PREPARING' ||
        order.fulfillment_status === 'SHIPPED'
      );
    }
    if (filter === 'DONE') {
      return order.fulfillment_status === 'DONE' || order.fulfillment_status === 'CANCELLED';
    }
    return true;
  });

  return (
    <section
      id="riwayat-pesanan"
      className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-rose-500" />
            {title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <Link
          href="/lacak"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline"
        >
          <Search className="w-3.5 h-3.5" />
          Lacak Pesanan Tamu
        </Link>
      </div>

      {loading ? (
        <div className="py-10 text-center space-y-2">
          <Sparkles className="w-6 h-6 text-rose-500 animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Memuat riwayat pesanan...</p>
        </div>
      ) : unauthenticated ? (
        <div className="py-10 text-center space-y-3 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 px-4">
          <p className="text-sm font-semibold text-slate-700">
            Masuk untuk melihat riwayat pesanan Anda
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Semua pesanan yang dibuat saat login akan tersimpan otomatis di sini.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Link
              href="/masuk?next=/pesanan"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Masuk ke Akun
            </Link>
            <Link
              href="/lacak"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Lacak dengan Kode
            </Link>
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : orders.length === 0 ? (
        <div className="py-10 text-center space-y-3 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 px-4">
          <p className="text-sm font-semibold text-slate-700">Belum ada riwayat pesanan</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Pesanan yang Anda buat saat login akan muncul di sini. Jika Anda pernah memesan sebagai tamu, gunakan halaman Lacak Pesanan dengan kode pesanan dan 4 digit terakhir nomor HP.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Link
              href="/katalog"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
            >
              Jelajahi Katalog
            </Link>
            <Link
              href="/rakit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors"
            >
              Rakit Kadomu
            </Link>
            <Link
              href="/lacak"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Buka Lacak Pesanan
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter Status */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'ALL', label: `Semua (${filterCounts.ALL})` },
                { key: 'UNPAID', label: `Belum Bayar (${filterCounts.UNPAID})` },
                { key: 'ACTIVE', label: `Diproses (${filterCounts.ACTIVE})` },
                { key: 'DONE', label: `Selesai / Batal (${filterCounts.DONE})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  filter === tab.key
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
              Tidak ada pesanan pada kategori ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const createdDateText = new Date(order.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const paymentLabel = PAYMENT_LABELS[order.payment_status] || order.payment_status;
                const fulfillmentLabel =
                  FULFILLMENT_LABELS[order.fulfillment_status] || order.fulfillment_status;
                const trackUrl = `/pesanan/${encodeURIComponent(order.code)}?t=${encodeURIComponent(
                  order.access_token
                )}`;
                const isPendingPayment =
                  order.payment_status === 'PENDING' && order.fulfillment_status !== 'CANCELLED';

                return (
                  <div
                    key={order.id}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 hover:border-rose-200 bg-slate-50/40 hover:bg-rose-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-slate-900">
                          {order.code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            order.payment_status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : order.payment_status === 'PENDING'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {paymentLabel}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                          {fulfillmentLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>Dipesan: {createdDateText}</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-rose-500" />
                          Kirim: {order.delivery_date}
                        </span>
                      </div>

                      {order.items.length > 0 && (
                        <p className="text-xs text-slate-600 line-clamp-1">
                          {order.items.map((item) => `${item.name_snapshot} (x${item.qty})`).join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-slate-400 block">Total</span>
                        <span className="text-base font-extrabold text-rose-600">
                          {formatRupiah(order.total)}
                        </span>
                      </div>

                      <Link
                        href={trackUrl}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition-colors ${
                          isPendingPayment
                            ? 'bg-rose-600 hover:bg-rose-700 shadow-xs'
                            : 'bg-slate-900 hover:bg-rose-600'
                        }`}
                      >
                        {isPendingPayment ? 'Lihat Detail / Bayar' : 'Lihat Detail'}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
