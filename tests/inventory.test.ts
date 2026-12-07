import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../lib/prisma';
import {
  reserveDeliverySlot,
  releaseDeliverySlot,
  reserveComponentStock,
  reserveProductStock,
  releaseOrderInventory,
} from '../lib/inventory';
import { generateOrderCode, generateAccessToken } from '../lib/orders';
import { OrderSource, PaymentStatus, FulfillmentStatus, OrderItemType } from '@prisma/client';

describe('Inventory & Concurrency (lib/inventory.ts)', () => {
  const testDate = '2026-12-31';

  beforeAll(async () => {
    // Siapkan delivery_day untuk pengujian konkurensi dengan kapasitas hanya 1 slot
    await prisma.deliveryDay.upsert({
      where: { date: testDate },
      update: { capacity: 1, booked_count: 0, is_closed: false },
      create: { date: testDate, capacity: 1, booked_count: 0, is_closed: false },
    });
  });

  afterAll(async () => {
    await prisma.deliveryDay.deleteMany({ where: { date: testDate } });
  });

  it('konkurensi slot: dua request bersamaan memesan 1 slot terakhir -> hanya satu yang berhasil', async () => {
    // Reset slot
    await prisma.deliveryDay.update({
      where: { date: testDate },
      data: { booked_count: 0, capacity: 1 },
    });

    // Jalankan 2 reservasi secara paralel
    const [res1, res2] = await Promise.all([
      prisma.$transaction(async (tx) => reserveDeliverySlot(tx, testDate)),
      prisma.$transaction(async (tx) => reserveDeliverySlot(tx, testDate)),
    ]);

    // Tepat satu yang bernilai true dan satu bernilai false
    const successCount = [res1, res2].filter(Boolean).length;
    expect(successCount).toBe(1);

    // Periksa booked_count di DB tepat 1
    const finalDay = await prisma.deliveryDay.findUnique({ where: { date: testDate } });
    expect(finalDay?.booked_count).toBe(1);
  });

  it('konkurensi stok: reservasi stok produk terbatas secara paralel', async () => {
    // Buat produk uji dengan stok tepat 2
    const testProduct = await prisma.product.create({
      data: {
        name: 'Produk Uji Stok Terbatas',
        slug: `test-prod-${Date.now()}`,
        price: 50000,
        stock: 2,
        is_active: true,
      },
    });

    // Coba pesan 2 item dan 1 item secara bersamaan (total butuh 3, stok hanya ada 2)
    const [res1, res2] = await Promise.all([
      prisma.$transaction(async (tx) => reserveProductStock(tx, testProduct.id, 2)),
      prisma.$transaction(async (tx) => reserveProductStock(tx, testProduct.id, 1)),
    ]);

    // Hanya salah satu yang berhasil karena stok tidak mencukupi untuk keduanya
    const successCount = [res1, res2].filter(Boolean).length;
    expect(successCount).toBe(1);

    // Bersihkan
    await prisma.product.delete({ where: { id: testProduct.id } });
  });

  it('pelepasan stok dan slot pesanan bersifat idempoten (tidak dilepas dua kali)', async () => {
    // Siapkan zona dan produk untuk pesanan
    const zone = await prisma.deliveryZone.findFirst();
    const product = await prisma.product.findFirst();

    if (!zone || !product) {
      throw new Error('Zona atau produk seed tidak ditemukan');
    }

    const initialStock = product.stock;

    // Buat pesanan contoh
    const order = await prisma.order.create({
      data: {
        code: generateOrderCode(),
        access_token: generateAccessToken(),
        source: OrderSource.WEB,
        payment_status: PaymentStatus.PENDING,
        fulfillment_status: FulfillmentStatus.WAITING_PAYMENT,
        buyer_name: 'Uji Pembeli',
        buyer_phone: '08123456789',
        recipient_name: 'Uji Penerima',
        recipient_phone: '08123456789',
        address_line: 'Jl. Uji No. 123',
        zone_id: zone.id,
        delivery_date: '2026-12-30',
        subtotal: product.price,
        shipping_fee: zone.fee,
        total: product.price + zone.fee,
        expires_at: new Date(Date.now() + 60 * 60 * 1000),
        items: {
          create: [
            {
              type: OrderItemType.READY,
              product_id: product.id,
              name_snapshot: product.name,
              unit_price_snapshot: product.price,
              qty: 1,
              line_total: product.price,
            },
          ],
        },
      },
    });

    // Potong stok produk 1 untuk simulasi
    await prisma.product.update({
      where: { id: product.id },
      data: { stock: { decrement: 1 } },
    });

    // Pelepasan pertama
    const releasedFirst = await releaseOrderInventory(order.id, 'CANCELLED');
    expect(releasedFirst).toBe(true);

    const stockAfterFirst = await prisma.product.findUnique({ where: { id: product.id } });
    expect(stockAfterFirst?.stock).toBe(initialStock);

    // Pelepasan kedua (idempoten)
    const releasedSecond = await releaseOrderInventory(order.id, 'CANCELLED');
    expect(releasedSecond).toBe(true);

    // Stok TIDAK boleh bertambah lagi
    const stockAfterSecond = await prisma.product.findUnique({ where: { id: product.id } });
    expect(stockAfterSecond?.stock).toBe(initialStock);

    // Bersihkan order uji
    await prisma.order.delete({ where: { id: order.id } });
  });
});
