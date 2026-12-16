import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/pricing';
import { Sparkles, Calendar, ShieldCheck, ArrowRight } from 'lucide-react';
import HeroDecorations from '@/components/HeroDecorations';
import ScrollReveal from '@/components/ScrollReveal';

const MARQUEE_ITEMS = [
  '🌸 Bunga Segar Pilihan',
  '🎁 Rakit Buket & Hampers Custom',
  '📅 Kuota Kirim Harian Terjamin',
  '💌 Kartu Ucapan Personal',
  '✨ Harga Transparan Sejak Awal',
  '🎀 Pengemasan Estetik & Aman',
];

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
      <div>
        <section className="relative overflow-hidden bg-gradient-to-b from-rose-100/70 via-pink-50/40 to-transparent py-16 sm:py-24 border-b border-rose-100/50">
          {/* Subtle Bouquet Photo Background */}
          <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 overflow-hidden">
            <img
              src="/images/hero-bouquet-bg.jpg"
              alt=""
              className="w-full h-full object-cover object-center opacity-45 sm:opacity-55 animate-ken-burns"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-rose-50/60 via-white/45 to-rose-50/75" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.72)_0%,rgba(255,241,242,0.18)_65%,rgba(255,228,230,0.3)_100%)]" />
          </div>
          <HeroDecorations />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/85 backdrop-blur-xs border border-rose-200/90 text-rose-700 text-xs sm:text-sm font-semibold mb-6 shadow-sm animate-fade-up hover:scale-105 transition-transform">
              <Sparkles className="w-4 h-4 text-rose-500 animate-pulse" />
              Toko Kado, Buket &amp; Hampers Custom Terpercaya
            </div>

            <h1
              className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-slate-900 tracking-normal leading-[1.18] max-w-4xl mx-auto animate-fade-up"
              style={{ animationDelay: '100ms' }}
            >
              &ldquo;Rakit sendiri,{' '}
              <span className="italic bg-gradient-to-r from-rose-600 via-pink-500 to-rose-600 bg-[length:200%_auto] bg-clip-text text-transparent animate-gradient-x">
                harga jelas
              </span>
              , tiba tepat waktu.&rdquo;
            </h1>

            <p
              className="mt-5 text-base sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed animate-fade-up"
              style={{ animationDelay: '200ms' }}
            >
              Pilih hadiah siap beli atau tentukan sendiri jenis kado, isian bunga, boneka, cokelat, dan kartu ucapan tanpa tanya-jawab panjang lewat chat.
            </p>

            <div
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-up"
              style={{ animationDelay: '300ms' }}
            >
              <Link
                href="/rakit"
                className="btn-sheen animate-soft-halo group w-full sm:w-auto px-8 py-3.5 rounded-full text-base font-bold text-white bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 shadow-lg shadow-rose-500/25 hover:shadow-xl hover:shadow-rose-500/35 transition-all duration-300 hover:scale-105 active:scale-95 inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                Mulai Rakit Kadomu
              </Link>
              <Link
                href="/katalog"
                className="group w-full sm:w-auto px-8 py-3.5 rounded-full text-base font-semibold text-slate-700 bg-white/90 border border-slate-300 hover:bg-white hover:border-rose-300 hover:text-rose-600 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 active:scale-95 inline-flex items-center justify-center gap-2"
              >
                Jelajahi Produk Siap Beli
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-rose-500 group-hover:translate-x-1 transition-all" />
              </Link>
            </div>
          </div>
        </section>

        {/* Continuous Marquee Ribbon */}
        <div className="marquee-track relative overflow-hidden bg-gradient-to-r from-rose-600 via-pink-500 to-rose-600 text-white py-2.5 shadow-sm">
          <div className="flex w-max animate-marquee">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center shrink-0">
                {MARQUEE_ITEMS.map((item) => (
                  <span
                    key={`${dup}-${item}`}
                    className="mx-6 text-xs sm:text-sm font-medium tracking-wide whitespace-nowrap inline-flex items-center gap-2"
                  >
                    {item}
                    <span className="text-rose-200/70 ml-4">•</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Occasion Shortcuts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900">Temukan Hadiah Berdasarkan Acara</h2>
          <p className="text-sm text-slate-500 mt-1">Pilihan hadiah yang dirancang khusus untuk momen bahagiamu</p>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {occasions.map((occ, idx) => (
            <ScrollReveal key={occ.id} delay={idx * 90}>
              <Link
                href={`/katalog?acara=${occ.slug}`}
                className="card-shimmer group relative h-full p-6 rounded-2xl bg-white border border-rose-100 hover:border-rose-300 shadow-sm hover:shadow-xl hover:shadow-rose-500/15 hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <span className="text-3xl mb-3 inline-block transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6">
                    {occ.slug.includes('wisuda') ? '🎓' : occ.slug.includes('ulang') ? '🎂' : '🎁'}
                  </span>
                  <h3 className="text-lg font-bold text-slate-800 group-hover:text-rose-600 transition-colors">
                    {occ.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Koleksi buket dan kado pilihan terbaik untuk momen {occ.name.toLowerCase()}
                  </p>
                </div>
                <div className="mt-4 flex items-center text-xs font-semibold text-rose-600 group-hover:translate-x-1.5 transition-transform">
                  Lihat Semua Koleksi &rarr;
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Budget Range Shortcuts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="p-6 sm:p-8 rounded-2xl bg-rose-50/60 border border-rose-100">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Pilih Sesuai Bujet Kamu</h2>
                <p className="text-xs sm:text-sm text-slate-600">Harga pasti sejak awal, tanpa biaya tersembunyi</p>
              </div>
              <Link
                href="/rakit"
                className="text-xs sm:text-sm font-semibold text-rose-700 bg-white px-4 py-2 rounded-full border border-rose-200 hover:bg-rose-100 hover:scale-105 active:scale-95 transition-all"
              >
                Atur Bujet Mandiri Lewat Perakit &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {budgetRanges.map((br, idx) => (
                <ScrollReveal key={br.id} delay={idx * 70} direction="scale">
                  <Link
                    href={`/katalog?bujet=${encodeURIComponent(br.label)}`}
                    className="card-shimmer block p-3.5 rounded-xl bg-white text-center border border-rose-100/70 hover:border-rose-400 hover:bg-rose-50/40 hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-lg hover:shadow-rose-500/15 transition-all duration-300 shadow-xs"
                  >
                    <span className="text-xs text-slate-500 block">Rentang</span>
                    <span className="text-sm font-bold text-slate-800">{br.label}</span>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Featured Ready Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Produk Siap Beli Pilihan</h2>
            <p className="text-sm text-slate-500 mt-1">Bisa langsung dipesan dan dikirim sesuai jadwal</p>
          </div>
          <Link
            href="/katalog"
            className="group text-sm font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            Lihat Katalog Lengkap{' '}
            <span className="inline-block group-hover:translate-x-1 transition-transform">&rarr;</span>
          </Link>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map((p, idx) => (
            <ScrollReveal key={p.id} delay={(idx % 3) * 90}>
              <div className="card-shimmer group h-full bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-2xl hover:shadow-rose-500/15 hover:border-rose-200 hover:-translate-y-2 transition-all duration-300 flex flex-col">
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  {p.images && p.images[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-110 group-hover:rotate-[1deg] transition-transform duration-500 ease-out"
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
                    <span className="text-base font-extrabold text-rose-600 group-hover:scale-105 transition-transform origin-left">
                      {formatRupiah(p.price)}
                    </span>
                    <Link
                      href={`/produk/${p.slug}`}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-rose-600 hover:scale-105 active:scale-95 transition-all"
                    >
                      Beli &amp; Detail
                    </Link>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Value Propositions (PRD Section 1 & 2) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-8 rounded-3xl bg-gradient-to-br from-white to-rose-50/50 border border-rose-100 shadow-sm">
            <div className="group flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 animate-float group-hover:bg-rose-600 group-hover:text-white transition-colors duration-300">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Perakit Interaktif &amp; Jelas</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Pilih ukuran buket, jenis bunga segar, boneka, cokelat, dan pesan kartu ucapan dengan visual meteran kapasitas.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4">
              <div
                className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 animate-float group-hover:bg-rose-600 group-hover:text-white transition-colors duration-300"
                style={{ animationDelay: '0.7s' }}
              >
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Jadwal Kirim Terjamin</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Sistem kuota harian otomatis memastikan hadiahmu dirangkai teliti dan dikirim tepat waktu tanpa risiko over-capacity.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-4">
              <div
                className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 animate-float group-hover:bg-rose-600 group-hover:text-white transition-colors duration-300"
                style={{ animationDelay: '1.4s' }}
              >
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Harga Transparan &amp; Resmi</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Total harga terhitung otomatis per komponen dan zona pengiriman. Tidak ada biaya tiba-tiba setelah halaman checkout.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
