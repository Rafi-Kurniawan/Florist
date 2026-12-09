import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { formatRupiah } from '@/lib/pricing';
import { FULFILLMENT_LABELS, PAYMENT_LABELS } from '@/lib/orders';
import { ShoppingBag, AlertTriangle, Calendar, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  // Ambil tanggal hari ini (WIB)
  const now = new Date();
  const wibOffset = 7 * 60;
  const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
  const wibNow = new Date(utcTime + wibOffset * 60000);
  const todayDateStr = wibNow.toISOString().split('T')[0];

  const [
    todayOrdersCount,
    needsAttentionCount,
    pendingPaymentsCount,
    activeOrdersCount,
    upcomingQuota,
    recentOrders,
  ] = await Promise.all([
    prisma.order.count({
      where: { delivery_date: todayDateStr },
    }),
    prisma.order.count({
      where: { needs_attention: true },
    }),
    prisma.order.count({
      where: { payment_status: 'PENDING' },
    }),
    prisma.order.count({
      where: { fulfillment_status: { in: ['NEW', 'PREPARING', 'SHIPPED'] } },
    }),
    prisma.deliveryDay.findMany({
      where: { date: { gte: todayDateStr } },
      orderBy: { date: 'asc' },
      take: 5,
    }),
    prisma.order.findMany({
      take: 8,
      orderBy: { created_at: 'desc' },
      include: {
        zone: true,
        items: true,
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Dashboard Ringkasan Toko</h1>
        <p className="text-xs text-slate-500 mt-1">
          Pantau status pesanan hari ini, kuota tanggal terdekat, dan kasus yang butuh perhatian.
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Pesanan Hari Ini
            </span>
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{todayOrdersCount}</span>
            <span className="text-xs text-slate-400">jadwal kirim hari ini</span>
          </div>
          <Link
            href={`/admin/pesanan?date=${todayDateStr}`}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 block"
          >
            Lihat daftar kirim &rarr;
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Butuh Perhatian
            </span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-600">{needsAttentionCount}</span>
            <span className="text-xs text-slate-400">kasus khusus</span>
          </div>
          <Link
            href="/admin/pesanan?needs_attention=true"
            className="text-xs font-semibold text-amber-600 hover:text-amber-700 block"
          >
            Tinjau pesanan bermasalah &rarr;
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Antrean Proses
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{activeOrdersCount}</span>
            <span className="text-xs text-slate-400">dirangkai/dikirim</span>
          </div>
          <Link
            href="/admin/pesanan?status=NEW"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 block"
          >
            Mulai proses antrean &rarr;
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Menunggu Bayar
            </span>
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-800">{pendingPaymentsCount}</span>
            <span className="text-xs text-slate-400">stok ditahan (TTL 60m)</span>
          </div>
          <Link
            href="/admin/pesanan?payment_status=PENDING"
            className="text-xs font-semibold text-slate-600 hover:text-slate-800 block"
          >
            Lihat daftar &rarr;
          </Link>
        </div>
      </div>

      {/* Upcoming Quotas & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Capacity */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-slate-900">Utilisasi Kuota Pengiriman</h2>
            <Link href="/admin/kuota" className="text-xs font-semibold text-rose-600">
              Kelola Kalender
            </Link>
          </div>

          <div className="space-y-3">
            {upcomingQuota.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Belum ada tanggal kirim terdaftar.</p>
            ) : (
              upcomingQuota.map((day) => {
                const percent = Math.min(100, Math.round((day.booked_count / day.capacity) * 100));
                return (
                  <div key={day.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-800">{day.date}</span>
                      <span className={day.is_closed ? 'text-rose-600' : 'text-slate-600'}>
                        {day.is_closed ? 'Ditutup' : `${day.booked_count} / ${day.capacity} pesanan`}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          day.is_closed
                            ? 'bg-rose-500'
                            : percent >= 90
                            ? 'bg-rose-500'
                            : percent >= 50
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-slate-900">Pesanan Masuk Terbaru</h2>
            <Link href="/admin/pesanan" className="text-xs font-semibold text-rose-600">
              Lihat Semua &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-2.5">Kode</th>
                  <th className="py-2.5">Penerima</th>
                  <th className="py-2.5">Tgl Kirim</th>
                  <th className="py-2.5">Total</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 font-mono font-bold text-slate-800">
                      {ord.code}
                      {ord.needs_attention && (
                        <span className="ml-1 text-[10px] text-amber-600 font-bold">⚠️</span>
                      )}
                    </td>
                    <td className="py-3 text-slate-700">{ord.recipient_name}</td>
                    <td className="py-3 text-slate-600">{ord.delivery_date}</td>
                    <td className="py-3 font-semibold text-slate-900">{formatRupiah(ord.total)}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {FULFILLMENT_LABELS[ord.fulfillment_status as keyof typeof FULFILLMENT_LABELS] ||
                          ord.fulfillment_status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/admin/pesanan/${ord.id}`}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                      >
                        Detail &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
