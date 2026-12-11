'use client';

import { useEffect, useState } from 'react';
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

export default function OrderHistorySection() {
  const [orders, setOrders] = useState<UserOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        const res = await fetch('/api/profile/orders', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) {
          if (!cancelled) {
            setError(data.error || 'Gagal memuat riwayat pesanan.');
          }
          return;
        }
        if (!cancelled) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
        }
      } catch {
        if (!cancelled) {
          setError('Terjadi kesalahan jaringan saat memuat riwayat pesanan.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-rose-500" />
            Riwayat Pesanan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar pesanan yang dibuat saat Anda masuk ke akun ini.
          </p>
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
              href="/lacak"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Buka Lacak Pesanan
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-rose-600 text-white transition-colors"
                  >
                    Lacak Pesanan
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
