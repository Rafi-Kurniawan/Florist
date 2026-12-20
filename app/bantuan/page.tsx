import { MessageCircle, Clock, MapPin, HelpCircle } from 'lucide-react';
import { buildAdminWhatsappUrl } from '@/lib/whatsapp';
import { getAdminWhatsApp } from '@/lib/whatsapp-server';

export const revalidate = 60;

export default async function HelpPage() {
  const adminWhatsapp = await getAdminWhatsApp();
  const waHref = buildAdminWhatsappUrl(
    'Halo Admin Florist & Hampers, saya butuh bantuan terkait pemesanan buket.',
    adminWhatsapp
  );
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
          <HelpCircle className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Pusat Bantuan & Layanan Pelanggan
        </h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Ada pertanyaan seputar perakitan kado, jadwal kirim, atau pembayaran? Tim admin kami siap membantu Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 text-center">
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto">
            <MessageCircle className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-sm text-slate-900">WhatsApp Resmi</h2>
          <p className="text-xs text-slate-500">Respon cepat untuk konsultasi dan pertanyaan pesanan</p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block px-4 py-2 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
          >
            Chat WhatsApp
          </a>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 text-center">
          <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto">
            <Clock className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-sm text-slate-900">Jam Operasional</h2>
          <p className="text-xs text-slate-500">Senin – Minggu</p>
          <span className="text-xs font-bold text-slate-700 block">08:00 – 18:00 WIB</span>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 text-center">
          <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto">
            <MapPin className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-sm text-slate-900">Studio Workshop</h2>
          <p className="text-xs text-slate-500">Pengiriman langsung dari studio workshop perangkai kado profesional</p>
          <span className="text-xs font-semibold text-rose-600 block">Jadwal Kirim H+1</span>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
          Pertanyaan yang Sering Diajukan (FAQ)
        </h2>

        <div className="space-y-4 text-sm">
          <div>
            <h3 className="font-bold text-slate-800">Apakah saya bisa memilih isi buket sendiri?</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Tentu bisa! Gunakan fitur <strong>Perakit Kadomu</strong> untuk memilih jenis kado, ukuran, jumlah bunga mawar, baby breath, boneka wisuda, cokelat, pita, serta menuliskan kartu ucapan secara bebas.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-800">Bagaimana saya tahu tanggal kirim yang masih buka?</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Kalender saat checkout hanya akan mengizinkan tanggal yang masih memiliki kuota pesanan tersedia dan memenuhi batas minimal H+1.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-slate-800">Metode pembayaran apa saja yang diterima?</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Pembayaran online otomatis diproses lewat Midtrans Snap yang mendukung QRIS, GoPay, OVO, ShopeePay, Virtual Account BCA, Mandiri, BNI, BRI, serta kartu kredit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
