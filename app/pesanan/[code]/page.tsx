'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { formatRupiah } from '@/lib/pricing';
import { FULFILLMENT_LABELS, PAYMENT_LABELS } from '@/lib/orders';
import { getPaymentMethodConfig, getPaymentMethodLabel } from '@/lib/payments/methods';
import { buildAdminWhatsappUrl } from '@/lib/whatsapp';
import {
  CheckCircle2,
  Clock,
  Package,
  Truck,
  Check,
  Copy,
  MessageCircle,
  AlertCircle,
  Sparkles,
  MapPin,
  Calendar,
  Heart,
  ArrowRight,
  Wallet,
  Banknote,
} from 'lucide-react';
import Link from 'next/link';

function OrderStatusContent() {
  const params = useParams();
  const searchParams = useSearchParams();

  const code = (params?.code as string) || '';
  const token = searchParams.get('t') || '';
  const phone = searchParams.get('phone') || '';

  const [order, setOrder] = useState<any | null>(null);
  const [support, setSupport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  useEffect(() => {
    async function fetchOrder() {
      if (!code) return;
      try {
        const query = new URLSearchParams();
        if (token) query.set('t', token);
        if (phone) query.set('phone', phone);

        const res = await fetch(`/api/orders/${code}?${query.toString()}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Gagal memuat status pesanan');
          return;
        }

        setOrder(data.order);
        setSupport(data.support);
      } catch (err: any) {
        setError(err.message || 'Terjadi kesalahan');
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [code, token, phone]);

  const handleCopyCode = () => {
    if (!order) return;
    navigator.clipboard.writeText(order.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyAccount = (accountNumber: string) => {
    navigator.clipboard.writeText(accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  const handleCopyAmount = (amount: number) => {
    navigator.clipboard.writeText(String(amount));
    setCopiedAmount(true);
    setTimeout(() => setCopiedAmount(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-3">
        <Sparkles className="w-8 h-8 text-rose-500 animate-spin mx-auto" />
        <p className="text-sm text-slate-500">Memeriksa status pesanan...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 bg-rose-50 rounded-full flex items-center justify-center mx-auto text-rose-500 text-2xl">
          ⚠️
        </div>
        <h1 className="text-xl font-bold text-slate-900">Pesanan Tidak Ditemukan</h1>
        <p className="text-xs text-slate-500">{error || 'Periksa kembali kode pesanan atau tautan akses Anda.'}</p>
        <Link
          href="/lacak"
          className="inline-block px-5 py-2.5 rounded-full text-xs font-bold text-white bg-rose-600 hover:bg-rose-700"
        >
          Cari di Halaman Lacak
        </Link>
      </div>
    );
  }

  // Calculate fulfillment step index
  const fulfillmentSteps = [
    { key: 'WAITING_PAYMENT', label: 'Menunggu Bayar', icon: Clock },
    { key: 'NEW', label: 'Diterima', icon: CheckCircle2 },
    { key: 'PREPARING', label: 'Dirangkai', icon: Package },
    { key: 'SHIPPED', label: 'Dikirim', icon: Truck },
    { key: 'DONE', label: 'Selesai', icon: Check },
  ];

  const currentStepIdx = fulfillmentSteps.findIndex((s) => s.key === order.fulfillment_status);
  const isCancelled = order.fulfillment_status === 'CANCELLED';

  const paymentConfig = getPaymentMethodConfig(order.payment_method);
  const paymentMethodLabel = getPaymentMethodLabel(order.payment_method, order.payment_provider);
  const isCod = order.payment_method === 'COD' || order.payment_provider === 'COD';

  const itemSummary = Array.isArray(order.items) && order.items.length > 0
    ? order.items.map((item: any) => `${item.name_snapshot} (${item.qty}x)`).join(', ')
    : 'Buket / Kado Custom';
  const waUrl = buildAdminWhatsappUrl(
    `Halo Admin Florist & Hampers, saya ingin bertanya terkait pemesanan buket/kado saya.\nKode Pesanan: ${order.code}\nItem: ${itemSummary}\nTanggal Kirim: ${order.delivery_date}`,
    support?.admin_whatsapp
  );
  const waConfirmPaymentUrl = buildAdminWhatsappUrl(
    `Halo Admin Florist & Hampers, saya sudah melakukan pembayaran untuk pesanan buket/kado ${order.code}\nMetode: ${paymentMethodLabel}\nTotal: ${formatRupiah(order.total)}\nMohon bantuannya untuk verifikasi ya.`,
    support?.admin_whatsapp
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Order Code */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Status Pesanan
            </span>
            <div className="flex items-center gap-2 mt-1">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {order.code}
              </h1>
              <button
                onClick={handleCopyCode}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="Salin Kode Pesanan"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                order.payment_status === 'PAID'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : order.payment_status === 'PENDING'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {PAYMENT_LABELS[order.payment_status as keyof typeof PAYMENT_LABELS] || order.payment_status}
            </span>

            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
              {FULFILLMENT_LABELS[order.fulfillment_status as keyof typeof FULFILLMENT_LABELS] ||
                order.fulfillment_status}
            </span>

            {(order.payment_method || order.payment_provider) && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                {paymentMethodLabel}
              </span>
            )}
          </div>
        </div>

        {/* Needs attention warning */}
        {order.needs_attention && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <span className="font-bold block">Pesanan Memerlukan Perhatian Khusus</span>
              <span>{order.attention_reason || 'Admin toko akan segera menghubungi Anda melalui WhatsApp.'}</span>
            </div>
          </div>
        )}

        {/* Status Stepper */}
        {!isCancelled ? (
          <div className="pt-6 border-t border-slate-100">
            <div className="grid grid-cols-5 gap-2 text-center">
              {fulfillmentSteps.map((st, idx) => {
                const isPassed = currentStepIdx >= idx;
                const isCurrent = currentStepIdx === idx;
                const IconComponent = st.icon;

                return (
                  <div key={st.key} className="flex flex-col items-center space-y-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                        isCurrent
                          ? 'bg-rose-600 text-white ring-4 ring-rose-100 shadow-sm'
                          : isPassed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-[11px] font-semibold leading-tight ${
                        isCurrent
                          ? 'text-rose-600 font-bold'
                          : isPassed
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-100 text-slate-700 text-xs text-center font-medium">
            Pesanan ini telah dibatalkan.
          </div>
        )}
      </div>

      {/* Payment Instructions / COD Info */}
      {!isCancelled && order.payment_status === 'PENDING' && (
        isCod ? (
          <div className="bg-emerald-50/70 p-6 rounded-2xl border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Banknote className="w-5 h-5 text-emerald-600 shrink-0" />
              Pembayaran COD (Bayar di Tempat)
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Pesanan Anda sudah masuk antrean toko dan akan dipersiapkan untuk tanggal kirim{' '}
              <strong>{order.delivery_date}</strong>. Silakan siapkan uang tunai sebesar{' '}
              <strong>{formatRupiah(order.total)}</strong> saat kurir tiba di alamat tujuan.
            </p>
          </div>
        ) : (
          <div className="bg-white p-6 rounded-2xl border-2 border-rose-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 pb-3">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-rose-600" />
                <h2 className="font-bold text-base text-slate-900">
                  Instruksi Pembayaran — {paymentMethodLabel}
                </h2>
              </div>
              {order.expires_at && (
                <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                  Batas bayar: {new Date(order.expires_at).toLocaleString('id-ID')}
                </span>
              )}
            </div>

            {paymentConfig?.accountNumber && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Nomor Rekening / Tujuan
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-base text-slate-900">
                      {paymentConfig.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(paymentConfig.accountNumber!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedAccount ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                  {paymentConfig.accountName && (
                    <span className="text-[11px] text-slate-500 block">
                      a.n. <strong className="text-slate-700">{paymentConfig.accountName}</strong>
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Total yang Harus Dibayar
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-lg text-rose-600">
                      {formatRupiah(order.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyAmount(order.total)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedAmount ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500 block">
                    Cantumkan kode <strong>{order.code}</strong> di catatan transfer
                  </span>
                </div>
              </div>
            )}

            {paymentConfig?.instructions && paymentConfig.instructions.length > 0 && (
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
                {paymentConfig.instructions.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            )}

            <div className="pt-1">
              <Link
                href={waConfirmPaymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Konfirmasi Pembayaran via WhatsApp
              </Link>
            </div>
          </div>
        )
      )}

      {/* Recipient & Schedule Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-rose-500" />
            Tujuan Pengiriman
          </div>
          <h3 className="font-bold text-sm text-slate-900">{order.recipient_name}</h3>
          <p className="text-xs text-slate-500">{order.recipient_phone}</p>
          <p className="text-xs text-slate-700 leading-relaxed pt-1">{order.address_line}</p>
          <span className="inline-block text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md mt-1">
            {order.zone_name}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5 text-rose-500" />
            Jadwal Pengiriman
          </div>
          <h3 className="font-bold text-base text-slate-900">{order.delivery_date}</h3>
          <p className="text-xs text-slate-500">
            Dipersiapkan oleh perangkai florist pada pagi hari tanggal kirim
          </p>
          {order.delivery_notes && (
            <p className="text-xs text-slate-600 italic pt-1">
              Catatan: &ldquo;{order.delivery_notes}&rdquo;
            </p>
          )}
        </div>
      </div>

      {/* Card Message */}
      {order.card_message && (
        <div className="bg-amber-50/60 p-5 rounded-2xl border border-amber-200/80 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 uppercase tracking-wider">
            <Heart className="w-3.5 h-3.5 text-rose-500" />
            Pesan Kartu Ucapan
          </div>
          <p className="text-sm font-serif italic text-slate-800 leading-relaxed whitespace-pre-wrap">
            &ldquo;{order.card_message}&rdquo;
          </p>
        </div>
      )}

      {/* Items Breakdown */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-3">
          Rincian Kado yang Dipesan
        </h3>

        <div className="divide-y divide-slate-100">
          {order.items.map((item: any) => (
            <div key={item.id} className="py-3 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full inline-block mb-0.5">
                    {item.type === 'CUSTOM' ? 'Kado Custom' : 'Siap Beli'}
                  </span>
                  <h4 className="font-bold text-sm text-slate-900">{item.name_snapshot}</h4>
                  <span className="text-xs text-slate-400">
                    Jumlah: {item.qty} item • {formatRupiah(item.unit_price_snapshot)}
                  </span>
                </div>
                <span className="font-bold text-sm text-slate-800">
                  {formatRupiah(item.line_total)}
                </span>
              </div>

              {item.components && item.components.length > 0 && (
                <div className="pl-3 border-l-2 border-rose-100 text-xs text-slate-500 space-y-1">
                  {item.components.map((c: any) => (
                    <div key={c.id} className="flex justify-between">
                      <span>• {c.name_snapshot} x{c.qty}</span>
                      <span>{formatRupiah(c.line_total)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatRupiah(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Ongkos Kirim</span>
            <span>{formatRupiah(order.shipping_fee)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Diskon</span>
              <span>-{formatRupiah(order.discount)}</span>
            </div>
          )}
          <div className="pt-2 border-t border-slate-100 flex justify-between text-base font-extrabold text-slate-900">
            <span>Total Tagihan</span>
            <span className="text-rose-600">{formatRupiah(order.total)}</span>
          </div>
        </div>
      </div>

      {/* WhatsApp Help CTA (PRD D-04) */}
      <div className="text-center pt-2">
        <Link
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors shadow-xs"
        >
          <MessageCircle className="w-5 h-5 text-emerald-600" />
          Hubungi Admin via WhatsApp
        </Link>
      </div>
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Memuat status pesanan...</div>}>
      <OrderStatusContent />
    </Suspense>
  );
}
