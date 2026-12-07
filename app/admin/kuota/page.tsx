'use client';

import { useState, useEffect } from 'react';
import { Calendar, Plus, Check, AlertCircle } from 'lucide-react';

export default function AdminDeliveryDaysPage() {
  const [days, setDays] = useState<any[]>([]);
  const [defaultCapacity, setDefaultCapacity] = useState<number>(10);
  const [loading, setLoading] = useState(true);

  // Form override single date
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideCapacity, setOverrideCapacity] = useState<number>(10);
  const [isClosed, setIsClosed] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadData() {
    try {
      const res = await fetch('/api/admin/delivery-days');
      if (res.ok) {
        const data = await res.json();
        setDays(data.days || []);
        setDefaultCapacity(data.defaultCapacity || 10);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideDate) return;
    setSaving(true);

    try {
      const res = await fetch('/api/admin/delivery-days', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: overrideDate,
          capacity: overrideCapacity,
          is_closed: isClosed,
          note: note.trim() || undefined,
        }),
      });

      if (res.ok) {
        setOverrideDate('');
        setNote('');
        await loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleClose = async (day: any) => {
    try {
      await fetch('/api/admin/delivery-days', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: day.date,
          is_closed: !day.is_closed,
        }),
      });
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Manajemen Kuota Tanggal Pengiriman
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Kapasitas harian default: <strong>{defaultCapacity} pesanan/hari</strong>. Anda dapat mengubah kapasitas per tanggal tertentu atau menutup tanggal libur.
        </p>
      </div>

      {/* Override form */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <h2 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-rose-500" />
          Atur Khusus / Tutup Tanggal Tertentu
        </h2>

        <form onSubmit={handleSaveDay} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Tanggal *</label>
            <input
              type="date"
              required
              value={overrideDate}
              onChange={(e) => setOverrideDate(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Kapasitas Pesanan</label>
            <input
              type="number"
              min={0}
              value={overrideCapacity}
              onChange={(e) => setOverrideCapacity(parseInt(e.target.value, 10) || 10)}
              className="w-full p-2.5 rounded-lg border border-slate-200"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Catatan (Hari Libur, dll)</label>
            <input
              type="text"
              placeholder="Contoh: Libur Hari Raya"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200"
            />
          </div>

          <div className="flex items-center gap-3 pb-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={isClosed}
                onChange={(e) => setIsClosed(e.target.checked)}
                className="w-4 h-4 text-rose-600 rounded"
              />
              Tutup Tanggal Ini
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-lg font-bold text-white bg-slate-900 hover:bg-slate-800"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>

      {/* Calendar list table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Terpesan</th>
                <th className="py-3 px-4">Kapasitas Maksimal</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Catatan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Memuat data kuota...
                  </td>
                </tr>
              ) : days.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Belum ada tanggal dengan penyesuaian khusus (semua tanggal memakai kapasitas default).
                  </td>
                </tr>
              ) : (
                days.map((day) => (
                  <tr key={day.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{day.date}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {day.booked_count} pesanan
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {day.capacity} pesanan
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          day.is_closed
                            ? 'bg-rose-50 text-rose-600'
                            : day.booked_count >= day.capacity
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {day.is_closed ? 'TUTUP' : day.booked_count >= day.capacity ? 'PENUH' : 'TERBUKA'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 italic">{day.note || '-'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleToggleClose(day)}
                        className={`text-xs font-semibold ${
                          day.is_closed ? 'text-emerald-600' : 'text-rose-600'
                        } hover:underline`}
                      >
                        {day.is_closed ? 'Buka Kembali' : 'Tutup Tanggal'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
