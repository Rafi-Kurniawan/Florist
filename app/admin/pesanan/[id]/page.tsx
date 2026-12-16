'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { formatRupiah } from '@/lib/pricing';
import { FULFILLMENT_LABELS, PAYMENT_LABELS } from '@/lib/orders';
import { getPaymentMethodLabel } from '@/lib/payments/methods';
import {
  ArrowLeft,
  Copy,
  Check,
  AlertTriangle,
  Package,
  Calendar,
  MapPin,
  Heart,
  Ban,
  Clock,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);

  // Copy states
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  async function loadOrder() {
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      if (!res.ok) {
        setError('Pesanan tidak ditemukan');
        return;
      }
      const data = await res.json();
      setOrder(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat pesanan');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) loadOrder();
  }, [id]);

  const handleCopy = (text: string, type: 'addr' | 'card' | 'code') => {
    navigator.clipboard.writeText(text);
    if (type === 'addr') {
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 2000);
    } else if (type === 'card') {
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2000);
    } else {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    setStatusUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fulfillment_status: newStatus,
        }),
      });

      if (res.ok) {
        await loadOrder();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal mengubah status');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!order) return;
    const ok = window.confirm(
      'Konfirmasi bahwa pembayaran untuk pesanan ini sudah diterima (LUNAS)?'
    );
    if (!ok) return;

    setStatusUpdating(true);
    try {
      const payload: Record<string, string> = {
        payment_status: 'PAID',
        note: 'Pembayaran dikonfirmasi lunas oleh admin',
      };
      if (order.fulfillment_status === 'WAITING_PAYMENT') {
        payload.fulfillment_status = 'NEW';
      }

      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await loadOrder();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal mengonfirmasi pembayaran');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleCancelOrder = async () => {
    const confirm = window.confirm(
      'Apakah Anda yakin ingin membatalkan pesanan ini? Stok produk dan slot kuota tanggal pengiriman akan dikembalikan ke inventaris.'
    );
    if (!confirm) return;

    setStatusUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: 'Dibatalkan manual oleh admin',
        }),
      });

      if (res.ok) {
        await loadOrder();
      } else {
        const d = await res.json();
        alert(d.error || 'Gagal membatalkan pesanan');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleClearAttention = async () => {
    try {
      await fetch(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clear_attention: true,
        }),
      });
      await loadOrder();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <p className="text-xs text-slate-500">Memuat rincian pesanan...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="py-20 text-center space-y-3">
        <p className="text-sm text-rose-600 font-semibold">{error || 'Pesanan tidak ditemukan'}</p>
        <Link href="/admin/pesanan" className="text-xs text-slate-600 underline">
          Kembali ke daftar pesanan
        </Link>
      </div>
    );
  }

  const isCancelled = order.fulfillment_status === 'CANCELLED';
  const isDone = order.fulfillment_status === 'DONE';
  const latestPayment = order.payments?.[0] || null;
  const paymentMethodLabel = getPaymentMethodLabel(latestPayment?.method, latestPayment?.provider);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/pesanan"
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 font-mono">{order.code}</h1>
              <button
                onClick={() => handleCopy(order.code, 'code')}
                className="text-slate-400 hover:text-slate-600"
                title="Salin Kode"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Dibuat pada: {new Date(order.created_at).toLocaleString('id-ID')} ({order.source})
            </p>
          </div>
        </div>

        {/* Status controls */}
        <div className="flex flex-wrap items-center gap-2">
          {!isCancelled && order.payment_status === 'PENDING' && (
            <button
              onClick={handleConfirmPayment}
              disabled={statusUpdating}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              Konfirmasi Lunas ✓
            </button>
          )}
          {!isCancelled && !isDone && (
            <>
              {order.fulfillment_status === 'NEW' && (
                <button
                  onClick={() => handleUpdateStatus('PREPARING')}
                  disabled={statusUpdating}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
                >
                  Mulai Rangkai Kado &rarr;
                </button>
              )}
              {order.fulfillment_status === 'PREPARING' && (
                <button
                  onClick={() => handleUpdateStatus('SHIPPED')}
                  disabled={statusUpdating}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                >
                  Kirim ke Kurir &rarr;
                </button>
              )}
              {order.fulfillment_status === 'SHIPPED' && (
                <button
                  onClick={() => handleUpdateStatus('DONE')}
                  disabled={statusUpdating}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  Tandai Selesai (DONE) ✓
                </button>
              )}

              <button
                onClick={handleCancelOrder}
                disabled={statusUpdating}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
              >
                Batalkan & Lepas Stok
              </button>
            </>
          )}

          <Link
            href={`/pesanan/${order.code}?t=${order.access_token}`}
            target="_blank"
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            Tampilan Pembeli &rarr;
          </Link>
        </div>
      </div>

      {/* Needs Attention Alert */}
      {order.needs_attention && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold block">Pesanan Memerlukan Perhatian Khusus:</span>
              <span>{order.attention_reason || 'Hubungi pembeli terkait slot/komponen.'}</span>
            </div>
          </div>
          <button
            onClick={handleClearAttention}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 shrink-0"
          >
            Tandai Kasus Selesai
          </button>
        </div>
      )}

      {/* Info Grids */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recipient & Copy Address (PRD FR-11) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              Penerima & Alamat
            </h2>
            <button
              onClick={() =>
                handleCopy(
                  `${order.recipient_name}\n${order.recipient_phone}\n${order.address_line}\nCatatan: ${
                    order.delivery_notes || '-'
                  }`,
                  'addr'
                )
              }
              className="text-[11px] font-semibold text-rose-600 hover:underline inline-flex items-center gap-1"
            >
              {copiedAddr ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              Salin Alamat
            </button>
          </div>

          <div>
            <h3 className="font-bold text-sm text-slate-900">{order.recipient_name}</h3>
            <p className="text-xs text-slate-600 font-mono mt-0.5">{order.recipient_phone}</p>
            <p className="text-xs text-slate-700 leading-relaxed pt-2 whitespace-pre-line">
              {order.address_line}
            </p>
            <div className="mt-2 text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md inline-block">
              {order.zone?.name || 'Zona Pengiriman'}
            </div>
            {order.delivery_notes && (
              <p className="text-xs text-slate-500 italic pt-2">
                Catatan: {order.delivery_notes}
              </p>
            )}
          </div>
        </div>

        {/* Greeting Card & Copy Card (PRD FR-11) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              Kartu Ucapan
            </h2>
            {order.card_message && (
              <button
                onClick={() => handleCopy(order.card_message, 'card')}
                className="text-[11px] font-semibold text-rose-600 hover:underline inline-flex items-center gap-1"
              >
                {copiedCard ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                Salin Pesan
              </button>
            )}
          </div>

          {order.card_message ? (
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs font-serif italic text-slate-800 leading-relaxed whitespace-pre-wrap">
              &ldquo;{order.card_message}&rdquo;
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Tidak ada pesan kartu ucapan untuk pesanan ini.</p>
          )}
        </div>

        {/* Buyer & Payment Info */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="border-b border-slate-100 pb-2">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Data Pemesan & Pembayaran
            </h2>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Pemesan:</span>
              <span className="font-semibold text-slate-800">{order.buyer_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">WhatsApp:</span>
              <span className="font-mono text-slate-800">{order.buyer_phone}</span>
            </div>
            {order.buyer_email && (
              <div className="flex justify-between">
                <span className="text-slate-400">Email:</span>
                <span className="text-slate-700">{order.buyer_email}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-100">
              <span className="text-slate-400">Tgl Kirim:</span>
              <span className="font-bold text-slate-900">{order.delivery_date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Metode Bayar:</span>
              <span className="font-semibold text-slate-800 text-right">{paymentMethodLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Status Bayar:</span>
              <span
                className={`font-bold ${
                  order.payment_status === 'PAID'
                    ? 'text-emerald-600'
                    : order.payment_status === 'PENDING'
                    ? 'text-amber-600'
                    : 'text-rose-600'
                }`}
              >
                {PAYMENT_LABELS[order.payment_status as keyof typeof PAYMENT_LABELS] || order.payment_status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Itemized Composition Snapshot Table (PRD FR-11) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
          <Package className="w-4 h-4 text-rose-500" />
          Komposisi Pesanan & Snapshot Harga
        </h2>

        <div className="divide-y divide-slate-100">
          {order.items?.map((item: any) => (
            <div key={item.id} className="py-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full inline-block mb-1">
                    {item.type === 'CUSTOM' ? 'Rangkaian Kado Kustom' : 'Produk Siap Beli'}
                  </span>
                  <h3 className="font-bold text-base text-slate-900">{item.name_snapshot}</h3>
                  <p className="text-xs text-slate-500">
                    Jumlah: {item.qty} pcs • Harga Snapshot: {formatRupiah(item.unit_price_snapshot)}
                  </p>
                </div>
                <span className="font-bold text-base text-slate-900">
                  {formatRupiah(item.line_total)}
                </span>
              </div>

              {/* Sub-components */}
              {item.components && item.components.length > 0 && (
                <div className="mt-2 pl-4 border-l-2 border-rose-200 space-y-1 bg-slate-50/70 p-3 rounded-r-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Komponen & Bahan yang Harus Dirangkai:
                  </span>
                  {item.components.map((c: any) => (
                    <div key={c.id} className="flex justify-between text-xs text-slate-700">
                      <span>• {c.name_snapshot} <strong className="text-rose-600 font-bold ml-1">x{c.qty}</strong> ({c.kind})</span>
                      <span className="font-mono text-slate-500">{formatRupiah(c.line_total)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Pricing Totals */}
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <div className="w-64 space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-800">{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Ongkos Kirim:</span>
              <span className="font-semibold text-slate-800">{formatRupiah(order.shipping_fee)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Diskon Manual:</span>
                <span>-{formatRupiah(order.discount)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-extrabold text-slate-900">
              <span>Total Tagihan:</span>
              <span className="text-rose-600">{formatRupiah(order.total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Order Status History Timeline (PRD FR-11) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-400" />
          Riwayat Perubahan Status (Audit Trail)
        </h2>

        <div className="space-y-3">
          {order.status_history?.map((h: any) => (
            <div key={h.id} className="text-xs flex items-start gap-3">
              <span className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
              <div>
                <div className="font-semibold text-slate-800">
                  {h.from_status ? `${h.from_status} → ` : ''}
                  <span className="text-rose-600">{h.to_status}</span>
                  <span className="text-slate-400 font-normal ml-2">oleh {h.actor}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {new Date(h.created_at).toLocaleString('id-ID')}
                  {h.note && ` — "${h.note}"`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
