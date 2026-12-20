import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PRISMA_TX_OPTIONS } from '@/lib/prisma-tx';
import { midtransProvider } from '@/lib/payments/midtrans';
import { releaseOrderInventory, reserveDeliverySlot, reserveProductStock, reserveComponentStock } from '@/lib/inventory';
import { PaymentStatus, FulfillmentStatus } from '@prisma/client';
import { track } from '@/lib/analytics';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();

    // 1. Verifikasi signature SHA512
    const isValidSignature = midtransProvider.verifySignature(payload);
    if (!isValidSignature) {
      console.warn('Webhook signature mismatch for payload:', payload);
      return NextResponse.json({ error: 'Signature key tidak valid' }, { status: 400 });
    }

    const orderCode = payload.order_id;
    const grossAmount = Math.round(parseFloat(payload.gross_amount));

    // 2. Ambil pesanan dari database
    const order = await prisma.order.findUnique({
      where: { code: orderCode },
      include: {
        items: {
          include: {
            components: true,
          },
        },
      },
    });

    if (!order) {
      console.warn(`Webhook received for non-existent order: ${orderCode}`);
      return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    // 3. Cocokkan gross_amount dengan order.total
    if (grossAmount !== order.total) {
      console.warn(`Gross amount mismatch: payload ${grossAmount} vs order ${order.total}`);
      return NextResponse.json({ error: 'Jumlah pembayaran tidak cocok dengan total pesanan' }, { status: 400 });
    }

    // 4. Petakan status pembayaran
    const statusMap = midtransProvider.mapStatus(payload);

    // 5. Cek idempotensi: jika status sudah sama, tidak ubah apa pun
    if (order.payment_status === statusMap.paymentStatus) {
      return NextResponse.json({ status: 'ok', message: 'Status already up-to-date (idempotent)' });
    }

    // Simpan payload pembayaran ke tabel Payment
    await prisma.payment.create({
      data: {
        order_id: order.id,
        provider: 'MIDTRANS',
        provider_ref: payload.transaction_id || payload.order_id,
        method: statusMap.method || payload.payment_type || 'MIDTRANS',
        amount: grossAmount,
        status: statusMap.paymentStatus,
        raw_payload: payload,
        settled_at: statusMap.settledAt,
      },
    });

    // 6. Tangani Status PAID
    if (statusMap.paymentStatus === 'PAID') {
      let needsAttention = false;
      let attentionReason = null;

      // Kasus khusus PRD Bagian 12: Jika pesanan sempat EXPIRED dan stok/slot sudah dilepas
      if (order.payment_status === PaymentStatus.EXPIRED || order.stock_released_at) {
        try {
          // Coba reservasi ulang secara atomik
          await prisma.$transaction(async (tx) => {
            const slotOk = await reserveDeliverySlot(tx, order.delivery_date);
            if (!slotOk) throw new Error('Slot tanggal penuh setelah pesanan kedaluwarsa');

            for (const item of order.items) {
              if (item.type === 'READY' && item.product_id) {
                const pOk = await reserveProductStock(tx, item.product_id, item.qty);
                if (!pOk) throw new Error(`Stok produk habis setelah pesanan kedaluwarsa`);
              } else if (item.type === 'CUSTOM') {
                for (const c of item.components) {
                  if (c.component_id) {
                    const cOk = await reserveComponentStock(tx, c.component_id, c.qty);
                    if (!cOk) throw new Error(`Stok komponen habis setelah pesanan kedaluwarsa`);
                  }
                }
              }
            }

            // Berhasil reservasi ulang, reset stock_released_at
            await tx.order.update({
              where: { id: order.id },
              data: { stock_released_at: null },
            });
          }, PRISMA_TX_OPTIONS);
        } catch (reErr: any) {
          // Gagal reservasi ulang -> tandai needs_attention untuk admin hubungi pembeli
          needsAttention = true;
          attentionReason = reErr.message || 'Pembayaran masuk setelah kedaluwarsa dan kapasitas/stok habis';
        }
      }

      await prisma.order.update({
        where: { id: order.id },
        data: {
          payment_status: PaymentStatus.PAID,
          fulfillment_status: FulfillmentStatus.NEW,
          paid_at: statusMap.settledAt || new Date(),
          needs_attention: needsAttention,
          attention_reason: attentionReason,
        },
      });

      await prisma.orderStatusHistory.create({
        data: {
          order_id: order.id,
          field: 'payment',
          from_status: order.payment_status,
          to_status: PaymentStatus.PAID,
          actor: 'MIDTRANS_WEBHOOK',
          note: needsAttention ? `PAID with attention: ${attentionReason}` : 'Pembayaran berhasil diverifikasi server',
        },
      });

      await track('payment_success', { order_code: order.code, total: order.total });
    } else if (statusMap.paymentStatus === 'EXPIRED' || statusMap.paymentStatus === 'FAILED') {
      // Lepaskan stok & slot jika gagal atau kedaluwarsa
      await releaseOrderInventory(order.id, statusMap.paymentStatus === 'EXPIRED' ? 'EXPIRED' : 'FAILED');

      await prisma.order.update({
        where: { id: order.id },
        data: {
          payment_status: statusMap.paymentStatus as PaymentStatus,
          fulfillment_status: FulfillmentStatus.CANCELLED,
        },
      });

      await prisma.orderStatusHistory.create({
        data: {
          order_id: order.id,
          field: 'payment',
          from_status: order.payment_status,
          to_status: statusMap.paymentStatus,
          actor: 'MIDTRANS_WEBHOOK',
          note: `Pembayaran ${statusMap.paymentStatus.toLowerCase()}, stok & slot dilepas`,
        },
      });

      await track('payment_failed', { order_code: order.code, status: statusMap.paymentStatus });
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error: any) {
    console.error('Error handling midtrans notification:', error);
    return NextResponse.json({ error: 'Internal server error processing webhook' }, { status: 500 });
  }
}
