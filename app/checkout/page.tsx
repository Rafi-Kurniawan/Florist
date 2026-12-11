'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { formatRupiah } from '@/lib/pricing';
import { Calendar, MapPin, User, Phone, Mail, ShieldCheck, AlertCircle, Sparkles, Check, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Script from 'next/script';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, loaded } = useCart();

  // Form states
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [cardMessage, setCardMessage] = useState('');
  const cardPrefilledRef = useRef(false);
  const profilePrefilledRef = useRef(false);

  // API data
  const [zones, setZones] = useState<any[]>([]);
  const [deliveryData, setDeliveryData] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Midtrans snap client key
  const [clientKey, setClientKey] = useState('SB-Mid-client-EXAMPLE_KEY_TEST');

  useEffect(() => {
    async function loadCheckoutConfig() {
      try {
        const [zonesRes, deliveryRes] = await Promise.all([
          fetch('/api/zones'),
          fetch('/api/delivery-days'),
        ]);

        if (zonesRes.ok) {
          const zList = await zonesRes.json();
          const activeZones = zList.filter((z: any) => z.is_active);
          setZones(activeZones);
          if (activeZones.length > 0) {
            setZoneId(activeZones[0].id);
          }
        }

        if (deliveryRes.ok) {
          const dData = await deliveryRes.json();
          setDeliveryData(dData);
          if (dData.minDate) {
            setDeliveryDate(dData.minDate);
          }
        }
      } catch (err) {
        console.error('Failed to load checkout settings', err);
      } finally {
        setLoadingData(false);
      }
    }
    loadCheckoutConfig();
  }, []);

  useEffect(() => {
    if (loaded && !cardPrefilledRef.current) {
      cardPrefilledRef.current = true;
      const itemWithCard = items.find((i) => i.cardMessage?.trim());
      if (itemWithCard?.cardMessage) {
        setCardMessage(itemWithCard.cardMessage);
      }
    }
  }, [loaded, items]);

  useEffect(() => {
    if (profilePrefilledRef.current) return;
    profilePrefilledRef.current = true;

    async function verifyAuthAndPrefill() {
      try {
        const res = await fetch('/api/profile', { cache: 'no-store' });
        if (!res.ok) {
          router.replace('/masuk?next=/checkout');
          return;
        }
        const data = await res.json();
        const user = data?.user;
        if (!user) {
          router.replace('/masuk?next=/checkout');
          return;
        }

        if (user.name) setBuyerName((prev) => prev || user.name);
        if (user.phone) setBuyerPhone((prev) => prev || user.phone);
        if (user.email) setBuyerEmail((prev) => prev || user.email);
        if (user.address) setAddressLine((prev) => prev || user.address);
        setAuthChecked(true);
      } catch {
        router.replace('/masuk?next=/checkout');
      }
    }

    verifyAuthAndPrefill();
  }, [router]);

  const selectedZone = zones.find((z) => z.id === zoneId);
  const shippingFee = selectedZone ? selectedZone.fee : 0;
  const grandTotal = subtotal + shippingFee;

  // Handle submit order
  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (items.length === 0) {
      setErrorMessage('Keranjang belanja kosong');
      return;
    }

    if (!buyerName || !buyerPhone || !recipientName || !recipientPhone || !addressLine || !zoneId || !deliveryDate) {
      setErrorMessage('Mohon lengkapi seluruh kolom yang bertanda bintang (*)');
      return;
    }

    setSubmitting(true);

    try {
      // Map items for API
      const apiItems = items.map((item) => {
        if (item.type === 'CUSTOM') {
          return {
            type: 'CUSTOM' as const,
            variantId: item.variantId!,
            components: (item.components || []).map((c) => ({
              componentId: c.componentId,
              qty: c.qty,
            })),
          };
        } else {
          return {
            type: 'READY' as const,
            productId: item.productId!,
            qty: item.qty,
          };
        }
      });

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyer_name: buyerName.trim(),
          buyer_phone: buyerPhone.trim(),
          buyer_email: buyerEmail.trim() || undefined,
          recipient_name: recipientName.trim(),
          recipient_phone: recipientPhone.trim(),
          address_line: addressLine.trim(),
          zone_id: zoneId,
          delivery_notes: deliveryNotes.trim() || undefined,
          delivery_date: deliveryDate,
          card_message: cardMessage.trim() || undefined,
          items: apiItems,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/masuk?next=/checkout');
          return;
        }
        setErrorMessage(data.error || 'Terjadi kesalahan saat membuat pesanan');
        setSubmitting(false);
        return;
      }

      // Success order creation!
      clearCart();

      // Check if Midtrans Snap is loaded on window
      const snap = (window as any).snap;
      if (snap && data.snapToken && !data.snapToken.startsWith('snap-fallback')) {
        snap.pay(data.snapToken, {
          onSuccess: () => {
            router.push(`/pesanan/${data.orderCode}?t=${data.accessToken}`);
          },
          onPending: () => {
            router.push(`/pesanan/${data.orderCode}?t=${data.accessToken}`);
          },
          onError: () => {
            router.push(`/pesanan/${data.orderCode}?t=${data.accessToken}`);
          },
          onClose: () => {
            router.push(`/pesanan/${data.orderCode}?t=${data.accessToken}`);
          },
        });
      } else {
        // Direct redirect to order tracking page
        router.push(`/pesanan/${data.orderCode}?t=${data.accessToken}`);
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      setErrorMessage(err.message || 'Gagal memproses checkout pesanan');
      setSubmitting(false);
    }
  };

  if (!loaded || loadingData || !authChecked) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-3">
        <Sparkles className="w-8 h-8 text-rose-500 animate-spin mx-auto" />
        <p className="text-sm text-slate-500">Menyiapkan halaman checkout...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-800">Keranjang Kamu Masih Kosong</h1>
        <p className="text-xs text-slate-500">Pilih kado terlebih dahulu sebelum melakukan checkout.</p>
        <Link
          href="/katalog"
          className="inline-block px-5 py-2.5 rounded-full text-xs font-bold text-white bg-rose-600 hover:bg-rose-700"
        >
          Lihat Katalog Hadiah
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Include Midtrans Snap JS */}
      <Script
        src="https://app.sandbox.midtrans.com/snap/snap.js"
        data-client-key={clientKey}
        strategy="lazyOnload"
      />

      <div className="flex items-center justify-between border-b border-rose-100 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Checkout & Pengiriman
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Data penerima, tanggal kirim, dan pembayaran aman
          </p>
        </div>
        <Link
          href="/keranjang"
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" />
          Ubah Keranjang
        </Link>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <span className="font-bold block">Pemberitahuan Checkout</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      <form onSubmit={handlePay} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Form: Buyer, Recipient, Address, Delivery Date */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Data Pembeli */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <User className="w-4 h-4 text-rose-500" />
              1. Data Pemesan (Pembeli)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nama Pemesan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor WhatsApp/HP *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Contoh: 081234567890"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Email (Opsional, untuk konfirmasi otomatis)
                </label>
                <input
                  type="email"
                  placeholder="Contoh: pemesan@gmail.com"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Data Penerima & Alamat */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <MapPin className="w-4 h-4 text-rose-500" />
              2. Data Penerima & Alamat Kirim
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nama Penerima Kado *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Anisa Putri, S.Ked"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor HP Penerima *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Contoh: 081987654321"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Zona Pengiriman *
                </label>
                <select
                  required
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} — Tarif: {formatRupiah(z.fee)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Alamat Lengkap Pengiriman *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Nama jalan, nomor rumah/kantor, RT/RW, kelurahan, kecamatan, dan patokan lokasi"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Catatan untuk Kurir (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Titipkan di satpam jika tidak ada orang / pagar hitam"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Tanggal Pengiriman & Kartu */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Calendar className="w-4 h-4 text-rose-500" />
              3. Jadwal Kirim & Pesan Kartu Ucapan
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pilih Tanggal Pengiriman * (Minimal H+{deliveryData?.leadTimeDays || 1})
                </label>
                <input
                  type="date"
                  required
                  min={deliveryData?.minDate}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full sm:w-64 p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Kapasitas harian dibatasi agar kualitas rangkaian buket terjaga maksimal.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pesan Kartu Ucapan Keseluruhan (Opsional, Maks 200 Karakter)
                </label>
                <textarea
                  rows={3}
                  maxLength={200}
                  placeholder="Tulis ucapan yang akan dicetak di kartu kado..."
                  value={cardMessage}
                  onChange={(e) => setCardMessage(e.target.value)}
                  className="w-full p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <span className="text-[11px] text-slate-400 block text-right">
                  {cardMessage.length} / 200 karakter
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary & Submit Button */}
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5 sticky top-24">
            <h2 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Ringkasan Pembayaran
            </h2>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal Produk</span>
                <span className="font-semibold text-slate-800">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ongkos Kirim ({selectedZone?.name || 'Zona'})</span>
                <span className="font-semibold text-slate-800">{formatRupiah(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Diskon</span>
                <span>Rp0</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between">
              <div>
                <span className="font-bold text-slate-900 text-sm block">Total Tagihan</span>
                <span className="text-[10px] text-slate-400">Harga final tanpa biaya tambahan</span>
              </div>
              <span className="text-2xl font-black text-rose-600">{formatRupiah(grandTotal)}</span>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl font-bold text-sm bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 text-white shadow-md transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    Memproses Pesanan...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-5 h-5" />
                    Bayar Sekarang
                  </>
                )}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500 space-y-1.5">
              <div className="flex items-center gap-1 font-semibold text-slate-700">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Midtrans Snap Pembayaran Aman
              </div>
              <p>Mendukung QRIS, GoPay, OVO, ShopeePay, Virtual Account BCA, Mandiri, BNI, BRI, & Kartu Kredit.</p>
            </div>

            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              Dengan menekan &ldquo;Bayar Sekarang&rdquo;, Anda menyetujui ringkasan pesanan dan kebijakan toko.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
