import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { name, fee, is_active } = data;

    const zone = await prisma.deliveryZone.update({
      where: { id: params.id },
      data: {
        name,
        fee: fee !== undefined ? Math.round(fee) : undefined,
        is_active,
      },
    });

    return NextResponse.json(zone);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal mengubah zona' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await prisma.deliveryZone.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menghapus zona' }, { status: 400 });
  }
}
