export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="border-b border-rose-100 pb-4">
        <h1 className="text-3xl font-extrabold text-slate-900">Kebijakan Privasi</h1>
        <p className="text-xs text-slate-500 mt-1">Terakhir diperbarui: 24 November 2026</p>
      </div>

      <div className="prose prose-slate prose-sm max-w-none text-slate-700 space-y-4 leading-relaxed">
        <p>
          Florist & Hampers Studio berkomitmen untuk melindungi data pribadi seluruh pengguna dan pelanggan kami sesuai dengan <strong>Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong> Republik Indonesia.
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-6">1. Data Pribadi yang Kami Kumpulkan</h2>
        <p>
          Kami hanya mengumpulkan data yang mutlak diperlukan untuk memproses dan mengirimkan pesanan kado, meliputi:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Data Pemesan:</strong> Nama lengkap, nomor telepon/WhatsApp, dan alamat email (opsional).</li>
          <li><strong>Data Penerima Kado:</strong> Nama penerima, nomor telepon penerima, dan alamat lengkap pengiriman.</li>
          <li><strong>Pesan Kartu Ucapan:</strong> Teks ucapan yang dicetak khusus atas permintaan pemesan.</li>
        </ul>

        <h2 className="text-base font-bold text-slate-900 mt-6">2. Keamanan Pembayaran</h2>
        <p>
          Data kartu kredit, rekening bank, atau dompet digital Anda tidak pernah disimpan di server kami. Seluruh transaksi pembayaran diproses melalui payment gateway berizin resmi Bank Indonesia (Midtrans).
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-6">3. Retensi dan Anonimisasi Data (Kebijakan D-12)</h2>
        <p>
          Sesuai standar retensi toko kami, data identitas pribadi pemesan dan penerima kado akan <strong>dianonimkan secara otomatis setelah 12 bulan</strong> sejak pesanan selesai (DONE) guna menjaga privasi pelanggan.
        </p>

        <h2 className="text-base font-bold text-slate-900 mt-6">4. Hak Anda</h2>
        <p>
          Anda berhak untuk mengonfirmasi, memperbarui, atau meminta penghapusan data pribadi dengan menghubungi admin layanan kami melalui WhatsApp resmi toko.
        </p>
      </div>
    </div>
  );
}
