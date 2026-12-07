import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { ComponentKind } from '@prisma/client';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const categories = await prisma.componentCategory.findMany({
    orderBy: { sort_order: 'asc' },
    include: {
      components: {
        orderBy: [{ kind: 'asc' }, { price: 'asc' }],
      },
    },
  });

  return NextResponse.json(categories);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { category_id, name, kind, price, unit_size, stock, max_qty_per_item, image, is_active } = data;

    const component = await prisma.component.create({
      data: {
        category_id,
        name,
        kind: kind === 'TAMBAHAN' ? ComponentKind.TAMBAHAN : ComponentKind.ISI,
        price: Math.round(price),
        unit_size: unit_size !== undefined ? parseInt(unit_size, 10) : 1,
        stock: stock !== null && stock !== undefined && stock !== '' ? parseInt(stock, 10) : null,
        max_qty_per_item: max_qty_per_item ? parseInt(max_qty_per_item, 10) : null,
        image: image || null,
        is_active: is_active ?? true,
      },
    });

    return NextResponse.json(component, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menambahkan komponen' }, { status: 400 });
  }
}
