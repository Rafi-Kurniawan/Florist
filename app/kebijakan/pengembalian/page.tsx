export default function ReturnPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="border-b border-rose-100 pb-4">
        <h1 className="text-3xl font-extrabold text-slate-900">Kebijakan Pengembalian Dana & Pembatalan</h1>
        <p className="text-xs text-slate-500 mt-1">Terakhir diperbarui: 24 November 2026</p>
      </div>

      <div className="prose prose-slate prose-sm max-w-none text-slate-700 space-y-4 leading-relaxed">
        <h2 className="text-base font-bold text-slate-900">1. Pembatalan Sebelum Pembayaran (Waiting Payment)</h2>
        <p>
          Pesanan yang belum dibayar akan tertahan (hold) selama <strong>60 menit</strong>. Jika pembayaran tidak diselesaikan dalam batas waktu tersebut, pesanan otomatis kedaluwarsa (EXPIRED) dan kuota stok serta slot tanggal akan dilepas kembali untuk umum tanpa dikenakan biaya apa pun.
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-6">2. Pembatalan Setelah Pembayaran Berhasil (D-10)</h2>
        <p>
          Karena buket bunga dan bingkisan kado custom dirangkai khusus dengan bahan segar yang mudah layu/berubah:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Pembeli tidak dapat membatalkan pesanan secara sepihak melalui situs web setelah pembayaran terkonfirmasi.</li>
          <li>Apabila terjadi keadaan darurat, pembeli dapat segera menghubungi WhatsApp Admin toko.</li>
          <li>Jika pesanan belum masuk tahap perakitan (status masih &ldquo;Pembayaran Diterima&rdquo;), pengembalian dana (refund) dapat disetujui atas diskresi admin dan diproses manual melalui gateway Midtrans.</li>
          <li>Pesanan yang sudah masuk tahap &ldquo;Sedang Dirangkai&rdquo; atau &ldquo;Dalam Pengiriman&rdquo; tidak dapat dibatalkan atau direfund.</li>
        </ul>

        <h2 className="text-base font-bold text-slate-900 mt-6">3. Kado Rusak saat Tiba</h2>
        <p>
          Apabila kado tiba dalam keadaan rusak parah akibat kelalaian kurir, pembeli wajib mengirimkan bukti video unboxing tanpa jeda dalam kurun waktu maksimal 2 jam setelah paket diterima untuk mendapatkan solusi penggantian atau kompensasi.
        </p>
      </div>
    </div>
  );
}
