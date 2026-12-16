import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { releaseOrderInventory } from '@/lib/inventory';
import { PaymentStatus, FulfillmentStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET || 'dev-cron-secret-change-in-env';

    // Verifikasi CRON_SECRET
    if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized: Secret cron tidak valid' }, { status: 401 });
    }

    // Cari pesanan WAITING_PAYMENT dengan expires_at < now
    const now = new Date();
    const expiredOrders = await prisma.order.findMany({
      where: {
        payment_status: PaymentStatus.PENDING,
        fulfillment_status: FulfillmentStatus.WAITING_PAYMENT,
        expires_at: {
          lt: now,
        },
      },
      select: {
        id: true,
        code: true,
      },
    });

    const expiredCodes: string[] = [];

    for (const ord of expiredOrders) {
      await releaseOrderInventory(ord.id, 'EXPIRED');

      await prisma.order.update({
        where: { id: ord.id },
        data: {
          payment_status: PaymentStatus.EXPIRED,
          fulfillment_status: FulfillmentStatus.CANCELLED,
        },
      });

      await prisma.orderStatusHistory.create({
        data: {
          order_id: ord.id,
          field: 'payment',
          from_status: PaymentStatus.PENDING,
          to_status: PaymentStatus.EXPIRED,
          actor: 'CRON_EXPIRE_SERVICE',
          note: 'Otomatis kedaluwarsa setelah melewati TTL 60 menit',
        },
      });

      expiredCodes.push(ord.code);
    }

    return NextResponse.json({
      success: true,
      expiredCount: expiredOrders.length,
      expiredOrders: expiredCodes,
    });
  } catch (error: any) {
    console.error('Error executing cron expire orders:', error);
    return NextResponse.json({ error: 'Gagal menjalankan cron kedaluwarsa pesanan' }, { status: 500 });
  }
}
