import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-auto bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand & Slogan */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center text-white text-base">
                <span className="inline-block animate-wiggle">🌸</span>
              </span>
              <span className="font-serif font-bold text-lg text-white tracking-tight">
                Florist &amp; Hampers Studio
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              &ldquo;Rakit sendiri, harga jelas, tiba tepat waktu.&rdquo; Solusi praktis pesan buket, kado custom, dan hampers eksklusif tanpa ribet chat panjang.
            </p>
            <p className="text-xs text-rose-400 font-medium">
              Jam Layanan: 08:00 – 18:00 WIB
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Jelajahi
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/katalog" className="inline-block hover:text-rose-400 hover:translate-x-1 transition-all">
                  Katalog Siap Beli
                </Link>
              </li>
              <li>
                <Link href="/rakit" className="inline-block hover:text-rose-400 hover:translate-x-1 transition-all">
                  Perakit Kado Custom
                </Link>
              </li>
              <li>
                <Link href="/pesanan" className="inline-block hover:text-rose-400 hover:translate-x-1 transition-all">
                  Riwayat Pesanan
                </Link>
              </li>
              <li>
                <Link href="/lacak" className="inline-block hover:text-rose-400 hover:translate-x-1 transition-all">
                  Lacak Pesanan
                </Link>
              </li>
              <li>
                <Link href="/bantuan" className="inline-block hover:text-rose-400 hover:translate-x-1 transition-all">
                  Pusat Bantuan &amp; Kontak
                </Link>
              </li>
            </ul>
          </div>

          {/* Delivery & Assurance */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Zona Pengiriman
            </h3>
            <p className="text-xs text-slate-400 mb-2 leading-relaxed">
              Pengiriman terjadwal dengan kuota harian terjamin. Pesanan minimal H+1.
            </p>
            <ul className="space-y-1 text-xs text-slate-300">
              <li>• Zona A: Radius 5 km (Rp10.000)</li>
              <li>• Zona B: Radius 5–15 km (Rp20.000)</li>
              <li>• Zona C: Luar Wilayah &gt;15 km (Rp35.000)</li>
            </ul>
          </div>

          {/* Policies & Legal */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Kebijakan Toko
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/kebijakan/pengembalian" className="hover:text-rose-400 transition-colors">
                  Kebijakan Pengembalian & Refund
                </Link>
              </li>
              <li>
                <Link href="/kebijakan/pengiriman" className="hover:text-rose-400 transition-colors">
                  Ketentuan Pengiriman & Substitusi
                </Link>
              </li>
              <li>
                <Link href="/kebijakan/privasi" className="hover:text-rose-400 transition-colors">
                  Kebijakan Privasi (PDP)
                </Link>
              </li>
              <li>
                <Link href="/kebijakan/syarat" className="hover:text-rose-400 transition-colors">
                  Syarat & Ketentuan Layanan
                </Link>
              </li>
              <li className="pt-2">
                <Link href="/admin/login" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                  Portal Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} Florist & Hampers Studio. Seluruh hak cipta dilindungi.</p>
          <p>Dibuat untuk kemudahan pemesanan kado dan buket istimewa.</p>
        </div>
      </div>
    </footer>
  );
}
