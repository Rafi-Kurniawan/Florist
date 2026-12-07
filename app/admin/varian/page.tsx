'use client';

import { useState, useEffect } from 'react';
import { formatRupiah } from '@/lib/pricing';
import { Plus, Edit2, Layers, Check } from 'lucide-react';

export default function AdminVariantsPage() {
  const [boxTypes, setBoxTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit variant state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [basePrice, setBasePrice] = useState<number>(0);
  const [minUnits, setMinUnits] = useState<number>(1);
  const [capacityUnits, setCapacityUnits] = useState<number>(10);

  async function loadData() {
    try {
      const res = await fetch('/api/admin/variants');
      if (res.ok) setBoxTypes(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveVariant = async (variantId: string) => {
    try {
      const res = await fetch(`/api/admin/variants/${variantId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base_price: basePrice,
          min_units: minUnits,
          capacity_units: capacityUnits,
        }),
      });

      if (res.ok) {
        setEditingId(null);
        await loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Jenis & Varian Perakit (BoxType & Variant)
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Atur harga dasar (base_price), batas minimal, dan kapasitas unit maksimal tiap ukuran buket/kado.
        </p>
      </div>

      <div className="space-y-6">
        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">Memuat varian...</p>
        ) : (
          boxTypes.map((bt) => (
            <div
              key={bt.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
            >
              <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-xs text-slate-800">{bt.name}</h2>
                  <p className="text-[11px] text-slate-400">{bt.description}</p>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">slug: {bt.slug}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                      <th className="py-2.5 px-4">Nama Varian</th>
                      <th className="py-2.5 px-4">Harga Dasar</th>
                      <th className="py-2.5 px-4">Min Unit</th>
                      <th className="py-2.5 px-4">Kapasitas Maks</th>
                      <th className="py-2.5 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bt.variants?.map((v: any) => {
                      const isEditing = editingId === v.id;
                      return (
                        <tr key={v.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold text-slate-900">{v.name}</td>

                          <td className="py-3 px-4">
                            {isEditing ? (
                              <input
                                type="number"
                                value={basePrice}
                                onChange={(e) => setBasePrice(parseInt(e.target.value, 10) || 0)}
                                className="w-24 p-1 border rounded text-xs"
                              />
                            ) : (
                              <span className="font-bold text-rose-600">
                                {formatRupiah(v.base_price)}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {isEditing ? (
                              <input
                                type="number"
                                value={minUnits}
                                onChange={(e) => setMinUnits(parseInt(e.target.value, 10) || 1)}
                                className="w-16 p-1 border rounded text-xs text-center"
                              />
                            ) : (
                              <span className="font-mono">{v.min_units} unit</span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {isEditing ? (
                              <input
                                type="number"
                                value={capacityUnits}
                                onChange={(e) =>
                                  setCapacityUnits(parseInt(e.target.value, 10) || 10)
                                }
                                className="w-16 p-1 border rounded text-xs text-center"
                              />
                            ) : (
                              <span className="font-mono">{v.capacity_units} unit</span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right">
                            {isEditing ? (
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => handleSaveVariant(v.id)}
                                  className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px]"
                                >
                                  Simpan
                                </button>
                                <button
                                  onClick={() => setEditingId(null)}
                                  className="px-2.5 py-1 rounded bg-slate-100 text-slate-600 text-[11px]"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setEditingId(v.id);
                                  setBasePrice(v.base_price);
                                  setMinUnits(v.min_units);
                                  setCapacityUnits(v.capacity_units);
                                }}
                                className="text-xs font-semibold text-rose-600 hover:underline"
                              >
                                Edit Batas & Harga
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
