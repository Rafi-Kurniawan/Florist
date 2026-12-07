import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const products = await prisma.product.findMany({
    include: {
      occasions: {
        include: { occasion: true },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { name, slug, description, price, stock, is_active, images, occasion_ids } = data;

    const cleanSlug = (slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-|-$/g, '');

    const product = await prisma.product.create({
      data: {
        name,
        slug: cleanSlug,
        description: description || '',
        price: Math.round(price),
        stock: Math.max(0, parseInt(stock, 10) || 0),
        is_active: is_active ?? true,
        images: images || [],
        occasions: occasion_ids && occasion_ids.length > 0 ? {
          create: occasion_ids.map((occId: string) => ({
            occasion_id: occId,
          })),
        } : undefined,
      },
      include: {
        occasions: { include: { occasion: true } },
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menambahkan produk' }, { status: 400 });
  }
}
