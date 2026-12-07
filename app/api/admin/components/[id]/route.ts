import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { ComponentKind } from '@prisma/client';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { category_id, name, kind, price, unit_size, stock, max_qty_per_item, image, is_active } = data;

    const component = await prisma.component.update({
      where: { id: params.id },
      data: {
        category_id: category_id || undefined,
        name: name || undefined,
        kind: kind ? (kind === 'TAMBAHAN' ? ComponentKind.TAMBAHAN : ComponentKind.ISI) : undefined,
        price: price !== undefined ? Math.round(price) : undefined,
        unit_size: unit_size !== undefined ? parseInt(unit_size, 10) : undefined,
        stock: stock !== undefined ? (stock === null || stock === '' ? null : parseInt(stock, 10)) : undefined,
        max_qty_per_item: max_qty_per_item !== undefined ? (max_qty_per_item === null || max_qty_per_item === '' ? null : parseInt(max_qty_per_item, 10)) : undefined,
        image: image !== undefined ? image : undefined,
        is_active: is_active !== undefined ? is_active : undefined,
      },
    });

    return NextResponse.json(component);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal mengubah komponen' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await prisma.component.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menghapus komponen' }, { status: 400 });
  }
}
