import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PRISMA_TX_OPTIONS } from '@/lib/prisma-tx';
import { getAdminSession } from '@/lib/auth';
import { generateOrderCode, generateAccessToken } from '@/lib/orders';
import { reserveDeliverySlot, reserveProductStock, reserveComponentStock } from '@/lib/inventory';
import { calculateOrderPrice, OrderItemInput } from '@/lib/pricing';
import { OrderSource, PaymentStatus, FulfillmentStatus, OrderItemType } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('q');
  const status = searchParams.get('status');
  const paymentStatus = searchParams.get('payment_status');
  const needsAttention = searchParams.get('needs_attention');
  const date = searchParams.get('date');

  const where: any = {};

  if (search) {
    where.OR = [
      { code: { contains: search, mode: 'insensitive' } },
      { buyer_name: { contains: search, mode: 'insensitive' } },
      { buyer_phone: { contains: search } },
      { recipient_name: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (status && status !== 'ALL') {
    where.fulfillment_status = status;
  }

  if (paymentStatus && paymentStatus !== 'ALL') {
    where.payment_status = paymentStatus;
  }

  if (needsAttention === 'true') {
    where.needs_attention = true;
  }

  if (date) {
    where.delivery_date = date;
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      zone: true,
      items: {
        include: {
          components: true,
        },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return NextResponse.json(orders);
}

/**
 * Pembuatan Pesanan Manual oleh Admin (PRD D-16 & FR-16):
 * - Dibuat dari awal (mis. pesanan lewat WhatsApp/chat)
 * - Melewati pembayaran Midtrans (langsung berstatus PAID & NEW)
 * - Mendukung diskon manual
 * - Mengikuti aturan reservasi stok dan kuota yang sama persis
 */
export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = await req.json();
    const {
      buyer_name,
      buyer_phone,
      buyer_email,
      recipient_name,
      recipient_phone,
      address_line,
      zone_id,
      delivery_date,
      delivery_notes,
      card_message,
      discount = 0,
      items = [],
    } = data;

    if (!buyer_name || !buyer_phone || !recipient_name || !recipient_phone || !address_line || !zone_id || !delivery_date) {
      return NextResponse.json({ error: 'Seluruh data wajib harus diisi' }, { status: 400 });
    }

    if (items.length === 0) {
      return NextResponse.json({ error: 'Pilih minimal satu item untuk pesanan' }, { status: 400 });
    }

    const zone = await prisma.deliveryZone.findUnique({ where: { id: zone_id } });
    if (!zone) return NextResponse.json({ error: 'Zona pengiriman tidak valid' }, { status: 400 });

    const orderItemsCalculated: OrderItemInput[] = [];
    const itemSnapshots: any[] = [];

    for (const item of items) {
      if (item.type === 'READY') {
        const prod = await prisma.product.findUnique({ where: { id: item.productId } });
        if (!prod) return NextResponse.json({ error: `Produk ID ${item.productId} tidak ditemukan` }, { status: 400 });
        if (prod.stock < item.qty) {
          return NextResponse.json({ error: `Stok produk "${prod.name}" hanya tersisa ${prod.stock}` }, { status: 400 });
        }

        orderItemsCalculated.push({
          type: 'READY',
          productId: prod.id,
          productName: prod.name,
          unitPrice: prod.price,
          qty: item.qty,
        });

        itemSnapshots.push({
          type: OrderItemType.READY,
          product_id: prod.id,
          name_snapshot: prod.name,
          unit_price_snapshot: prod.price,
          qty: item.qty,
          line_total: prod.price * item.qty,
        });
      } else if (item.type === 'CUSTOM') {
        const variant = await prisma.variant.findUnique({
          where: { id: item.variantId },
          include: { box_type: true },
        });
        if (!variant) return NextResponse.json({ error: 'Varian tidak ditemukan' }, { status: 400 });

        const compSelections = [];
        const compSnapshots = [];

        for (const compInput of item.components || []) {
          const comp = await prisma.component.findUnique({ where: { id: compInput.componentId } });
          if (!comp) return NextResponse.json({ error: 'Komponen tidak ditemukan' }, { status: 400 });
          if (comp.stock !== null && comp.stock < compInput.qty) {
            return NextResponse.json({ error: `Stok komponen "${comp.name}" tidak mencukupi` }, { status: 400 });
          }

          compSelections.push({
            componentId: comp.id,
            name: comp.name,
            kind: comp.kind,
            unitPrice: comp.price,
            qty: compInput.qty,
            unitSize: comp.unit_size,
          });

          compSnapshots.push({
            component_id: comp.id,
            name_snapshot: comp.name,
            kind: comp.kind,
            unit_price_snapshot: comp.price,
            qty: compInput.qty,
            line_total: comp.price * compInput.qty,
          });
        }

        const variantName = `${variant.box_type.name} - ${variant.name}`;
        orderItemsCalculated.push({
          type: 'CUSTOM',
          variantId: variant.id,
          variantName,
          basePrice: variant.base_price,
          components: compSelections,
        });

        const lineTotal = variant.base_price + compSnapshots.reduce((s, c) => s + c.line_total, 0);
        itemSnapshots.push({
          type: OrderItemType.CUSTOM,
          variant_id: variant.id,
          name_snapshot: variantName,
          unit_price_snapshot: variant.base_price,
          qty: 1,
          line_total: lineTotal,
          components: compSnapshots,
        });
      }
    }

    const pricing = calculateOrderPrice(orderItemsCalculated, zone.fee, Math.max(0, parseInt(discount, 10) || 0));

    const orderCode = generateOrderCode();
    const accessToken = generateAccessToken();

    // Jalankan transaksi reservasi atomik
    const newOrder = await prisma.$transaction(async (tx) => {
      // 1. Reservasi slot tanggal
      const slotOk = await reserveDeliverySlot(tx, delivery_date);
      if (!slotOk) {
        throw new Error('Kapasitas tanggal pengiriman sudah penuh atau tanggal ditutup.');
      }

      // 2. Reservasi stok
      for (const item of items) {
        if (item.type === 'READY') {
          const ok = await reserveProductStock(tx, item.productId, item.qty);
          if (!ok) throw new Error('Stok produk tidak mencukupi saat proses pembuatan.');
        } else if (item.type === 'CUSTOM') {
          for (const c of item.components || []) {
            const ok = await reserveComponentStock(tx, c.componentId, c.qty);
            if (!ok) throw new Error('Stok komponen tidak mencukupi saat proses pembuatan.');
          }
        }
      }

      // 3. Buat Order berstatus PAID & NEW (manual oleh admin)
      return await tx.order.create({
        data: {
          code: orderCode,
          access_token: accessToken,
          source: OrderSource.MANUAL,
          payment_status: PaymentStatus.PAID,
          fulfillment_status: FulfillmentStatus.NEW,
          buyer_name,
          buyer_phone,
          buyer_email: buyer_email || null,
          recipient_name,
          recipient_phone,
          address_line,
          zone_id,
          delivery_notes: delivery_notes || null,
          delivery_date,
          card_message: card_message || null,
          subtotal: pricing.subtotal,
          shipping_fee: pricing.shippingFee,
          discount: pricing.discount,
          total: pricing.total,
          expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Manual order tidak kedaluwarsa
          paid_at: new Date(),
          items: {
            create: itemSnapshots.map((item) => ({
              type: item.type,
              product_id: item.product_id || null,
              variant_id: item.variant_id || null,
              name_snapshot: item.name_snapshot,
              unit_price_snapshot: item.unit_price_snapshot,
              qty: item.qty,
              line_total: item.line_total,
              components: item.components
                ? {
                    create: item.components.map((c: any) => ({
                      component_id: c.component_id,
                      name_snapshot: c.name_snapshot,
                      kind: c.kind,
                      unit_price_snapshot: c.unit_price_snapshot,
                      qty: c.qty,
                      line_total: c.line_total,
                    })),
                  }
                : undefined,
            })),
          },
          status_history: {
            create: [
              {
                field: 'payment',
                from_status: PaymentStatus.PENDING,
                to_status: PaymentStatus.PAID,
                actor: `ADMIN (${session.email})`,
                note: 'Pesanan manual dibuat oleh admin (pembayaran langsung diverifikasi)',
              },
              {
                field: 'fulfillment',
                from_status: FulfillmentStatus.WAITING_PAYMENT,
                to_status: FulfillmentStatus.NEW,
                actor: `ADMIN (${session.email})`,
                note: 'Pesanan masuk ke antrean perakitan',
              },
            ],
          },
        },
      });
    }, PRISMA_TX_OPTIONS);

    return NextResponse.json(newOrder, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal membuat pesanan manual' }, { status: 400 });
  }
}
