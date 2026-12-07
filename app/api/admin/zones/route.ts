import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const zones = await prisma.deliveryZone.findMany({
    orderBy: { fee: 'asc' },
  });

  return NextResponse.json(zones);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { name, fee, is_active } = data;

    const zone = await prisma.deliveryZone.create({
      data: {
        name,
        fee: Math.round(fee),
        is_active: is_active ?? true,
      },
    });

    return NextResponse.json(zone, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menambahkan zona' }, { status: 400 });
  }
}
