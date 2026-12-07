import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      zone: true,
      items: {
        include: {
          components: true,
        },
      },
      payments: {
        orderBy: { created_at: 'desc' },
      },
      status_history: {
        orderBy: { created_at: 'asc' },
      },
    },
  });

  if (!order) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

  return NextResponse.json(order);
}
