import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { releaseOrderInventory } from '@/lib/inventory';
import { FulfillmentStatus } from '@prisma/client';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { reason } = await req.json();

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

    if (order.fulfillment_status === FulfillmentStatus.DONE) {
      return NextResponse.json({ error: 'Pesanan yang sudah selesai (DONE) tidak dapat dibatalkan.' }, { status: 400 });
    }

    if (order.fulfillment_status === FulfillmentStatus.CANCELLED) {
      return NextResponse.json({ error: 'Pesanan sudah dibatalkan sebelumnya.' }, { status: 400 });
    }

    // Lepaskan stok dan kuota secara idempoten
    await releaseOrderInventory(order.id, 'CANCELLED');

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillment_status: FulfillmentStatus.CANCELLED,
      },
    });

    await prisma.orderStatusHistory.create({
      data: {
        order_id: order.id,
        field: 'fulfillment',
        from_status: order.fulfillment_status,
        to_status: FulfillmentStatus.CANCELLED,
        actor: `ADMIN (${session.email})`,
        note: reason || 'Pesanan dibatalkan oleh admin, stok dan slot kuota berhasil dilepas.',
      },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal membatalkan pesanan' }, { status: 400 });
  }
}
