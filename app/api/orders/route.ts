import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PRISMA_TX_OPTIONS } from '@/lib/prisma-tx';
import { generateOrderCode, generateAccessToken } from '@/lib/orders';
import { calculateOrderPrice, validateUnitCapacity, OrderItemInput } from '@/lib/pricing';
import { reserveDeliverySlot, reserveComponentStock, reserveProductStock } from '@/lib/inventory';
import { midtransProvider } from '@/lib/payments/midtrans';
import { PAYMENT_METHOD_CODES, getPaymentMethodConfig } from '@/lib/payments/methods';
import { track } from '@/lib/analytics';
import { getUserSession } from '@/lib/user-auth';
import { z } from 'zod';
import { OrderSource, PaymentStatus, FulfillmentStatus, OrderItemType } from '@prisma/client';

const orderCreateSchema = z.object({
  buyer_name: z.string().min(1, 'Nama pembeli wajib diisi'),
  buyer_phone: z.string().min(8, 'Nomor HP pembeli wajib diisi'),
  buyer_email: z.string().email('Format email tidak valid').optional().or(z.literal('')),
  recipient_name: z.string().min(1, 'Nama penerima wajib diisi'),
  recipient_phone: z.string().min(8, 'Nomor HP penerima wajib diisi'),
  address_line: z.string().min(5, 'Alamat pengiriman lengkap wajib diisi'),
  zone_id: z.string().min(1, 'Zona pengiriman wajib dipilih'),
  delivery_notes: z.string().optional(),
  delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
  card_message: z.string().optional(),
  payment_method: z.enum(PAYMENT_METHOD_CODES).optional().default('MIDTRANS'),
  items: z.array(
    z.discriminatedUnion('type', [
      z.object({
        type: z.literal('CUSTOM'),
        variantId: z.string(),
        components: z.array(
          z.object({
            componentId: z.string(),
            qty: z.number().int().min(1),
          })
        ),
      }),
      z.object({
        type: z.literal('READY'),
        productId: z.string(),
        qty: z.number().int().min(1),
      }),
    ])
  ).min(1, 'Keranjang pesanan tidak boleh kosong'),
});

