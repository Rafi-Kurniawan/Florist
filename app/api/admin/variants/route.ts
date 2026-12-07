import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const boxTypes = await prisma.boxType.findMany({
    include: {
      variants: {
        orderBy: { base_price: 'asc' },
      },
    },
    orderBy: { created_at: 'asc' },
  });

  return NextResponse.json(boxTypes);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { box_type_id, name, base_price, min_units, capacity_units, is_active } = data;

    const variant = await prisma.variant.create({
      data: {
        box_type_id,
        name,
        base_price: Math.round(base_price),
        min_units: parseInt(min_units, 10) || 1,
        capacity_units: parseInt(capacity_units, 10) || 10,
        is_active: is_active ?? true,
      },
    });

    return NextResponse.json(variant, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menambahkan varian' }, { status: 400 });
  }
}
