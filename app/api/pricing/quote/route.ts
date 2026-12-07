import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateOrderPrice, validateUnitCapacity, OrderItemInput } from '@/lib/pricing';
import { z } from 'zod';

const quoteSchema = z.object({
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
  ),
  zoneId: z.string().optional(),
  cardMessage: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = quoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data quote tidak valid', details: parsed.error.format() }, { status: 400 });
    }

    const { items: inputItems, zoneId, cardMessage } = parsed.data;

    // 1. Validasi kartu ucapan (card_max_chars)
    const cardMaxSetting = await prisma.setting.findUnique({ where: { key: 'card_max_chars' } });
    const maxChars = cardMaxSetting ? parseInt(cardMaxSetting.value, 10) : 200;
    if (cardMessage && cardMessage.length > maxChars) {
      return NextResponse.json({
        error: `Pesan kartu ucapan melebihi batas maksimal ${maxChars} karakter (saat ini ${cardMessage.length} karakter).`,
      }, { status: 400 });
    }

    // 2. Ambil ongkos kirim zona
    let shippingFee = 0;
    if (zoneId) {
      const zone = await prisma.deliveryZone.findUnique({ where: { id: zoneId } });
      if (zone && zone.is_active) {
        shippingFee = zone.fee;
      }
    }

    // 3. Bangun dan verifikasi setiap item dari database asli (server authority)
    const orderItems: OrderItemInput[] = [];

    for (const item of inputItems) {
      if (item.type === 'READY') {
        const prod = await prisma.product.findUnique({ where: { id: item.productId } });
        if (!prod || !prod.is_active) {
          return NextResponse.json({ error: 'Produk yang dipilih tidak ditemukan atau nonaktif' }, { status: 400 });
        }
        if (prod.stock < item.qty) {
          return NextResponse.json({
            error: `Stok produk "${prod.name}" tersisa ${prod.stock}, tidak mencukupi untuk ${item.qty} buah.`,
          }, { status: 400 });
        }

        orderItems.push({
          type: 'READY',
          productId: prod.id,
          productName: prod.name,
          unitPrice: prod.price,
          qty: item.qty,
        });
      } else if (item.type === 'CUSTOM') {
        const variant = await prisma.variant.findUnique({
          where: { id: item.variantId },
          include: { box_type: true },
        });

        if (!variant || !variant.is_active) {
          return NextResponse.json({ error: 'Varian buket/kado tidak ditemukan atau nonaktif' }, { status: 400 });
        }

        const componentSelections = [];
        for (const compInput of item.components) {
          const comp = await prisma.component.findUnique({ where: { id: compInput.componentId } });
          if (!comp || !comp.is_active) {
            return NextResponse.json({ error: 'Salah satu komponen buket tidak ditemukan atau nonaktif' }, { status: 400 });
          }
          if (comp.stock !== null && comp.stock < compInput.qty) {
            return NextResponse.json({
              error: `Stok komponen "${comp.name}" tersisa ${comp.stock}, tidak mencukupi untuk ${compInput.qty}.`,
            }, { status: 400 });
          }
          if (comp.max_qty_per_item && compInput.qty > comp.max_qty_per_item) {
            return NextResponse.json({
              error: `Maksimal jumlah "${comp.name}" per rakitan adalah ${comp.max_qty_per_item}.`,
            }, { status: 400 });
          }

          componentSelections.push({
            componentId: comp.id,
            name: comp.name,
            kind: comp.kind,
            unitPrice: comp.price,
            qty: compInput.qty,
            unitSize: comp.unit_size,
          });
        }

        // Validasi batas kapasitas unit
        const capacityCheck = validateUnitCapacity(
          componentSelections,
          variant.min_units,
          variant.capacity_units
        );

        if (!capacityCheck.isValid) {
          return NextResponse.json({
            error: capacityCheck.error,
            capacityCheck,
          }, { status: 400 });
        }

        orderItems.push({
          type: 'CUSTOM',
          variantId: variant.id,
          variantName: `${variant.box_type.name} - ${variant.name}`,
          basePrice: variant.base_price,
          components: componentSelections,
        });
      }
    }

    const priceResult = calculateOrderPrice(orderItems, shippingFee, 0);

    return NextResponse.json({
      success: true,
      ...priceResult,
    });
  } catch (error: any) {
    console.error('Error in pricing quote:', error);
    return NextResponse.json({ error: 'Gagal menghitung penawaran harga' }, { status: 500 });
  }
}
