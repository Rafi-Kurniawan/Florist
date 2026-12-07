export default function ShippingPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="border-b border-rose-100 pb-4">
        <h1 className="text-3xl font-extrabold text-slate-900">Ketentuan Pengiriman & Kebijakan Substitusi</h1>
        <p className="text-xs text-slate-500 mt-1">Terakhir diperbarui: 24 November 2026</p>
      </div>

      <div className="prose prose-slate prose-sm max-w-none text-slate-700 space-y-4 leading-relaxed">
        <h2 className="text-base font-bold text-slate-900">1. Sistem Zona Pengiriman (D-05)</h2>
        <p>
          Tarif ongkos kirim dihitung berdasarkan zona layanan pengiriman:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Zona A:</strong> Radius dalam kota sampai 5 km — Rp10.000</li>
          <li><strong>Zona B:</strong> Sekitar kota radius 5–15 km — Rp20.000</li>
          <li><strong>Zona C:</strong> Luar wilayah kota &gt; 15 km — Rp35.000</li>
        </ul>

        <h2 className="text-base font-bold text-slate-900 mt-6">2. Kuota Harian & Waktu Pemesanan (D-06)</h2>
        <p>
          Untuk menjamin kesegaran bunga dan kualitas kerapian kado custom, setiap tanggal pengiriman memiliki <strong>kuota pesanan terbatas</strong>. Pemesanan kado minimal dilakukan <strong>H+1 (1 hari sebelum tanggal kirim)</strong>.
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-6">3. Kebijakan Substitusi Tanpa Rahasia (D-09)</h2>
        <p>
          Sistem kami <strong>tidak pernah melakukan penggantian isi secara diam-diam</strong>. Apabila ada jenis bunga tertentu yang mengalami gagal panen atau rusak setelah Anda membayar, admin toko akan secara jujur menghubungi Anda terlebih dahulu untuk menawarkan pilihan bunga sepadan atau opsi pengembalian dana selisih harga.
        </p>
      </div>
    </div>
  );
}
