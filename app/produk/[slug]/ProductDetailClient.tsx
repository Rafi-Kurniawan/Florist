'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { formatRupiah } from '@/lib/pricing';
import { ShoppingBag, ArrowLeft, Check, Sparkles, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function ProductDetailClient({ product }: { product: any }) {
  const router = useRouter();
  const { addToCart } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const isOutOfStock = product.stock <= 0;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart({
      type: 'READY',
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      qty,
      lineTotal: product.price * qty,
      image: product.images?.[0],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    handleAddToCart();
    router.push('/keranjang');
  };

  return (
    <div className="space-y-6">
      <Link
        href="/katalog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Katalog
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm">
        {/* Product Image Gallery */}
        <div className="space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 relative">
            {product.images && product.images[0] ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl">🌸</div>
            )}
          </div>
        </div>

        {/* Product Info & Actions */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {product.occasions.map((po: any) => (
                <span
                  key={po.id}
                  className="text-xs font-semibold bg-rose-50 text-rose-600 px-2.5 py-1 rounded-full"
                >
                  {po.occasion.name}
                </span>
              ))}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-black text-rose-600">
                {formatRupiah(product.price)}
              </span>
              <span className="text-xs text-slate-400">Harga final per item</span>
            </div>

            <div className="pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Deskripsi</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* Stock indicator */}
            <div className="pt-2">
              {isOutOfStock ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-lg">
                  <AlertCircle className="w-4 h-4" />
                  Stok Habis Sementara
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Stok Tersedia ({product.stock} tersisa)
                </div>
              )}
            </div>
          </div>

          {/* Quantity and Actions */}
          <div className="space-y-4 pt-6 border-t border-slate-100">
            {!isOutOfStock && (
              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold text-slate-700">Jumlah:</span>
                <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    disabled={qty <= 1}
                    className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-200 disabled:opacity-40"
                  >
                    -
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-slate-800">{qty}</span>
                  <button
                    onClick={() => setQty(Math.min(product.stock, qty + 1))}
                    disabled={qty >= product.stock}
                    className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-200 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="flex-1 py-3 px-5 rounded-xl font-bold text-sm bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 hover:border-rose-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2"
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    Berhasil Ditambahkan!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    Tambah ke Keranjang
                  </>
                )}
              </button>

              <button
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="flex-1 py-3 px-5 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md inline-flex items-center justify-center gap-2"
              >
                Beli Sekarang
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center italic">
              * Hasil rangkaian asli dapat sedikit berbeda dari foto representatif sesuai ketersediaan bahan alami segar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
