import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/pricing';
import { getUserSession } from '@/lib/user-auth';
import { Sparkles, SlidersHorizontal, Search, RotateCcw } from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';

interface CatalogPageProps {
  searchParams: {
    acara?: string;
    bujet?: string;
    q?: string;
    urut?: string;
  };
}

export const dynamic = 'force-dynamic';

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  let sessionUser = null;
  try {
    sessionUser = await getUserSession();
  } catch {
    sessionUser = null;
  }

  if (!sessionUser) {
    const qs = new URLSearchParams();
    if (searchParams.acara) qs.set('acara', searchParams.acara);
    if (searchParams.bujet) qs.set('bujet', searchParams.bujet);
    if (searchParams.q) qs.set('q', searchParams.q);
    if (searchParams.urut) qs.set('urut', searchParams.urut);
    const nextPath = qs.toString() ? `/katalog?${qs.toString()}` : '/katalog';
    redirect(`/masuk?next=${encodeURIComponent(nextPath)}`);
  }

  const selectedOccasion = searchParams.acara || '';
  const selectedBudget = searchParams.bujet || '';
  const searchQuery = (searchParams.q || '').trim();
  const selectedSort =
    searchParams.urut === 'termahal' || searchParams.urut === 'terbaru'
      ? searchParams.urut
      : 'termurah';

  const hasActiveFilter = Boolean(
    selectedOccasion || selectedBudget || searchQuery || selectedSort !== 'termurah'
  );

  const buildHref = (overrides: {
    acara?: string;
    bujet?: string;
    q?: string;
    urut?: string;
  }) => {
    const params = new URLSearchParams();
    const acaraVal = overrides.acara !== undefined ? overrides.acara : selectedOccasion;
    const bujetVal = overrides.bujet !== undefined ? overrides.bujet : selectedBudget;
    const qVal = overrides.q !== undefined ? overrides.q : searchQuery;
    const urutVal = overrides.urut !== undefined ? overrides.urut : selectedSort;

    if (acaraVal) params.set('acara', acaraVal);
    if (bujetVal) params.set('bujet', bujetVal);
    if (qVal) params.set('q', qVal);
    if (urutVal && urutVal !== 'termurah') params.set('urut', urutVal);

    const qs = params.toString();
    return qs ? `/katalog?${qs}` : '/katalog';
  };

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

  if (searchQuery) {
    where.OR = [
      { name: { contains: searchQuery, mode: 'insensitive' } },
      { description: { contains: searchQuery, mode: 'insensitive' } },
    ];
  }

  const orderBy =
    selectedSort === 'termahal'
      ? { price: 'desc' as const }
      : selectedSort === 'terbaru'
      ? { created_at: 'desc' as const }
      : { price: 'asc' as const };

  const products = await prisma.product.findMany({
    where,
    include: {
      occasions: {
        include: { occasion: true },
      },
    },
    orderBy,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-rose-100 pb-6 animate-fade-up">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Katalog Produk Siap Beli</h1>
          <p className="text-sm text-slate-500 mt-1">
            Pilih hadiah istimewa siap kirim atau gunakan perakit untuk merangkai kombinasi kado sendiri.
          </p>
        </div>

        <Link
          href="/rakit"
          className="btn-sheen group inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 shadow-md transition-all hover:scale-105 active:scale-95 shrink-0"
        >
          <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
          Rakit Sendiri Sesuai Bujet
        </Link>
      </div>

      {/* Filter Bar (PRD FR-01) */}
      <div
        className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <SlidersHorizontal className="w-4 h-4 text-rose-500" />
            Cari &amp; Filter Hadiah
          </div>

          {hasActiveFilter && (
            <Link
              href="/katalog"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-full transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Semua Filter
            </Link>
          )}
        </div>

        {/* Search & Sort Form */}
        <form action="/katalog" method="GET" className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {selectedOccasion && <input type="hidden" name="acara" value={selectedOccasion} />}
          {selectedBudget && <input type="hidden" name="bujet" value={selectedBudget} />}

          <div className="sm:col-span-7 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Cari nama produk, bunga, cokelat, atau hampers..."
              className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/60 focus:bg-white transition-colors"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              name="urut"
              defaultValue={selectedSort}
              aria-label="Urutkan produk"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white text-slate-700 font-medium"
            >
              <option value="termurah">Harga Termurah</option>
              <option value="termahal">Harga Termahal</option>
              <option value="terbaru">Produk Terbaru</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-rose-600 transition-colors shadow-xs"
            >
              Terapkan
            </button>
          </div>
        </form>

        {/* Filter Acara */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
            Kategori Acara:
          </span>
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildHref({ acara: '' })}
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

              return (
                <Link
                  key={occ.id}
                  href={buildHref({ acara: occ.slug })}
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
              href={buildHref({ bujet: '' })}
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

              return (
                <Link
                  key={br.id}
                  href={buildHref({ bujet: br.label })}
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
            {products.map((p, idx) => (
              <ScrollReveal key={p.id} delay={(idx % 6) * 70}>
                <div className="group h-full bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-xl hover:shadow-rose-500/10 hover:border-rose-200 hover:-translate-y-1.5 transition-all duration-300 flex flex-col">
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    {p.images && p.images[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">🌸</div>
                    )}
                    {p.stock <= 5 && p.stock > 0 && (
                      <span className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs animate-pulse">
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
                        className="text-xs font-semibold px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-rose-600 hover:scale-105 active:scale-95 transition-all"
                      >
                        Beli / Detail
                      </Link>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
