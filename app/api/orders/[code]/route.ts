import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { releaseOrderInventory } from '@/lib/inventory';
import { normalizeWhatsappNumber } from '@/lib/whatsapp';
import { PaymentStatus, FulfillmentStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  try {
    const code = params.code;
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('t');
    const phone = searchParams.get('phone'); // 4 digit terakhir nomor pembeli

    const order = await prisma.order.findUnique({
      where: { code },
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

    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    // Verifikasi akses: butuh access_token yang cocok ATAU 4 digit terakhir nomor pembeli
    const isTokenValid = token && token === order.access_token;
    const isPhoneValid = phone && order.buyer_phone.endsWith(phone);

    if (!isTokenValid && !isPhoneValid) {
      return NextResponse.json({ error: 'Akses ditolak. Token atau 4 digit HP pembeli tidak cocok.' }, { status: 403 });
    }

    // Lazy expiry check sesuai PRD Bagian 10:
    // Hanya untuk pesanan WAITING_PAYMENT (bukan COD yang langsung berstatus NEW)
    if (
      order.payment_status === PaymentStatus.PENDING &&
      order.fulfillment_status === FulfillmentStatus.WAITING_PAYMENT &&
      new Date() > order.expires_at
    ) {
      await releaseOrderInventory(order.id, 'EXPIRED');
      await prisma.order.update({
        where: { id: order.id },
        data: {
          payment_status: PaymentStatus.EXPIRED,
          fulfillment_status: FulfillmentStatus.CANCELLED,
        },
      });
      order.payment_status = PaymentStatus.EXPIRED;
      order.fulfillment_status = FulfillmentStatus.CANCELLED;
    }

    // Ambil nomor WA admin dari Setting untuk tombol wa.me
    const waSetting = await prisma.setting.findUnique({ where: { key: 'admin_whatsapp' } });
    const storeNameSetting = await prisma.setting.findUnique({ where: { key: 'store_name' } });

    const latestPayment = order.payments[0] || null;

    return NextResponse.json({
      order: {
        code: order.code,
        payment_status: order.payment_status,
        payment_method: latestPayment?.method || null,
        payment_provider: latestPayment?.provider || null,
        fulfillment_status: order.fulfillment_status,
        buyer_name: order.buyer_name,
        buyer_phone: order.buyer_phone,
        recipient_name: order.recipient_name,
        recipient_phone: order.recipient_phone,
        address_line: order.address_line,
        zone_name: order.zone.name,
        delivery_date: order.delivery_date,
        delivery_notes: order.delivery_notes,
        card_message: order.card_message,
        subtotal: order.subtotal,
        shipping_fee: order.shipping_fee,
        discount: order.discount,
        total: order.total,
        expires_at: order.expires_at,
        paid_at: order.paid_at,
        needs_attention: order.needs_attention,
        attention_reason: order.attention_reason,
        created_at: order.created_at,
        items: order.items,
        status_history: order.status_history,
      },
      support: {
        admin_whatsapp: normalizeWhatsappNumber(waSetting?.value),
        store_name: storeNameSetting?.value || 'Florist & Hampers Studio',
      },
    });
  } catch (error: any) {
    console.error('Error fetching order status:', error);
    return NextResponse.json({ error: 'Gagal memuat status pesanan' }, { status: 500 });
  }
}
