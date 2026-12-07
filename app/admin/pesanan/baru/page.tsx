'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { formatRupiah } from '@/lib/pricing';
import { Plus, Trash2, ArrowLeft, Check, Sparkles, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function AdminNewManualOrderPage() {
  const router = useRouter();

  // Form states
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [cardMessage, setCardMessage] = useState('');
  const [discount, setDiscount] = useState(0);

  // Items in manual order
  const [orderItems, setOrderItems] = useState<any[]>([]);

  // Catalog data
  const [products, setProducts] = useState<any[]>([]);
  const [boxTypes, setBoxTypes] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Selected item to add
  const [selectedProdId, setSelectedProdId] = useState('');
  const [selectedProdQty, setSelectedProdQty] = useState(1);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, zonesRes] = await Promise.all([
          fetch('/api/catalog'),
          fetch('/api/admin/zones'),
        ]);

        if (catRes.ok) {
          const cat = await catRes.json();
          setProducts(cat.products || []);
          setBoxTypes(cat.boxTypes || []);
          if (cat.products && cat.products.length > 0) {
            setSelectedProdId(cat.products[0].id);
          }
        }

        if (zonesRes.ok) {
          const zList = await zonesRes.json();
          setZones(zList);
          if (zList.length > 0) {
            setZoneId(zList[0].id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingData(false);
      }
    }
    loadData();
  }, []);

  const handleAddReadyProduct = () => {
    const prod = products.find((p) => p.id === selectedProdId);
    if (!prod) return;

    setOrderItems((prev) => [
      ...prev,
      {
        type: 'READY',
        productId: prod.id,
        name: prod.name,
        price: prod.price,
        qty: selectedProdQty,
        lineTotal: prod.price * selectedProdQty,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems((prev) => prev.filter((_, i) => i !== index));
  };

  const selectedZone = zones.find((z) => z.id === zoneId);
  const shippingFee = selectedZone ? selectedZone.fee : 0;
  const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const total = Math.max(0, subtotal + shippingFee - Math.max(0, discount));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (orderItems.length === 0) {
      setError('Tambahkan minimal satu item ke pesanan');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/orders', {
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
          delivery_date: deliveryDate,
          delivery_notes: deliveryNotes.trim() || undefined,
          card_message: cardMessage.trim() || undefined,
          discount: Math.max(0, discount),
          items: orderItems,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal membuat pesanan manual');
        setSubmitting(false);
        return;
      }

      router.push(`/admin/pesanan/${data.id}`);
    } catch (err: any) {
      setError(err.message || 'Gagal mengirim pesanan');
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <div className="py-20 text-center">
        <p className="text-xs text-slate-500">Menyiapkan formulir pesanan manual...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/pesanan"
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Buat Pesanan Manual (Admin)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Gunakan untuk pesanan langsung via WhatsApp / chat dengan diskon manual khusus.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Recipient & Buyer info */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            1. Data Pemesan & Penerima
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nama Pemesan *</label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">HP / WA Pemesan *</label>
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nama Penerima *</label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">HP Penerima *</label>
              <input
                type="tel"
                required
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Alamat Lengkap *</label>
              <textarea
                required
                rows={2}
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
        </div>

        {/* Schedule & Zone */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            2. Jadwal & Zona Pengiriman
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Zona Pengiriman *</label>
              <select
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} ({formatRupiah(z.fee)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Tanggal Kirim *</label>
              <input
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Kartu Ucapan (Opsional)</label>
              <textarea
                rows={2}
                maxLength={200}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder="Pesan yang akan dicetak di kartu..."
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
        </div>

        {/* Product Selection */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            3. Pilih Item Pesanan
          </h2>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <select
              value={selectedProdId}
              onChange={(e) => setSelectedProdId(e.target.value)}
              className="flex-1 p-2.5 text-xs rounded-lg border border-slate-200 bg-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatRupiah(p.price)} (Stok: {p.stock})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={selectedProdQty}
                onChange={(e) => setSelectedProdQty(parseInt(e.target.value, 10) || 1)}
                className="w-20 p-2 text-xs rounded-lg border border-slate-200 text-center"
              />
              <button
                type="button"
                onClick={handleAddReadyProduct}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
              >
                + Tambah
              </button>
            </div>
          </div>

          {/* Items Table */}
          {orderItems.length > 0 && (
            <div className="border border-slate-100 rounded-xl overflow-hidden mt-4">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-semibold">
                  <tr>
                    <th className="p-3">Item</th>
                    <th className="p-3">Harga</th>
                    <th className="p-3">Qty</th>
                    <th className="p-3">Total</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orderItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-semibold text-slate-800">{item.name}</td>
                      <td className="p-3 text-slate-600">{formatRupiah(item.price)}</td>
                      <td className="p-3 font-mono">{item.qty}</td>
                      <td className="p-3 font-bold text-slate-900">{formatRupiah(item.lineTotal)}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Totals & Manual Discount */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            4. Diskon & Total Akhir
          </h2>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
            <div className="w-full sm:w-64">
              <label className="font-semibold text-slate-700 block mb-1">
                Diskon Manual Toko (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(parseInt(e.target.value, 10) || 0)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>

            <div className="w-full sm:w-64 space-y-1.5 text-right">
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal:</span>
                <span className="font-bold text-slate-800">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ongkos Kirim:</span>
                <span className="font-bold text-slate-800">{formatRupiah(shippingFee)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Diskon:</span>
                  <span>-{formatRupiah(discount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 flex justify-between text-base font-black text-rose-600">
                <span>Total Akhir:</span>
                <span>{formatRupiah(total)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? 'Menyimpan Pesanan...' : 'Buat Pesanan & Tandai Lunas (PAID)'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