export async function POST(req: NextRequest) {
  try {
    let sessionUser;
    try {
      sessionUser = await getUserSession();
    } catch (authErr: unknown) {
      const message =
        authErr instanceof Error && authErr.message.includes('USER_SESSION_SECRET')
          ? authErr.message
          : 'Gagal memeriksa sesi pengguna.';
      return NextResponse.json({ error: message }, { status: 500 });
    }

    if (!sessionUser) {
      return NextResponse.json(
        { error: 'Silakan masuk ke akun Anda terlebih dahulu untuk melanjutkan checkout.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = orderCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data pesanan tidak valid', details: parsed.error.format() }, { status: 400 });
    }

    const data = parsed.data;

    // 1. Validasi lead time tanggal kirim (WIB)
    const leadTimeSetting = await prisma.setting.findUnique({ where: { key: 'lead_time_days' } });
    const leadDays = leadTimeSetting ? parseInt(leadTimeSetting.value, 10) : 1;

    const now = new Date();
    const wibOffset = 7 * 60;
    const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
    const wibNow = new Date(utcTime + wibOffset * 60000);
    const minDateObj = new Date(wibNow);
    minDateObj.setDate(minDateObj.getDate() + leadDays);
    const minDateStr = minDateObj.toISOString().split('T')[0];

    if (data.delivery_date < minDateStr) {
      return NextResponse.json({
        error: `Tanggal pengiriman terdekat yang dapat dipilih adalah ${minDateStr} (H+${leadDays}).`,
      }, { status: 400 });
    }

    // 2. Validasi zona pengiriman
    const zone = await prisma.deliveryZone.findUnique({ where: { id: data.zone_id } });
    if (!zone || !zone.is_active) {
      return NextResponse.json({ error: 'Zona pengiriman yang dipilih tidak aktif atau tidak ditemukan' }, { status: 400 });
    }

    // 3. Validasi batas kartu ucapan
    const cardMaxSetting = await prisma.setting.findUnique({ where: { key: 'card_max_chars' } });
    const maxChars = cardMaxSetting ? parseInt(cardMaxSetting.value, 10) : 200;
    if (data.card_message && data.card_message.length > maxChars) {
      return NextResponse.json({
        error: `Pesan kartu ucapan maksimal ${maxChars} karakter.`,
      }, { status: 400 });
    }

    // 4. Hitung TTL reservasi (default 60 menit dari Setting)
    const paymentMethodConfig = getPaymentMethodConfig(data.payment_method) || getPaymentMethodConfig('MIDTRANS')!;
    const isCod = paymentMethodConfig.code === 'COD';
    const ttlSetting = await prisma.setting.findUnique({ where: { key: 'reservation_ttl_minutes' } });
    const ttlMinutes = ttlSetting ? parseInt(ttlSetting.value, 10) : 60;
    const expiresAt = isCod
      ? new Date(new Date(`${data.delivery_date}T23:59:59+07:00`).getTime() + 7 * 24 * 60 * 60 * 1000)
      : new Date(Date.now() + ttlMinutes * 60 * 1000);
    const initialFulfillmentStatus = isCod ? FulfillmentStatus.NEW : FulfillmentStatus.WAITING_PAYMENT;
    const initialHistoryNote = isCod
      ? 'Pesanan COD dibuat oleh pembeli (bayar saat diterima)'
      : `Pesanan dibuat oleh pembeli (${paymentMethodConfig.label})`;

    // 5. Verifikasi komponen & produk dan siapkan input harga
    const orderItemsCalculated: OrderItemInput[] = [];
    const itemSnapshots: any[] = [];

    for (const item of data.items) {
      if (item.type === 'READY') {
        const prod = await prisma.product.findUnique({ where: { id: item.productId } });
        if (!prod || !prod.is_active) {
          return NextResponse.json({ error: 'Produk tidak ditemukan atau nonaktif' }, { status: 400 });
        }
        if (prod.stock < item.qty) {
          return NextResponse.json({
            error: `Stok produk "${prod.name}" tersisa ${prod.stock}, tidak mencukupi untuk pemesanan ${item.qty} item.`,
          }, { status: 400 });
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
        if (!variant || !variant.is_active) {
          return NextResponse.json({ error: 'Varian rakitan tidak ditemukan atau nonaktif' }, { status: 400 });
        }

        const compSelections = [];
        const compSnapshots = [];
        for (const compInput of item.components) {
          const comp = await prisma.component.findUnique({ where: { id: compInput.componentId } });
          if (!comp || !comp.is_active) {
            return NextResponse.json({ error: 'Komponen buket tidak valid atau nonaktif' }, { status: 400 });
          }
          if (comp.stock !== null && comp.stock < compInput.qty) {
            return NextResponse.json({
              error: `Stok komponen "${comp.name}" tersisa ${comp.stock}, tidak mencukupi.`,
            }, { status: 400 });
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

        const capCheck = validateUnitCapacity(compSelections, variant.min_units, variant.capacity_units);
        if (!capCheck.isValid) {
          return NextResponse.json({ error: capCheck.error }, { status: 400 });
        }

        const variantFullName = `${variant.box_type.name} - ${variant.name}`;
        orderItemsCalculated.push({
          type: 'CUSTOM',
          variantId: variant.id,
          variantName: variantFullName,
          basePrice: variant.base_price,
          components: compSelections,
        });

        const lineTotal = variant.base_price + compSnapshots.reduce((s, c) => s + c.line_total, 0);
        itemSnapshots.push({
          type: OrderItemType.CUSTOM,
          variant_id: variant.id,
          name_snapshot: variantFullName,
          unit_price_snapshot: variant.base_price,
          qty: 1,
          line_total: lineTotal,
          components: compSnapshots,
        });
      }
    }

    // Hitung total harga server
    const pricing = calculateOrderPrice(orderItemsCalculated, zone.fee, 0);

    const orderCode = generateOrderCode();
    const accessToken = generateAccessToken();

    // 6. Jalankan Transaksi database PRD Bagian 10:
    // (Slot tanggal atomik, Stok produk/komponen atomik, Simpan Order & Items)
    const newOrder = await prisma.$transaction(async (tx) => {
      // 6a. Reservasi slot tanggal
      const slotOk = await reserveDeliverySlot(tx, data.delivery_date);
      if (!slotOk) {
        throw new Error('SLOT_FULL: Kuota pengiriman untuk tanggal yang dipilih sudah penuh atau ditutup.');
      }

      // 6b. Reservasi stok tiap komponen / produk
      for (const item of data.items) {
        if (item.type === 'READY') {
          const ok = await reserveProductStock(tx, item.productId, item.qty);
          if (!ok) {
            throw new Error(`STOCK_OUT: Stok produk "${item.productId}" tidak mencukupi saat proses reservasi.`);
          }
        } else if (item.type === 'CUSTOM') {
          for (const c of item.components) {
            const ok = await reserveComponentStock(tx, c.componentId, c.qty);
            if (!ok) {
              throw new Error(`STOCK_OUT: Stok komponen "${c.componentId}" tidak mencukupi saat proses reservasi.`);
            }
          }
        }
      }

      // 6c. Simpan Order
      const createdOrder = await tx.order.create({
        data: {
          code: orderCode,
          access_token: accessToken,
          source: OrderSource.WEB,
          payment_status: PaymentStatus.PENDING,
          fulfillment_status: initialFulfillmentStatus,
          userId: sessionUser.id,
          buyer_name: data.buyer_name,
          buyer_phone: data.buyer_phone,
          buyer_email: data.buyer_email || null,
          recipient_name: data.recipient_name,
          recipient_phone: data.recipient_phone,
          address_line: data.address_line,
          zone_id: data.zone_id,
          delivery_notes: data.delivery_notes || null,
          delivery_date: data.delivery_date,
          card_message: data.card_message || null,
          subtotal: pricing.subtotal,
          shipping_fee: pricing.shippingFee,
          discount: 0,
          total: pricing.total,
          expires_at: expiresAt,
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
            create: {
              field: 'fulfillment',
              from_status: '',
              to_status: initialFulfillmentStatus,
              actor: 'SYSTEM',
              note: initialHistoryNote,
            },
          },
        },
      });

      return createdOrder;
    }, PRISMA_TX_OPTIONS);

    // 7. Buat transaksi pembayaran sesuai metode yang dipilih
    let snapToken: string | null = null;
    let redirectUrl: string | null = null;

    if (paymentMethodConfig.provider === 'MIDTRANS') {
      const itemDetails = pricing.items.map((item, idx) => ({
        id: `item-${idx + 1}`,
        name: item.name.slice(0, 50),
        price: item.type === 'CUSTOM' ? item.lineTotal : item.unitPrice,
        quantity: item.type === 'CUSTOM' ? 1 : item.qty,
      }));

      if (pricing.shippingFee > 0) {
        itemDetails.push({
          id: 'shipping-fee',
          name: `Ongkos Kirim (${zone.name})`.slice(0, 50),
          price: pricing.shippingFee,
          quantity: 1,
        });
      }

      const paymentResult = await midtransProvider.createTransaction({
        orderCode: newOrder.code,
        grossAmount: newOrder.total,
        buyerName: newOrder.buyer_name,
        buyerEmail: newOrder.buyer_email,
        buyerPhone: newOrder.buyer_phone,
        itemDetails,
      });

      snapToken = paymentResult.token ?? null;
      redirectUrl = paymentResult.redirectUrl ?? null;

      await prisma.payment.create({
        data: {
          order_id: newOrder.id,
          provider: 'MIDTRANS',
          provider_ref: paymentResult.providerRef,
          method: 'MIDTRANS',
          amount: newOrder.total,
          status: 'PENDING',
        },
      });
    } else {
      await prisma.payment.create({
        data: {
          order_id: newOrder.id,
          provider: paymentMethodConfig.provider,
          provider_ref: `${paymentMethodConfig.code}-${newOrder.code}`,
          method: paymentMethodConfig.code,
          amount: newOrder.total,
          status: 'PENDING',
        },
      });
    }

    // Catat analytics event
    await track('payment_started', {
      order_code: newOrder.code,
      total: newOrder.total,
      payment_method: paymentMethodConfig.code,
    });

    return NextResponse.json({
      success: true,
      orderCode: newOrder.code,
      accessToken: newOrder.access_token,
      paymentMethod: paymentMethodConfig.code,
      paymentProvider: paymentMethodConfig.provider,
      snapToken,
      redirectUrl,
      total: newOrder.total,
      expiresAt: newOrder.expires_at,
    });
  } catch (error: any) {
    console.error('Order creation error:', error);
    if (error.message?.startsWith('SLOT_FULL:')) {
      return NextResponse.json({ error: error.message.replace('SLOT_FULL: ', '') }, { status: 409 });
    }
    if (error.message?.startsWith('STOCK_OUT:')) {
      return NextResponse.json({ error: error.message.replace('STOCK_OUT: ', '') }, { status: 409 });
    }
    return NextResponse.json({ error: error.message || 'Gagal memproses pesanan' }, { status: 500 });
  }
}
