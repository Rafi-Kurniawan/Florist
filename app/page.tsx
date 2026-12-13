import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/pricing';
import { Sparkles, Calendar, ShieldCheck, HeartHandshake, ArrowRight, Star } from 'lucide-react';

export const revalidate = 60; // revalidate every 1 min

export default async function HomePage() {
  const [occasions, budgetRanges, featuredProducts] = await Promise.all([
    prisma.occasion.findMany({
      where: { is_active: true },
      orderBy: { sort_order: 'asc' },
    }),
    prisma.budgetRange.findMany({
      where: { is_active: true },
      orderBy: { sort_order: 'asc' },
    }),
    prisma.product.findMany({
      where: { is_active: true },
      take: 6,
      orderBy: { created_at: 'desc' },
      include: {
        occasions: {
          include: { occasion: true },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-rose-100/60 via-pink-50/40 to-transparent py-16 sm:py-24 border-b border-rose-100/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-100/80 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold mb-6 shadow-sm">
            <Sparkles className="w-4 h-4 text-rose-500 animate-pulse" />
            Toko Kado, Buket & Hampers Custom Terpercaya
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight sm:leading-none max-w-4xl mx-auto">
            &ldquo;Rakit sendiri, <span className="text-rose-600">harga jelas</span>, tiba tepat waktu.&rdquo;
          </h1>

          <p className="mt-5 text-base sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Pilih hadiah siap beli atau tentukan sendiri jenis kado, isian bunga, boneka, cokelat, dan kartu ucapan tanpa tanya-jawab panjang lewat chat.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/rakit"
              className="w-full sm:w-auto px-8 py-3.5 rounded-full text-base font-bold text-white bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 shadow-lg shadow-rose-500/25 transition-all hover:scale-105 inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              Mulai Rakit Kadomu
            </Link>
            <Link
              href="/katalog"
              className="w-full sm:w-auto px-8 py-3.5 rounded-full text-base font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 shadow-sm transition-all inline-flex items-center justify-center gap-2"
            >
              Jelajahi Produk Siap Beli
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </section>

      {/* Occasion Shortcuts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900">Temukan Hadiah Berdasarkan Acara</h2>
          <p className="text-sm text-slate-500 mt-1">Pilihan hadiah yang dirancang khusus untuk momen bahagiamu</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {occasions.map((occ) => (
            <Link
              key={occ.id}
              href={`/katalog?acara=${occ.slug}`}
              className="group relative p-6 rounded-2xl bg-white border border-rose-100 hover:border-rose-300 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <span className="text-3xl mb-3 block">
                  {occ.slug.includes('wisuda') ? '🎓' : occ.slug.includes('ulang') ? '🎂' : '🎁'}
                </span>
                <h3 className="text-lg font-bold text-slate-800 group-hover:text-rose-600 transition-colors">
                  {occ.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Koleksi buket dan kado pilihan terbaik untuk momen {occ.name.toLowerCase()}
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-semibold text-rose-600 group-hover:translate-x-1 transition-transform">
                Lihat Semua Koleksi &rarr;
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Budget Range Shortcuts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-8 rounded-2xl bg-rose-50/60 border border-rose-100">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Pilih Sesuai Bujet Kamu</h2>
              <p className="text-xs sm:text-sm text-slate-600">Harga pasti sejak awal, tanpa biaya tersembunyi</p>
            </div>
            <Link
              href="/rakit"
              className="text-xs sm:text-sm font-semibold text-rose-700 bg-white px-4 py-2 rounded-full border border-rose-200 hover:bg-rose-100 transition-colors"
            >
              Atur Bujet Mandiri Lewat Perakit &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {budgetRanges.map((br) => (
              <Link
                key={br.id}
                href={`/katalog?bujet=${encodeURIComponent(br.label)}`}
                className="p-3.5 rounded-xl bg-white text-center border border-rose-100/70 hover:border-rose-400 hover:bg-rose-50/30 transition-all shadow-xs"
              >
                <span className="text-xs text-slate-500 block">Rentang</span>
                <span className="text-sm font-bold text-slate-800">{br.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Ready Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Produk Siap Beli Pilihan</h2>
            <p className="text-sm text-slate-500 mt-1">Bisa langsung dipesan dan dikirim sesuai jadwal</p>
          </div>
          <Link
            href="/katalog"
            className="text-sm font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            Lihat Katalog Lengkap &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map((p) => (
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
                    Habis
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
                  <span className="text-base font-extrabold text-rose-600">
                    {formatRupiah(p.price)}
                  </span>
                  <Link
                    href={`/produk/${p.slug}`}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-rose-600 transition-colors"
                  >
                    Beli & Detail
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Value Propositions (PRD Section 1 & 2) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-8 rounded-3xl bg-gradient-to-br from-white to-rose-50/50 border border-rose-100 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Perakit Interaktif & Jelas</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Pilih ukuran buket, jenis bunga segar, boneka, cokelat, dan pesan kartu ucapan dengan visual meteran kapasitas.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Jadwal Kirim Terjamin</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Sistem kuota harian otomatis memastikan hadiahmu dirangkai teliti dan dikirim tepat waktu tanpa risiko over-capacity.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Harga Transparan & Resmi</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Total harga terhitung otomatis per komponen dan zona pengiriman. Tidak ada biaya tiba-tiba setelah halaman checkout.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
