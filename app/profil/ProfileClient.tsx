'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Eye,
  EyeOff,
  Save,
} from 'lucide-react';

export interface ClientUserProfile {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  address: string | null;
  createdAt: string;
}

export default function ProfileClient({
  initialUser,
  children,
}: {
  initialUser: ClientUserProfile;
  children?: React.ReactNode;
}) {
  const router = useRouter();

  // State edit profil
  const [name, setName] = useState(initialUser.name);
  const [phone, setPhone] = useState(initialUser.phone || '');
  const [address, setAddress] = useState(initialUser.address || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // State ganti password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // State logout
  const [loggingOut, setLoggingOut] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setSavingProfile(true);

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || 'Gagal menyimpan perubahan profil.');
        setSavingProfile(false);
        return;
      }

      setName(data.user.name);
      setPhone(data.user.phone || '');
      setAddress(data.user.address || '');
      setProfileSuccess('Profil berhasil diperbarui.');
      router.refresh();
    } catch {
      setProfileError('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 8) {
      setPasswordError('Password baru minimal 8 karakter.');
      return;
    }

    if (newPassword.length > 72) {
      setPasswordError('Password baru maksimal 72 karakter.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.error || 'Gagal mengganti password.');
        setSavingPassword(false);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordSuccess('Password berhasil diperbarui.');
    } catch {
      setPasswordError('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('florist-auth-change'));
      }
      router.push('/masuk');
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  const joinedDateText = new Date(initialUser.createdAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-[calc(100vh-140px)] bg-gradient-to-b from-rose-50/60 via-pink-50/15 to-transparent">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header Profil */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-rose-100/80 shadow-md shadow-rose-950/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-400 text-white flex items-center justify-center text-xl font-extrabold shadow-sm shrink-0">
            {name.trim().charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">{initialUser.email}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Bergabung sejak {joinedDateText}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
        >
          <LogOut className="w-4 h-4" />
          {loggingOut ? 'Keluar...' : 'Keluar'}
        </button>
      </div>

      {/* Riwayat Pesanan tampil langsung di atas agar mudah ditemukan */}
      {children}

      {/* Form Edit Profil & Ganti Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Edit Profil */}
        <section className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-rose-500" />
              Informasi Profil
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbarui nama, nomor telepon, dan alamat utama Anda.
            </p>
          </div>

          {profileError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{profileError}</span>
            </div>
          )}

          {profileSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{profileSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={initialUser.email}
                  disabled
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-name" className="text-xs font-semibold text-slate-700 block mb-1">
                Nama Lengkap *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-phone" className="text-xs font-semibold text-slate-700 block mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength={30}
                  placeholder="Contoh: 081234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-address" className="text-xs font-semibold text-slate-700 block mb-1">
                Alamat Lengkap
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <textarea
                  id="profile-address"
                  rows={3}
                  maxLength={500}
                  placeholder="Nama jalan, nomor rumah, kelurahan, kecamatan"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 px-5 rounded-xl font-bold text-sm bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {savingProfile ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan Perubahan
                </>
              )}
            </button>
          </form>
        </section>

        {/* Ganti Password */}
        <section className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-500" />
                Ganti Password
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Masukkan password lama Anda untuk mengganti dengan yang baru.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              aria-label={showPasswords ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {passwordError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{passwordError}</span>
            </div>
          )}

          {passwordSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Password Lama *
              </label>
              <input
                id="current-password"
                type={showPasswords ? 'text' : 'password'}
                required
                maxLength={72}
                autoComplete="current-password"
                placeholder="Masukkan password saat ini"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Password Baru * (8–72 karakter)
              </label>
              <input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="text-xs font-semibold text-slate-700 block mb-1"
              >
                Konfirmasi Password Baru *
              </label>
              <input
                id="confirm-new-password"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Ulangi password baru"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full py-2.5 px-5 rounded-xl font-bold text-sm bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {savingPassword ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Memperbarui Password...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Perbarui Password
                </>
              )}
            </button>
          </form>
        </section>
      </div>
      </div>
    </div>
  );
}
