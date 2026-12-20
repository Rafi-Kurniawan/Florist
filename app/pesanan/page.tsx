import Link from 'next/link';
import { getUserSession, AuthenticatedUser } from '@/lib/user-auth';
import OrderHistorySection from '@/components/OrderHistorySection';
import { ClipboardList, Gift, Sparkles, Search, LogIn } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function OrderHistoryPage() {
  let user: AuthenticatedUser | null = null;
  let configError: string | null = null;

  try {
    user = await getUserSession();
  } catch (error: unknown) {
    configError =
      error instanceof Error ? error.message : 'Konfigurasi sesi pengguna belum siap.';
  }

  return (
    <div className="min-h-[calc(100vh-140px)] bg-gradient-to-b from-rose-50/60 via-pink-50/15 to-transparent">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-rose-100/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Riwayat Pesanan Saya
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {user
                  ? `Menampilkan seluruh pesanan untuk akun ${user.name} (${user.email}).`
                  : 'Pantau status pembayaran, perakitan, dan pengiriman pesanan buket Anda.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/rakit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Rakit Buket
            </Link>
            <Link
              href="/katalog"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Gift className="w-3.5 h-3.5 text-rose-500" />
              Katalog
            </Link>
          </div>
        </div>

        {configError ? (
          <div className="bg-white p-6 rounded-3xl border border-rose-200 text-center space-y-2">
            <h2 className="text-base font-bold text-slate-900">Konfigurasi Server Belum Lengkap</h2>
            <p className="text-xs text-rose-600">{configError}</p>
          </div>
        ) : !user ? (
          <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-xs text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <LogIn className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">Masuk untuk Melihat Riwayat Pesanan</h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Silakan masuk ke akun Anda agar semua pesanan yang pernah dibuat langsung muncul di sini.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/masuk?next=/pesanan"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Masuk ke Akun
              </Link>
              <Link
                href="/lacak"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Search className="w-4 h-4 text-rose-500" />
                Lacak dengan Kode Pesanan
              </Link>
            </div>
          </div>
        ) : (
          <OrderHistorySection
            title="Daftar Pesanan Anda"
            subtitle="Klik Lihat Detail pada pesanan untuk melihat status pembayaran, progres perakitan, atau menghubungi admin."
          />
        )}
      </div>
    </div>
  );
}
