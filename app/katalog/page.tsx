import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/pricing';
import { Sparkles, SlidersHorizontal, Check } from 'lucide-react';

interface CatalogPageProps {
  searchParams: {
    acara?: string;
    bujet?: string;
  };
}

export const revalidate = 60;

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const selectedOccasion = searchParams.acara || '';
  const selectedBudget = searchParams.bujet || '';

  const [occasions, budgetRanges] = await Promise.all([
    prisma.occasion.findMany({ where: { is_active: true }, orderBy: { sort_order: 'asc' } }),
    prisma.budgetRange.findMany({ where: { is_active: true }, orderBy: { sort_order: 'asc' } }),
  ]);

  // Bangun query filter untuk produk siap beli
  const where: any = { is_active: true };

  if (selectedOccasion) {
    where.occasions = {
      some: {
        occasion: {
          slug: selectedOccasion,
        },
      },
    };
  }

  if (selectedBudget) {
    const range = budgetRanges.find((b) => b.label === selectedBudget);
    if (range) {
      where.price = {
        gte: range.min_price,
        ...(range.max_price !== null ? { lte: range.max_price } : {}),
      };
    }
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      occasions: {
        include: { occasion: true },
      },
    },
    orderBy: { price: 'asc' },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-rose-100 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Katalog Produk Siap Beli</h1>
          <p className="text-sm text-slate-500 mt-1">
            Pilih hadiah istimewa siap kirim atau gunakan perakit untuk merangkai kombinasi kado sendiri.
          </p>
        </div>

        <Link
          href="/rakit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 shadow-md transition-transform hover:scale-105 shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          Rakit Sendiri Sesuai Bujet
        </Link>
      </div>

      {/* Filter Bar (PRD FR-01) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <SlidersHorizontal className="w-4 h-4 text-rose-500" />
          Filter Hadiah
        </div>

        {/* Filter Acara */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
            Kategori Acara:
          </span>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/katalog?${new URLSearchParams({
                ...(selectedBudget ? { bujet: selectedBudget } : {}),
              }).toString()}`}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                !selectedOccasion
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua Acara
            </Link>
            {occasions.map((occ) => {
              const isActive = selectedOccasion === occ.slug;
              const query = new URLSearchParams({
                acara: occ.slug,
                ...(selectedBudget ? { bujet: selectedBudget } : {}),
              }).toString();

              return (
                <Link
                  key={occ.id}
                  href={`/katalog?${query}`}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {occ.name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Filter Bujet */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
            Rentang Bujet:
          </span>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/katalog?${new URLSearchParams({
                ...(selectedOccasion ? { acara: selectedOccasion } : {}),
              }).toString()}`}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                !selectedBudget
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua Harga
            </Link>
            {budgetRanges.map((br) => {
              const isActive = selectedBudget === br.label;
              const query = new URLSearchParams({
                ...(selectedOccasion ? { acara: selectedOccasion } : {}),
                bujet: br.label,
              }).toString();

              return (
                <Link
                  key={br.id}
                  href={`/katalog?${query}`}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {br.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Product List */}
      <div>
        <div className="text-xs text-slate-500 mb-4 font-medium">
          Menampilkan <span className="font-bold text-slate-800">{products.length}</span> produk yang cocok
        </div>

        {products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
            <span className="text-4xl block mb-2">🎁</span>
            <h3 className="text-base font-bold text-slate-800">Tidak ada produk yang cocok dengan filter</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Coba reset filter atau kamu bisa merakit buket/kado kustom sendiri sesuai bujet yang diinginkan.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <Link
                href="/katalog"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Reset Filter
              </Link>
              <Link
                href="/rakit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
              >
                Rakit Sendiri
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <div
                key={p.id}
                className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  {p.images && p.images[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">🌸</div>
                  )}
                  {p.stock <= 5 && p.stock > 0 && (
                    <span className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                      Sisa {p.stock} pcs
                    </span>
                  )}
                  {p.stock === 0 && (
                    <span className="absolute top-3 left-3 bg-slate-800 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                      Stok Habis
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {p.occasions.map((po) => (
                        <span
                          key={po.id}
                          className="text-[10px] font-medium bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full"
                        >
                          {po.occasion.name}
                        </span>
                      ))}
                    </div>

                    <h3 className="font-bold text-slate-900 group-hover:text-rose-600 transition-colors line-clamp-1">
                      {p.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {p.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Harga Pas</span>
                      <span className="text-base font-extrabold text-rose-600">
                        {formatRupiah(p.price)}
                      </span>
                    </div>

                    <Link
                      href={`/produk/${p.slug}`}
                      className="text-xs font-semibold px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-rose-600 transition-colors"
                    >
                      Beli / Detail
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
