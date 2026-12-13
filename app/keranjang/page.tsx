'use client';

import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { formatRupiah } from '@/lib/pricing';
import { Trash2, ArrowRight, Sparkles, ShoppingBag, ArrowLeft, Heart, Pencil } from 'lucide-react';

export default function CartPage() {
  const { items, removeFromCart, updateQty, subtotal, loaded } = useCart();

  if (!loaded) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-sm text-slate-500">Memuat keranjang belanja...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto text-4xl shadow-inner">
          🛍️
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900">Keranjang Belanja Masih Kosong</h1>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Yuk pilih buket cantik siap beli atau mulai rakit hadiah custom impianmu sendiri!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/rakit"
            className="w-full sm:w-auto px-6 py-3 rounded-full text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md transition-all inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Rakit Kado Sendiri
          </Link>
          <Link
            href="/katalog"
            className="w-full sm:w-auto px-6 py-3 rounded-full text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-all inline-flex items-center justify-center gap-2"
          >
            Lihat Produk Siap Beli
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-rose-100 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Keranjang Belanja
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Periksa pilihan hadiah sebelum melanjutkan ke pengisian alamat dan pembayaran
          </p>
        </div>

        <Link
          href="/katalog"
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" />
          Tambah Item Lain
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Item List */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 relative"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                    {item.image ? (
                      <img src={item.image} alt="Item" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">
                        {item.type === 'CUSTOM' ? '🎁' : '🌸'}
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full inline-block mb-1">
                      {item.type === 'CUSTOM' ? 'Kado Rakitan Kustom' : 'Produk Siap Beli'}
                    </span>
                    <h3 className="font-bold text-base text-slate-900 leading-tight">
                      {item.type === 'CUSTOM' ? item.variantName : item.productName}
                    </h3>
                    {item.wrappingName && (
                      <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
                        Wrapping: {item.wrappingName}
                      </p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">
                      Harga Satuan: {formatRupiah(item.unitPrice)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  aria-label="Hapus item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Custom breakdown */}
              {item.type === 'CUSTOM' && item.components && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                  <span className="font-semibold text-slate-600 block">Rincian Komponen:</span>
                  <ul className="space-y-1 text-slate-500">
                    {item.components.map((c, i) => (
                      <li key={i} className="flex justify-between">
                        <span>• {c.name} x{c.qty}</span>
                        <span className="font-medium text-slate-700">{formatRupiah(c.unitPrice * c.qty)}</span>
                      </li>
                    ))}
                  </ul>

                  {item.cardMessage && (
                    <div className="pt-2 border-t border-slate-200/60 text-slate-600 italic">
                      <span className="font-semibold not-italic text-slate-700">Kartu: </span>
                      &ldquo;{item.cardMessage}&rdquo;
                    </div>
                  )}
                </div>
              )}

              {/* Ready Product Quantity Stepper */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                {item.type === 'READY' ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Jumlah:</span>
                    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                      <button
                        onClick={() => updateQty(item.id, item.qty - 1)}
                        className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 text-xs"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-slate-800">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => updateQty(item.id, item.qty + 1)}
                        className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 text-xs"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">1 paket kado</span>
                    <Link
                      href={`/rakit?edit=${encodeURIComponent(item.id)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Rakitan
                    </Link>
                  </div>
                )}

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Total Item</span>
                  <span className="text-base font-extrabold text-rose-600">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary & Checkout CTA */}
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5 sticky top-24">
            <h2 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Ringkasan Belanja
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({items.length} item)</span>
                <span className="font-semibold text-slate-900">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500 text-xs">
                <span>Ongkos Kirim</span>
                <span>Dihitung saat checkout</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between">
              <span className="font-bold text-slate-900 text-base">Total Sementara</span>
              <span className="text-xl font-black text-rose-600">{formatRupiah(subtotal)}</span>
            </div>

            <Link
              href="/checkout"
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 text-white shadow-md transition-all inline-flex items-center justify-center gap-2"
            >
              Lanjut ke Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>

            <p className="text-[11px] text-slate-400 text-center leading-relaxed">
              Stok produk dan slot tanggal pengiriman akan direservasi selama 60 menit saat pesanan dibuat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
