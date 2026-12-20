import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PRISMA_TX_OPTIONS } from '@/lib/prisma-tx';
import { getAdminSession } from '@/lib/auth';
import { isValidFulfillmentTransition, isValidPaymentTransition } from '@/lib/orders';
import { FulfillmentStatus, PaymentStatus } from '@prisma/client';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { fulfillment_status, payment_status, note, clear_attention } = await req.json();

    const order = await prisma.order.findUnique({ where: { id: params.id } });
    if (!order) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

    const updates: any = {};
    const historyEntries: any[] = [];

    if (clear_attention) {
      updates.needs_attention = false;
      updates.attention_reason = null;
    }

    if (fulfillment_status && fulfillment_status !== order.fulfillment_status) {
      const isValid = isValidFulfillmentTransition(order.fulfillment_status, fulfillment_status as FulfillmentStatus);
      if (!isValid) {
        return NextResponse.json({
          error: `Transisi status tidak valid dari ${order.fulfillment_status} ke ${fulfillment_status}`,
        }, { status: 400 });
      }

      updates.fulfillment_status = fulfillment_status;
      historyEntries.push({
        order_id: order.id,
        field: 'fulfillment',
        from_status: order.fulfillment_status,
        to_status: fulfillment_status,
        actor: `ADMIN (${session.email})`,
        note: note || `Admin memperbarui status ke ${fulfillment_status}`,
      });
    }

    if (payment_status && payment_status !== order.payment_status) {
      const isValid = isValidPaymentTransition(order.payment_status, payment_status as PaymentStatus);
      if (!isValid) {
        return NextResponse.json({
          error: `Transisi status pembayaran tidak valid dari ${order.payment_status} ke ${payment_status}`,
        }, { status: 400 });
      }

      updates.payment_status = payment_status;
      if (payment_status === PaymentStatus.PAID && !order.paid_at) {
        updates.paid_at = new Date();
      }
      historyEntries.push({
        order_id: order.id,
        field: 'payment',
        from_status: order.payment_status,
        to_status: payment_status,
        actor: `ADMIN (${session.email})`,
        note: note || `Admin menandai status pembayaran sebagai ${payment_status}`,
      });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      for (const h of historyEntries) {
        await tx.orderStatusHistory.create({ data: h });
      }

      if (payment_status === PaymentStatus.PAID) {
        await tx.payment.updateMany({
          where: { order_id: order.id, status: 'PENDING' },
          data: { status: 'PAID', settled_at: new Date() },
        });
      }

      return await tx.order.update({
        where: { id: order.id },
        data: updates,
        include: {
          items: { include: { components: true } },
          payments: { orderBy: { created_at: 'desc' } },
          status_history: true,
        },
      });
    }, PRISMA_TX_OPTIONS);

    return NextResponse.json(updatedOrder);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal memperbarui status pesanan' }, { status: 400 });
  }
}
