'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  LogIn,
  Mail,
  Lock,
  AlertCircle,
  Sparkles,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';

function getSafeRedirect(target: string | null): string {
  if (!target) return '/profil';
  if (target.startsWith('/') && !target.startsWith('//')) {
    return target;
  }
  return '/profil';
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = getSafeRedirect(searchParams.get('next'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Email atau password salah');
        setLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('florist-auth-change'));
      }
      router.push(redirectTarget);
      router.refresh();
    } catch {
      setError('Terjadi kesalahan jaringan. Silakan coba lagi.');
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-140px)] bg-gradient-to-b from-rose-50/70 via-pink-50/20 to-transparent py-12 sm:py-16 px-4">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-rose-200/40 blur-3xl animate-blob" />
        <div
          className="absolute bottom-10 -right-16 w-72 h-72 rounded-full bg-pink-200/40 blur-3xl animate-blob"
          style={{ animationDelay: '3s' }}
        />
      </div>
      <div className="relative z-10 max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2 animate-fade-up">
          <div className="w-14 h-14 bg-gradient-to-tr from-rose-600 to-pink-500 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-rose-200 animate-float">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Masuk ke Akun Anda
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola profil dan lihat riwayat pesanan kado Anda di satu tempat.
          </p>
        </div>

        <div
          className="bg-white/95 backdrop-blur-sm p-6 sm:p-8 rounded-3xl border border-rose-100/80 shadow-lg shadow-rose-950/5 space-y-5 animate-fade-up"
          style={{ animationDelay: '120ms' }}
        >
          {redirectTarget !== '/profil' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
              {redirectTarget.startsWith('/rakit')
                ? 'Silakan masuk atau daftar akun terlebih dahulu sebelum merakit kado custom.'
                : redirectTarget.startsWith('/katalog') || redirectTarget.startsWith('/produk')
                ? 'Silakan masuk atau daftar akun terlebih dahulu sebelum memilih produk.'
                : redirectTarget.startsWith('/keranjang')
                ? 'Silakan masuk terlebih dahulu untuk melihat keranjang belanja Anda.'
                : 'Silakan masuk terlebih dahulu untuk melanjutkan checkout. Item di keranjang belanja Anda tetap tersimpan.'}
            </div>
          )}

          {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs font-semibold text-slate-700 block mb-1">
              Email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="contoh@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="text-xs font-semibold text-slate-700 block mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                maxLength={72}
                autoComplete="current-password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 rounded-xl font-bold text-sm bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 text-white shadow-md transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                Memverifikasi...
              </>
            ) : (
              <>
                Masuk
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          Belum punya akun?{' '}
          <Link
            href={
              redirectTarget !== '/profil'
                ? `/daftar?next=${encodeURIComponent(redirectTarget)}`
                : '/daftar'
            }
            className="font-bold text-rose-600 hover:text-rose-700 hover:underline"
          >
            Daftar sekarang
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-16 text-center text-xs text-slate-400">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
