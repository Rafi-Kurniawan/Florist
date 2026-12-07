import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { name, base_price, min_units, capacity_units, is_active } = data;

    const variant = await prisma.variant.update({
      where: { id: params.id },
      data: {
        name,
        base_price: base_price !== undefined ? Math.round(base_price) : undefined,
        min_units: min_units !== undefined ? parseInt(min_units, 10) : undefined,
        capacity_units: capacity_units !== undefined ? parseInt(capacity_units, 10) : undefined,
        is_active,
      },
    });

    return NextResponse.json(variant);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal mengubah varian' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await prisma.variant.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menghapus varian' }, { status: 400 });
  }
}
