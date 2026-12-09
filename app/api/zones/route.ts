import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const zones = await prisma.deliveryZone.findMany({
      where: { is_active: true },
      orderBy: { fee: 'asc' },
    });

    return NextResponse.json(zones);
  } catch (error) {
    console.error('Error fetching delivery zones:', error);
    return NextResponse.json({ error: 'Gagal memuat zona pengiriman' }, { status: 500 });
  }
}
