import { prisma } from './prisma';
import { StockEntityType } from '@prisma/client';

export interface ReserveItemRequest {
  type: 'READY' | 'CUSTOM';
  productId?: string;
  qty: number;
  components?: Array<{
    componentId: string;
    qty: number;
  }>;
}

export interface InventoryReservationResult {
  success: boolean;
  error?: string;
  field?: string;
}

/**
 * Memastikan baris DeliveryDay untuk tanggal tertentu ada di database.
 * Jika belum ada, dibuat on-demand menggunakan default_daily_capacity dari Setting.
 */
export async function getOrCreateDeliveryDay(tx: any, dateStr: string) {
  let deliveryDay = await tx.deliveryDay.findUnique({
    where: { date: dateStr },
  });

  if (!deliveryDay) {
    const defaultCapacitySetting = await tx.setting.findUnique({
      where: { key: 'default_daily_capacity' },
    });
    const capacity = defaultCapacitySetting ? parseInt(defaultCapacitySetting.value, 10) : 10;

    deliveryDay = await tx.deliveryDay.create({
      data: {
        date: dateStr,
        capacity: isNaN(capacity) ? 10 : capacity,
        booked_count: 0,
        is_closed: false,
      },
    });
  }

  return deliveryDay;
}

/**
 * Reservasi kuota tanggal pengiriman secara atomik:
 * UPDATE delivery_day SET booked_count = booked_count + 1 WHERE date = :date AND is_closed = false AND booked_count < capacity
 */
export async function reserveDeliverySlot(tx: any, dateStr: string): Promise<boolean> {
  await getOrCreateDeliveryDay(tx, dateStr);

  const updatedCount = await tx.$executeRaw`
    UPDATE delivery_day
       SET booked_count = booked_count + 1,
           updated_at = NOW()
     WHERE date = ${dateStr}
       AND is_closed = false
       AND booked_count < capacity
  `;

  return updatedCount === 1;
}

/**
 * Pelepasan kuota tanggal pengiriman secara atomik
 */
export async function releaseDeliverySlot(tx: any, dateStr: string): Promise<void> {
  await tx.$executeRaw`
    UPDATE delivery_day
       SET booked_count = GREATEST(0, booked_count - 1),
           updated_at = NOW()
     WHERE date = ${dateStr}
  `;
}

/**
 * Reservasi stok komponen secara atomik:
 * UPDATE component SET stock = stock - :qty WHERE id = :id AND (stock IS NULL OR stock >= :qty)
 */
export async function reserveComponentStock(
  tx: any,
  componentId: string,
  qty: number,
  orderId?: string
): Promise<boolean> {
  const comp = await tx.component.findUnique({ where: { id: componentId } });
  if (!comp || !comp.is_active) return false;

  // Jika stock === null, berarti stok tidak terbatas (misal TAMBAHAN pita/balon)
  if (comp.stock === null) return true;

  const affected = await tx.$executeRaw`
    UPDATE component
       SET stock = stock - ${qty},
           updated_at = NOW()
     WHERE id = ${componentId}
       AND is_active = true
       AND (stock >= ${qty})
  `;

  if (affected === 1) {
    await tx.stockMovement.create({
      data: {
        entity_type: StockEntityType.COMPONENT,
        entity_id: componentId,
        delta: -qty,
        reason: 'RESERVATION',
        order_id: orderId,
      },
    });
    return true;
  }
  return false;
}

/**
 * Reservasi stok produk siap beli secara atomik:
 * UPDATE product SET stock = stock - :qty WHERE id = :id AND stock >= :qty
 */
export async function reserveProductStock(
  tx: any,
  productId: string,
  qty: number,
  orderId?: string
): Promise<boolean> {
  const prod = await tx.product.findUnique({ where: { id: productId } });
  if (!prod || !prod.is_active) return false;

  const affected = await tx.$executeRaw`
    UPDATE product
       SET stock = stock - ${qty},
           updated_at = NOW()
     WHERE id = ${productId}
       AND is_active = true
       AND (stock >= ${qty})
  `;

  if (affected === 1) {
    await tx.stockMovement.create({
      data: {
        entity_type: StockEntityType.PRODUCT,
        entity_id: productId,
        delta: -qty,
        reason: 'RESERVATION',
        order_id: orderId,
      },
    });
    return true;
  }
  return false;
}

/**
 * Melepaskan stok dan kuota pesanan secara idempoten (PRD Bagian 10):
 * Menggunakan field `stock_released_at` agar tidak pernah dilepas dua kali.
 */
export async function releaseOrderInventory(orderId: string, reason: 'EXPIRED' | 'CANCELLED' | 'FAILED'): Promise<boolean> {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            components: true,
          },
        },
      },
    });

    if (!order) return false;
    if (order.stock_released_at) {
      // Sudah dilepaskan sebelumnya (idempoten)
      return true;
    }

    // 1. Lepaskan kuota tanggal
    await releaseDeliverySlot(tx, order.delivery_date);

    // 2. Kembalikan stok item
    for (const item of order.items) {
      if (item.type === 'READY' && item.product_id) {
        await tx.$executeRaw`
          UPDATE product
             SET stock = stock + ${item.qty},
                 updated_at = NOW()
           WHERE id = ${item.product_id}
        `;
        await tx.stockMovement.create({
          data: {
            entity_type: StockEntityType.PRODUCT,
            entity_id: item.product_id,
            delta: item.qty,
            reason: `RELEASE_${reason}`,
            order_id: order.id,
          },
        });
      } else if (item.type === 'CUSTOM') {
        for (const comp of item.components) {
          if (comp.component_id) {
            // Periksa apakah komponen memiliki stok terbatas
            const currentComp = await tx.component.findUnique({ where: { id: comp.component_id } });
            if (currentComp && currentComp.stock !== null) {
              await tx.$executeRaw`
                UPDATE component
                   SET stock = stock + ${comp.qty},
                       updated_at = NOW()
                 WHERE id = ${comp.component_id}
              `;
              await tx.stockMovement.create({
                data: {
                  entity_type: StockEntityType.COMPONENT,
                  entity_id: comp.component_id,
                  delta: comp.qty,
                  reason: `RELEASE_${reason}`,
                  order_id: order.id,
                },
              });
            }
          }
        }
      }
    }

    // 3. Tandai stock_released_at
    await tx.order.update({
      where: { id: order.id },
      data: {
        stock_released_at: new Date(),
      },
    });

    return true;
  });
}
