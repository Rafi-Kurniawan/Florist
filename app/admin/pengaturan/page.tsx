'use client';

import { useState, useEffect } from 'react';
import { Settings, Check, Sparkles } from 'lucide-react';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  async function loadSettings() {
    try {
      const res = await fetch('/api/admin/settings');
      if (res.ok) {
        setSettings(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <p className="text-xs text-slate-500">Memuat pengaturan toko...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pengaturan Toko & Aturan Bisnis</h1>
        <p className="text-xs text-slate-500 mt-1">
          Semua nilai bisnis dari PRD Bagian 13 dapat diubah di sini tanpa mengubah kode sumber.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Pengaturan toko berhasil diperbarui!</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6 text-xs">
        <div className="space-y-4">
          <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <Settings className="w-4 h-4 text-rose-500" />
            Identitas Toko & Kontak
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nama Toko (`store_name`)</label>
              <input
                type="text"
                value={settings.store_name || ''}
                onChange={(e) => handleChange('store_name', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nomor WhatsApp Admin (`admin_whatsapp`)</label>
              <input
                type="text"
                value={settings.admin_whatsapp || ''}
                onChange={(e) => handleChange('admin_whatsapp', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Jam Layanan (`support_hours`)</label>
              <input
                type="text"
                value={settings.support_hours || ''}
                onChange={(e) => handleChange('support_hours', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-100">
          <h2 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            Kapasitas, Jadwal & Reservasi
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Kapasitas Harian Default (`default_daily_capacity`)
              </label>
              <input
                type="number"
                min={1}
                value={settings.default_daily_capacity || '10'}
                onChange={(e) => handleChange('default_daily_capacity', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Pesanan maksimal per hari</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Lead Time Hari (`lead_time_days`)
              </label>
              <input
                type="number"
                min={0}
                value={settings.lead_time_days || '1'}
                onChange={(e) => handleChange('lead_time_days', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">1 = minimal pengiriman H+1</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                TTL Reservasi Menit (`reservation_ttl_minutes`)
              </label>
              <input
                type="number"
                min={5}
                value={settings.reservation_ttl_minutes || '60'}
                onChange={(e) => handleChange('reservation_ttl_minutes', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Durasi stok & slot ditahan sebelum bayar</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Maksimal Karakter Kartu (`card_max_chars`)
              </label>
              <input
                type="number"
                min={10}
                value={settings.card_max_chars || '200'}
                onChange={(e) => handleChange('card_max_chars', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
}
