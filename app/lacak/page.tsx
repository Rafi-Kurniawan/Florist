'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import OrderHistorySection from '@/components/OrderHistorySection';

export default function TrackOrderPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!code || !phoneLast4) {
      setError('Kode pesanan dan 4 digit terakhir nomor HP wajib diisi');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim(),
          phoneLast4: phoneLast4.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Pesanan tidak ditemukan');
        setLoading(false);
        return;
      }

      // Redirect ke halaman pesanan dengan token
      router.push(`/pesanan/${data.code}?t=${data.accessToken}`);
    } catch (err: any) {
      setError(err.message || 'Gagal mencari pesanan');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <OrderHistorySection
        hideIfUnauthenticated
        title="Riwayat Pesanan Akun Anda"
        subtitle="Langsung klik pesanan di bawah tanpa perlu mengetik kode pesanan."
      />

      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <Search className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Lacak Status Pesanan
          </h1>
          <p className="text-xs text-slate-500">
            Masukkan kode pesanan dan 4 digit terakhir nomor WhatsApp pembeli untuk melihat progres perakitan dan pengiriman.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleTrack} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Kode Pesanan *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: KD-261124-A7K2"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono uppercase tracking-wider"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                4 Digit Terakhir Nomor HP Pembeli *
              </label>
              <input
                type="text"
                required
                maxLength={4}
                placeholder="Contoh: 6789"
                value={phoneLast4}
                onChange={(e) => setPhoneLast4(e.target.value)}
                className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono tracking-widest text-center"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 rounded-xl font-bold text-sm bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Mencari Data...' : 'Cari Pesanan'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            Privasi data penerima terlindungi aman
          </div>
        </div>
      </div>
    </div>
  );
}
