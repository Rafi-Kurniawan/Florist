import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PRISMA_TX_OPTIONS } from '@/lib/prisma-tx';
import { getAdminSession } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const { name, description, price, stock, is_active, images, occasion_ids } = data;

    // Update product & occasions
    const product = await prisma.$transaction(async (tx) => {
      if (occasion_ids) {
        await tx.productOccasion.deleteMany({ where: { product_id: params.id } });
        if (occasion_ids.length > 0) {
          await tx.productOccasion.createMany({
            data: occasion_ids.map((occId: string) => ({
              product_id: params.id,
              occasion_id: occId,
            })),
          });
        }
      }

      return await tx.product.update({
        where: { id: params.id },
        data: {
          name,
          description,
          price: price !== undefined ? Math.round(price) : undefined,
          stock: stock !== undefined ? Math.max(0, parseInt(stock, 10)) : undefined,
          is_active,
          images,
        },
        include: {
          occasions: { include: { occasion: true } },
        },
      });
    }, PRISMA_TX_OPTIONS);

    return NextResponse.json(product);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal mengubah produk' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    await prisma.product.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menghapus produk' }, { status: 400 });
  }
}
