import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [occasions, budgetRanges, products, boxTypes, componentCategories] = await Promise.all([
      prisma.occasion.findMany({
        where: { is_active: true },
        orderBy: { sort_order: 'asc' },
      }),
      prisma.budgetRange.findMany({
        where: { is_active: true },
        orderBy: { sort_order: 'asc' },
      }),
      prisma.product.findMany({
        where: { is_active: true },
        include: {
          occasions: {
            include: {
              occasion: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.boxType.findMany({
        where: { is_active: true },
        include: {
          variants: {
            where: { is_active: true },
            orderBy: { base_price: 'asc' },
          },
        },
      }),
      prisma.componentCategory.findMany({
        orderBy: { sort_order: 'asc' },
        include: {
          components: {
            where: { is_active: true },
            orderBy: [{ kind: 'asc' }, { price: 'asc' }],
          },
        },
      }),
    ]);

    return NextResponse.json({
      occasions,
      budgetRanges,
      products,
      boxTypes,
      componentCategories,
    });
  } catch (error: any) {
    console.error('Error fetching catalog:', error);
    return NextResponse.json({ error: 'Gagal mengambil data katalog' }, { status: 500 });
  }
}
