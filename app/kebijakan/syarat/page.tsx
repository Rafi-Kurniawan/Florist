export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="border-b border-rose-100 pb-4">
        <h1 className="text-3xl font-extrabold text-slate-900">Syarat & Ketentuan Layanan</h1>
        <p className="text-xs text-slate-500 mt-1">Terakhir diperbarui: 24 November 2026</p>
      </div>

      <div className="prose prose-slate prose-sm max-w-none text-slate-700 space-y-4 leading-relaxed">
        <p>
          Dengan menggunakan situs web Florist & Hampers Studio dan melakukan transaksi pemesanan kado, Anda menyetujui seluruh ketentuan di bawah ini:
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-4">1. Akurasi Alamat dan Kontak Penerima</h2>
        <p>
          Pemesan bertanggung jawab penuh atas kebenaran alamat kirim dan nomor telepon penerima yang aktif. Kegagalan pengantaran akibat alamat tidak jelas atau nomor telepon penerima tidak dapat dihubungi kurir menjadi tanggung jawab pemesan.
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-4">2. Representasi Foto dan Hasil Alami</h2>
        <p>
          Foto pada katalog dan perakit kado adalah ilustrasi referensi. Karena setiap tangkai bunga merupakan produk alami, ukuran kuncup, gradasi warna kelopak, dan bentuk dapat memiliki variasi natural yang menjadikannya unik.
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-4">3. Jam Operasional dan Pengiriman</h2>
        <p>
          Pengantaran dilakukan setiap hari mulai pukul 09:00 hingga 17:00 WIB. Jam tiba spesifik menyesuaikan rute kurir dan kondisi lalu lintas.
        </p>
      </div>
    </div>
  );
}
