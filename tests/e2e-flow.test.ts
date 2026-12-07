import { describe, it, expect } from 'vitest';
import { prisma } from '../lib/prisma';
import { calculateOrderPrice, validateUnitCapacity } from '../lib/pricing';
import {
  reserveDeliverySlot,
  reserveComponentStock,
  reserveProductStock,
  releaseOrderInventory,
} from '../lib/inventory';
import {
  generateOrderCode,
  generateAccessToken,
  isValidPaymentTransition,
  isValidFulfillmentTransition,
} from '../lib/orders';
import { MidtransProvider } from '../lib/payments/midtrans';
import crypto from 'crypto';
import { OrderSource, PaymentStatus, FulfillmentStatus, OrderItemType } from '@prisma/client';

describe('End-to-End Business Flow (PRD Section 20 & 21)', () => {
  const provider = new MidtransProvider();
  const serverKey = process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-EXAMPLE_KEY_TEST';

  it('alur lengkap: katalog -> perakit -> checkout transaksi -> webhook bayar -> lacak -> admin ubah status hingga DONE', async () => {
    // 1. Ambil Varian Buket M dan Komponen dari Seed
    const boxType = await prisma.boxType.findUnique({
      where: { slug: 'buket' },
      include: { variants: true },
    });
    expect(boxType).toBeDefined();

    const variantM = boxType?.variants.find((v) => v.name.includes('M'));
    expect(variantM).toBeDefined();

    const zone = await prisma.deliveryZone.findFirst({ where: { name: { contains: 'Zona A' } } });
    expect(zone).toBeDefined();

    const flower = await prisma.component.findFirst({ where: { name: { contains: 'Mawar Merah' } } });
    const chocolate = await prisma.component.findFirst({ where: { name: { contains: 'Cokelat' } } });
    const ribbon = await prisma.component.findFirst({ where: { name: { contains: 'Pita' } } });

    expect(flower).toBeDefined();
    expect(chocolate).toBeDefined();
    expect(ribbon).toBeDefined();

    const initialFlowerStock = flower!.stock!;

    // 2. Simulasi Perakit: 5 Mawar (5 unit) + 1 Cokelat (1 unit) = 6 unit (Valid untuk Buket M kapasitas 5-10)
    const selectedComponents = [
      { componentId: flower!.id, name: flower!.name, kind: flower!.kind, unitPrice: flower!.price, qty: 5, unitSize: flower!.unit_size },
      { componentId: chocolate!.id, name: chocolate!.name, kind: chocolate!.kind, unitPrice: chocolate!.price, qty: 1, unitSize: chocolate!.unit_size },
      { componentId: ribbon!.id, name: ribbon!.name, kind: ribbon!.kind, unitPrice: ribbon!.price, qty: 1, unitSize: ribbon!.unit_size },
    ];

    const capacityCheck = validateUnitCapacity(selectedComponents, variantM!.min_units, variantM!.capacity_units);
    expect(capacityCheck.isValid).toBe(true);
    expect(capacityCheck.usedUnits).toBe(6);

    // 3. Kalkulasi Harga: variant.base_price + sum(comp) + ongkir
    const pricing = calculateOrderPrice(
      [
        {
          type: 'CUSTOM',
          variantId: variantM!.id,
          variantName: `${boxType!.name} - ${variantM!.name}`,
          basePrice: variantM!.base_price,
          components: selectedComponents,
        },
      ],
      zone!.fee,
      0
    );

    expect(pricing.subtotal).toBe(
      variantM!.base_price + 5 * flower!.price + 1 * chocolate!.price + 1 * ribbon!.price
    );
    expect(pricing.total).toBe(pricing.subtotal + zone!.fee);

    // 4. Buat Pesanan Transaksional (Database Transaction)
    const deliveryDate = '2026-12-25';
    const orderCode = generateOrderCode();
    const accessToken = generateAccessToken();

    const createdOrder = await prisma.$transaction(async (tx) => {
      // 4a. Slot reservasi
      const slotOk = await reserveDeliverySlot(tx, deliveryDate);
      expect(slotOk).toBe(true);

      // 4b. Stok reservasi
      const stockOk1 = await reserveComponentStock(tx, flower!.id, 5);
      const stockOk2 = await reserveComponentStock(tx, chocolate!.id, 1);
      const stockOk3 = await reserveComponentStock(tx, ribbon!.id, 1);
      expect(stockOk1 && stockOk2 && stockOk3).toBe(true);

      // 4c. Create Order
      return await tx.order.create({
        data: {
          code: orderCode,
          access_token: accessToken,
          source: OrderSource.WEB,
          payment_status: PaymentStatus.PENDING,
          fulfillment_status: FulfillmentStatus.WAITING_PAYMENT,
          buyer_name: 'Budi Hartono',
          buyer_phone: '081234567890',
          buyer_email: 'budi@test.com',
          recipient_name: 'Siti Aminah',
          recipient_phone: '081987654321',
          address_line: 'Jl. Melati No. 45',
          zone_id: zone!.id,
          delivery_date: deliveryDate,
          card_message: 'Selamat Hari Spesial untuk Siti!',
          subtotal: pricing.subtotal,
          shipping_fee: pricing.shippingFee,
          total: pricing.total,
          expires_at: new Date(Date.now() + 60 * 60 * 1000),
          items: {
            create: [
              {
                type: OrderItemType.CUSTOM,
                variant_id: variantM!.id,
                name_snapshot: `${boxType!.name} - ${variantM!.name}`,
                unit_price_snapshot: variantM!.base_price,
                qty: 1,
                line_total: pricing.subtotal,
                components: {
                  create: selectedComponents.map((c) => ({
                    component_id: c.componentId,
                    name_snapshot: c.name,
                    kind: c.kind,
                    unit_price_snapshot: c.unitPrice,
                    qty: c.qty,
                    line_total: c.unitPrice * c.qty,
                  })),
                },
              },
            ],
          },
          status_history: {
            create: {
              field: 'fulfillment',
              from_status: '',
              to_status: FulfillmentStatus.WAITING_PAYMENT,
              actor: 'SYSTEM',
              note: 'Pesanan dibuat oleh pembeli',
            },
          },
        },
      });
    });

    expect(createdOrder.id).toBeDefined();

    // Verifikasi stok bunga terpotong 5
    const flowerAfter = await prisma.component.findUnique({ where: { id: flower!.id } });
    expect(flowerAfter?.stock).toBe(initialFlowerStock - 5);

    // 5. Simulasi Webhook Pembayaran Midtrans: Settlement (PAID)
    const grossAmountStr = `${pricing.total}.00`;
    const rawSig = `${orderCode}200${grossAmountStr}${serverKey}`;
    const signature = crypto.createHash('sha512').update(rawSig).digest('hex');

    const webhookPayload = {
      order_id: orderCode,
      status_code: '200',
      gross_amount: grossAmountStr,
      signature_key: signature,
      transaction_status: 'settlement',
      payment_type: 'qris',
      settlement_time: '2026-11-24 15:00:00',
    };

    expect(provider.verifySignature(webhookPayload)).toBe(true);

    // Proses transisi webhook ke database
    await prisma.order.update({
      where: { id: createdOrder.id },
      data: {
        payment_status: PaymentStatus.PAID,
        fulfillment_status: FulfillmentStatus.NEW,
        paid_at: new Date(),
      },
    });

    await prisma.orderStatusHistory.create({
      data: {
        order_id: createdOrder.id,
        field: 'payment',
        from_status: PaymentStatus.PENDING,
        to_status: PaymentStatus.PAID,
        actor: 'MIDTRANS_WEBHOOK',
        note: 'Pembayaran settlement qris berhasil',
      },
    });

    // 6. Pembeli Lacak Pesanan dengan Kode + 4 digit HP ('7890')
    const trackOrder = await prisma.order.findUnique({
      where: { code: orderCode },
      select: { buyer_phone: true, payment_status: true, fulfillment_status: true },
    });
    expect(trackOrder?.buyer_phone.endsWith('7890')).toBe(true);
    expect(trackOrder?.payment_status).toBe(PaymentStatus.PAID);
    expect(trackOrder?.fulfillment_status).toBe(FulfillmentStatus.NEW);

    // 7. Admin Memproses Status: NEW -> PREPARING -> SHIPPED -> DONE
    // Transisi 1: NEW -> PREPARING
    expect(isValidFulfillmentTransition(FulfillmentStatus.NEW, FulfillmentStatus.PREPARING)).toBe(true);
    await prisma.order.update({
      where: { id: createdOrder.id },
      data: { fulfillment_status: FulfillmentStatus.PREPARING },
    });

    // Transisi 2: PREPARING -> SHIPPED
    expect(isValidFulfillmentTransition(FulfillmentStatus.PREPARING, FulfillmentStatus.SHIPPED)).toBe(true);
    await prisma.order.update({
      where: { id: createdOrder.id },
      data: { fulfillment_status: FulfillmentStatus.SHIPPED },
    });

    // Transisi 3: SHIPPED -> DONE
    expect(isValidFulfillmentTransition(FulfillmentStatus.SHIPPED, FulfillmentStatus.DONE)).toBe(true);
    await prisma.order.update({
      where: { id: createdOrder.id },
      data: { fulfillment_status: FulfillmentStatus.DONE },
    });

    const finalOrder = await prisma.order.findUnique({ where: { id: createdOrder.id } });
    expect(finalOrder?.fulfillment_status).toBe(FulfillmentStatus.DONE);
    expect(finalOrder?.payment_status).toBe(PaymentStatus.PAID);

    // Bersihkan data tes
    await prisma.order.delete({ where: { id: createdOrder.id } });
    // Kembalikan stok bunga
    await prisma.component.update({
      where: { id: flower!.id },
      data: { stock: initialFlowerStock },
    });
  });
});
