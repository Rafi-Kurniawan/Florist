import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month'); // YYYY-MM

  const whereClause = month ? { date: { startsWith: month } } : {};

  const days = await prisma.deliveryDay.findMany({
    where: whereClause,
    orderBy: { date: 'asc' },
  });

  const defaultCapacitySetting = await prisma.setting.findUnique({
    where: { key: 'default_daily_capacity' },
  });

  return NextResponse.json({
    days,
    defaultCapacity: defaultCapacitySetting ? parseInt(defaultCapacitySetting.value, 10) : 10,
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { date, capacity, is_closed, note } = data;

    if (!date) return NextResponse.json({ error: 'Tanggal wajib diisi' }, { status: 400 });

    const day = await prisma.deliveryDay.upsert({
      where: { date },
      update: {
        capacity: capacity !== undefined ? parseInt(capacity, 10) : undefined,
        is_closed: is_closed !== undefined ? is_closed : undefined,
        note: note !== undefined ? note : undefined,
      },
      create: {
        date,
        capacity: capacity !== undefined ? parseInt(capacity, 10) : 10,
        booked_count: 0,
        is_closed: is_closed ?? false,
        note: note || null,
      },
    });

    return NextResponse.json(day);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal memperbarui kuota tanggal' }, { status: 400 });
  }
}
