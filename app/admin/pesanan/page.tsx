'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { formatRupiah } from '@/lib/pricing';
import { FULFILLMENT_LABELS, PAYMENT_LABELS } from '@/lib/orders';
import { Search, AlertTriangle, Filter, Plus, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function OrdersListContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') || 'ALL';
  const initialNeedsAttention = searchParams.get('needs_attention') === 'true';
  const initialDate = searchParams.get('date') || '';

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [attentionFilter, setAttentionFilter] = useState(initialNeedsAttention);
  const [dateFilter, setDateFilter] = useState(initialDate);

  async function fetchOrders() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search) q.set('q', search);
      if (statusFilter && statusFilter !== 'ALL') q.set('status', statusFilter);
      if (attentionFilter) q.set('needs_attention', 'true');
      if (dateFilter) q.set('date', dateFilter);

      const res = await fetch(`/api/admin/orders?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, attentionFilter, dateFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders();
  };

  const tabs = [
    { label: 'Semua', value: 'ALL' },
    { label: 'Menunggu Bayar', value: 'WAITING_PAYMENT' },
    { label: 'Pembayaran Diterima', value: 'NEW' },
    { label: 'Sedang Dirangkai', value: 'PREPARING' },
    { label: 'Dalam Pengiriman', value: 'SHIPPED' },
    { label: 'Selesai', value: 'DONE' },
    { label: 'Dibatalkan', value: 'CANCELLED' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Manajemen Pesanan</h1>
          <p className="text-xs text-slate-500 mt-1">
            Kelola status pemenuhan hadiah, periksa komposisi rakitan, dan cetak alamat/kartu.
          </p>
        </div>

        <Link
          href="/admin/pesanan/baru"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Buat Pesanan Manual
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => {
              setStatusFilter(tab.value);
              setAttentionFilter(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === tab.value && !attentionFilter
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <button
          onClick={() => {
            setAttentionFilter(true);
            setStatusFilter('ALL');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 ${
            attentionFilter
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Butuh Perhatian
        </button>
      </div>

      {/* Search and Date Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Cari kode pesanan, nama pemesan, no HP, atau penerima..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </form>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="p-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
          />
          {dateFilter && (
            <button
              onClick={() => setDateFilter('')}
              className="text-xs text-rose-600 hover:underline px-2"
            >
              Reset Tgl
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Kode Pesanan</th>
                <th className="py-3 px-4">Pemesan</th>
                <th className="py-3 px-4">Penerima & Alamat</th>
                <th className="py-3 px-4">Tgl Kirim</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Bayar</th>
                <th className="py-3 px-4">Status Pemenuhan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Memuat data pesanan...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Tidak ada pesanan yang sesuai kriteria pencarian.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/admin/pesanan/${ord.id}`}
                          className="text-rose-600 hover:underline"
                        >
                          {ord.code}
                        </Link>
                        {ord.needs_attention && (
                          <span
                            className="w-2 h-2 rounded-full bg-amber-500 inline-block"
                            title="Butuh perhatian admin"
                          />
                        )}
                        <span className="text-[10px] text-slate-400 font-sans">({ord.source})</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{ord.buyer_name}</div>
                      <div className="text-[11px] text-slate-400">{ord.buyer_phone}</div>
                    </td>

                    <td className="py-3.5 px-4 max-w-[200px]">
                      <div className="font-semibold text-slate-800 truncate">{ord.recipient_name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{ord.address_line}</div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {ord.delivery_date}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {formatRupiah(ord.total)}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ord.payment_status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ord.payment_status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {PAYMENT_LABELS[ord.payment_status as keyof typeof PAYMENT_LABELS] ||
                          ord.payment_status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {FULFILLMENT_LABELS[
                          ord.fulfillment_status as keyof typeof FULFILLMENT_LABELS
                        ] || ord.fulfillment_status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/admin/pesanan/${ord.id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-rose-50 hover:text-rose-600 transition-colors inline-block"
                      >
                        Kelola &rarr;
                      </Link>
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

export default function AdminOrdersListPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Memuat pesanan...</div>}>
      <OrdersListContent />
    </Suspense>
  );
}
