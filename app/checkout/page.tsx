'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { formatRupiah } from '@/lib/pricing';
import {
  PAYMENT_METHODS,
  PaymentMethodCode,
  getPaymentMethodConfig,
} from '@/lib/payments/methods';
import {
  Calendar,
  MapPin,
  User,
  Phone,
  Mail,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Check,
  ArrowLeft,
  Wallet,
  Landmark,
  Banknote,
  CreditCard,
} from 'lucide-react';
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>('COD');
  const cardPrefilledRef = useRef(false);
  const profilePrefilledRef = useRef(false);

  const [sameAsBuyer, setSameAsBuyer] = useState(false);
  const errorBannerRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (sameAsBuyer) {
      setRecipientName(buyerName);
      setRecipientPhone(buyerPhone);
    }
  }, [sameAsBuyer, buyerName, buyerPhone]);

  useEffect(() => {
    if (errorMessage && errorBannerRef.current) {
      errorBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [errorMessage]);

  const selectedZone = zones.find((z) => z.id === zoneId);
  const shippingFee = selectedZone ? selectedZone.fee : 0;
  const grandTotal = subtotal + shippingFee;
  const selectedPayment = getPaymentMethodConfig(paymentMethod) || PAYMENT_METHODS[0];
  const bankMethods = PAYMENT_METHODS.filter((m) => m.provider === 'BANK_TRANSFER');
  const ewalletMethods = PAYMENT_METHODS.filter((m) => m.provider === 'E_WALLET');
  const codMethod = PAYMENT_METHODS.find((m) => m.code === 'COD')!;
  const midtransMethod = PAYMENT_METHODS.find((m) => m.code === 'MIDTRANS')!;

  const selectedDayRecord = deliveryData?.deliveryDays?.find((d: any) => d.date === deliveryDate);
  const dayCapacity = selectedDayRecord ? selectedDayRecord.capacity : (deliveryData?.defaultCapacity ?? 10);
  const dayBooked = selectedDayRecord ? selectedDayRecord.booked_count : 0;
  const isDayClosed = Boolean(selectedDayRecord?.is_closed);
  const dayRemaining = Math.max(0, dayCapacity - dayBooked);
  const isDayUnavailable = Boolean(deliveryDate && (isDayClosed || dayRemaining <= 0));

  const extractApiError = (data: any): string => {
    if (data?.details && typeof data.details === 'object') {
      const messages: string[] = [];
      for (const [key, val] of Object.entries(data.details)) {
        if (key === '_errors') continue;
        const errs = (val as any)?._errors;
        if (Array.isArray(errs) && errs.length > 0) {
          messages.push(errs[0]);
        }
      }
      if (messages.length > 0) {
        return `${data.error || 'Data pesanan tidak valid'}: ${messages.join(', ')}`;
      }
    }
    return data?.error || 'Terjadi kesalahan saat membuat pesanan';
  };

  // Handle submit order
  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (items.length === 0) {
      setErrorMessage('Keranjang belanja kosong');
      return;
    }

    if (!buyerName.trim() || !buyerPhone.trim() || !recipientName.trim() || !recipientPhone.trim() || !addressLine.trim() || !zoneId || !deliveryDate) {
      setErrorMessage('Mohon lengkapi seluruh kolom yang bertanda bintang (*)');
      return;
    }

    if (buyerPhone.trim().length < 8) {
      setErrorMessage('Nomor WhatsApp/HP pemesan minimal 8 digit');
      return;
    }

    if (recipientPhone.trim().length < 8) {
      setErrorMessage('Nomor HP penerima minimal 8 digit');
      return;
    }

    if (addressLine.trim().length < 5) {
      setErrorMessage('Alamat pengiriman terlalu singkat (minimal 5 karakter)');
      return;
    }

    if (isDayUnavailable) {
      setErrorMessage(
        isDayClosed
          ? 'Tanggal pengiriman yang dipilih sedang ditutup. Silakan pilih tanggal lain.'
          : 'Kuota pengiriman pada tanggal tersebut sudah penuh. Silakan pilih tanggal lain.'
      );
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
          payment_method: paymentMethod,
          items: apiItems,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/masuk?next=/checkout');
          return;
        }
        setErrorMessage(extractApiError(data));
        setSubmitting(false);
        return;
      }

      // Success order creation!
      clearCart();

      // Check if Midtrans Snap should be opened
      const snap = (window as any).snap;
      if (
        paymentMethod === 'MIDTRANS' &&
        snap &&
        data.snapToken &&
        !data.snapToken.startsWith('snap-fallback')
      ) {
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
        <div
          ref={errorBannerRef}
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2.5 shadow-xs"
        >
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-rose-500" />
                2. Data Penerima &amp; Alamat Kirim
              </h2>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none bg-rose-50/70 hover:bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-full transition-colors">
                <input
                  type="checkbox"
                  checked={sameAsBuyer}
                  onChange={(e) => setSameAsBuyer(e.target.checked)}
                  className="rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                />
                Samakan dengan data pemesan
              </label>
            </div>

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
                  onChange={(e) => {
                    setSameAsBuyer(false);
                    setRecipientName(e.target.value);
                  }}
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
                  onChange={(e) => {
                    setSameAsBuyer(false);
                    setRecipientPhone(e.target.value);
                  }}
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
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="date"
                    required
                    min={deliveryData?.minDate}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full sm:w-56 p-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />

                  {deliveryDate && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        isDayUnavailable
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {isDayClosed
                        ? 'Tanggal ini ditutup oleh toko'
                        : dayRemaining <= 0
                        ? 'Kuota tanggal ini penuh'
                        : `Tersedia: sisa ${dayRemaining} dari ${dayCapacity} slot`}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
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

          {/* Section 4: Metode Pembayaran */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Wallet className="w-4 h-4 text-rose-500" />
              4. Metode Pembayaran *
            </h2>

            {/* Group 1: COD */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                Bayar di Tempat (COD)
              </p>
              <button
                type="button"
                onClick={() => setPaymentMethod(codMethod.code)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  paymentMethod === codMethod.code
                    ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-100'
                    : 'border-slate-200 hover:border-rose-200 hover:bg-slate-50'
                }`}
              >
                <div>
                  <span className="font-bold text-sm text-slate-900 block">{codMethod.label}</span>
                  <span className="text-xs text-slate-500">{codMethod.description}</span>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === codMethod.code
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {paymentMethod === codMethod.code && <Check className="w-3 h-3" />}
                </span>
              </button>
            </div>

            {/* Group 2: Transfer Bank */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-blue-600" />
                Transfer Bank
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {bankMethods.map((method) => {
                  const active = paymentMethod === method.code;
                  return (
                    <button
                      key={method.code}
                      type="button"
                      onClick={() => setPaymentMethod(method.code)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        active
                          ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-100'
                          : 'border-slate-200 hover:border-rose-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-bold text-xs text-slate-900">{method.shortLabel}</span>
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          active ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-300'
                        }`}
                      >
                        {active && <Check className="w-2.5 h-2.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 3: E-Wallet & QRIS */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-violet-600" />
                QRIS &amp; E-Wallet
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ewalletMethods.map((method) => {
                  const active = paymentMethod === method.code;
                  return (
                    <button
                      key={method.code}
                      type="button"
                      onClick={() => setPaymentMethod(method.code)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        active
                          ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-100'
                          : 'border-slate-200 hover:border-rose-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-bold text-xs text-slate-900">{method.shortLabel}</span>
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          active ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-300'
                        }`}
                      >
                        {active && <Check className="w-2.5 h-2.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 4: Midtrans Online */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-600" />
                Pembayaran Online Otomatis
              </p>
              <button
                type="button"
                onClick={() => setPaymentMethod(midtransMethod.code)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  paymentMethod === midtransMethod.code
                    ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-100'
                    : 'border-slate-200 hover:border-rose-200 hover:bg-slate-50'
                }`}
              >
                <div>
                  <span className="font-bold text-sm text-slate-900 block">{midtransMethod.label}</span>
                  <span className="text-xs text-slate-500">{midtransMethod.description}</span>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === midtransMethod.code
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {paymentMethod === midtransMethod.code && <Check className="w-3 h-3" />}
                </span>
              </button>
            </div>

            {/* Detail info for selected method */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-800">Dipilih: {selectedPayment.label}</p>
              <p>{selectedPayment.description}</p>
              {selectedPayment.accountNumber && (
                <p className="text-[11px] text-slate-500">
                  Tujuan: <span className="font-mono font-semibold text-slate-700">{selectedPayment.accountNumber}</span> ({selectedPayment.accountName}) — rincian lengkap &amp; tombol salin tampil setelah pesanan dibuat.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Summary & Submit Button */}
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5 sticky top-24">
            <h2 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Ringkasan Pembayaran
            </h2>

            {/* Daftar Item Pesanan */}
            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1 border-b border-slate-100 pb-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {item.type === 'CUSTOM' ? item.variantName : item.productName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {item.qty}x{item.wrappingName ? ` • ${item.wrappingName}` : ''}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-700 shrink-0">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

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
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span>Metode Pembayaran</span>
                <span className="font-bold text-slate-800 text-right">{selectedPayment.shortLabel}</span>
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
                    {paymentMethod === 'COD'
                      ? 'Buat Pesanan (COD)'
                      : paymentMethod === 'MIDTRANS'
                      ? 'Bayar Sekarang'
                      : 'Buat Pesanan & Lihat Cara Bayar'}
                  </>
                )}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500 space-y-1.5">
              <div className="flex items-center gap-1 font-semibold text-slate-700">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                {selectedPayment.label}
              </div>
              <p>{selectedPayment.description}</p>
            </div>

            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
              Dengan melanjutkan pesanan, Anda menyetujui ringkasan pesanan dan kebijakan toko.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
