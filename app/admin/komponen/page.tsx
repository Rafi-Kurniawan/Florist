'use client';

import { useState, useEffect } from 'react';
import { formatRupiah } from '@/lib/pricing';
import { Plus, Edit2, Trash2, Check, Sparkles, AlertCircle } from 'lucide-react';

export default function AdminComponentsPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Fast inline stock edit
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [tempStock, setTempStock] = useState<number | string>('');

  async function loadData() {
    try {
      const res = await fetch('/api/admin/components');
      if (res.ok) {
        setCategories(await res.json());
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

  const handleUpdateStock = async (componentId: string) => {
    try {
      const stockVal = tempStock === '' ? null : parseInt(String(tempStock), 10);
      const res = await fetch(`/api/admin/components/${componentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: stockVal }),
      });

      if (res.ok) {
        setEditingStockId(null);
        await loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Komponen & Stok Perakit (ISI & TAMBAHAN)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ubah harga, kapasitas unit_size, dan perbarui stok bunga/kado secara instan.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">Memuat daftar komponen...</p>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
            >
              <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 font-bold text-xs text-slate-700">
                Kategori: {cat.name}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                      <th className="py-2.5 px-4">Nama Komponen</th>
                      <th className="py-2.5 px-4">Jenis</th>
                      <th className="py-2.5 px-4">Harga</th>
                      <th className="py-2.5 px-4">Ukuran Unit</th>
                      <th className="py-2.5 px-4">Stok Inventaris</th>
                      <th className="py-2.5 px-4 text-right">Aksi Stok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cat.components?.map((c: any) => {
                      const isEditing = editingStockId === c.id;
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 flex items-center gap-2.5 font-semibold text-slate-900">
                            {c.image ? (
                              <img src={c.image} alt={c.name} className="w-8 h-8 rounded-lg object-cover" />
                            ) : (
                              <span className="text-lg">🌸</span>
                            )}
                            {c.name}
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.kind === 'ISI'
                                  ? 'bg-rose-50 text-rose-600'
                                  : 'bg-purple-50 text-purple-600'
                              }`}
                            >
                              {c.kind}
                            </span>
                          </td>

                          <td className="py-3 px-4 font-bold text-slate-800">
                            {formatRupiah(c.price)}
                          </td>

                          <td className="py-3 px-4 font-mono text-slate-600">
                            {c.unit_size} unit
                          </td>

                          <td className="py-3 px-4">
                            {isEditing ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  value={tempStock}
                                  onChange={(e) => setTempStock(e.target.value)}
                                  className="w-16 p-1 border rounded text-xs text-center"
                                  placeholder="∞"
                                />
                                <button
                                  onClick={() => handleUpdateStock(c.id)}
                                  className="p-1 rounded bg-emerald-600 text-white"
                                  title="Simpan"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`font-mono font-bold ${
                                  c.stock === null
                                    ? 'text-slate-400'
                                    : c.stock <= 5
                                    ? 'text-rose-600'
                                    : 'text-slate-800'
                                }`}
                              >
                                {c.stock === null ? 'Tak Terbatas' : `${c.stock} pcs`}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right">
                            {!isEditing && (
                              <button
                                onClick={() => {
                                  setEditingStockId(c.id);
                                  setTempStock(c.stock !== null ? c.stock : '');
                                }}
                                className="text-xs font-semibold text-rose-600 hover:underline"
                              >
                                Ubah Stok
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
