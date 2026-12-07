import { describe, it, expect } from 'vitest';
import {
  calculateCustomLineTotal,
  calculateReadyLineTotal,
  calculateOrderPrice,
  validateUnitCapacity,
  formatRupiah,
  OrderItemInput,
} from '../lib/pricing';

describe('Pricing Engine & Unit Capacity (lib/pricing.ts)', () => {
  it('menghitung line_total custom rakitan: variant.base_price + Σ(component.price * qty)', () => {
    // Buket M: base 125.000
    // Komponen: 3 Mawar Merah @8.000 (24.000) + 1 Cokelat @15.000 (15.000) + 1 Balon @10.000 (10.000)
    // Total = 125.000 + 24.000 + 15.000 + 10.000 = 174.000
    const basePrice = 125000;
    const components = [
      { unitPrice: 8000, qty: 3 },
      { unitPrice: 15000, qty: 1 },
      { unitPrice: 10000, qty: 1 },
    ];
    const total = calculateCustomLineTotal(basePrice, components);
    expect(total).toBe(174000);
  });

  it('menghitung line_total produk siap beli: unitPrice * qty', () => {
    const total = calculateReadyLineTotal(85000, 3);
    expect(total).toBe(255000);
  });

  it('menghitung total pesanan lengkap: subtotal + shippingFee - discount', () => {
    const items: OrderItemInput[] = [
      {
        type: 'CUSTOM',
        variantId: 'var-1',
        variantName: 'Buket S',
        basePrice: 75000,
        components: [
          {
            componentId: 'comp-1',
            name: 'Mawar Merah',
            kind: 'ISI',
            unitPrice: 8000,
            qty: 3,
            unitSize: 1,
          },
          {
            componentId: 'comp-2',
            name: 'Pita Satin',
            kind: 'TAMBAHAN',
            unitPrice: 7000,
            qty: 1,
            unitSize: 0,
          },
        ],
      },
      {
        type: 'READY',
        productId: 'prod-1',
        productName: 'Kotak Kado Ceria Mini',
        unitPrice: 95000,
        qty: 2,
      },
    ];

    // Item 1: 75.000 + (3 * 8.000) + (1 * 7.000) = 106.000
    // Item 2: 95.000 * 2 = 190.000
    // Subtotal: 106.000 + 190.000 = 296.000
    // Shipping: 20.000 (Zona B)
    // Discount: 15.000
    // Total: 296.000 + 20.000 - 15.000 = 301.000
    const result = calculateOrderPrice(items, 20000, 15000);

    expect(result.subtotal).toBe(296000);
    expect(result.shippingFee).toBe(20000);
    expect(result.discount).toBe(15000);
    expect(result.total).toBe(301000);
  });

  it('memastikan total pesanan tidak pernah negatif meski diskon melebihi subtotal', () => {
    const items: OrderItemInput[] = [
      {
        type: 'READY',
        productId: 'prod-1',
        productName: 'Produk Murah',
        unitPrice: 10000,
        qty: 1,
      },
    ];

    const result = calculateOrderPrice(items, 10000, 50000);
    expect(result.total).toBe(0);
  });

  it('memvalidasi kapasitas unit buket (min_units <= usedUnits <= capacity_units)', () => {
    // Varian S: min 3, capacity 5
    // Test 1: Kurang dari min_units (2 unit) -> Tidak valid
    const under = validateUnitCapacity(
      [{ kind: 'ISI', unitSize: 1, qty: 2 }],
      3,
      5
    );
    expect(under.isValid).toBe(false);
    expect(under.usedUnits).toBe(2);

    // Test 2: Pas di batas (3 unit dan 5 unit) -> Valid
    const valid3 = validateUnitCapacity(
      [{ kind: 'ISI', unitSize: 1, qty: 3 }],
      3,
      5
    );
    expect(valid3.isValid).toBe(true);
    expect(valid3.usedUnits).toBe(3);

    const valid5 = validateUnitCapacity(
      [
        { kind: 'ISI', unitSize: 1, qty: 3 },
        { kind: 'ISI', unitSize: 2, qty: 1 }, // Boneka 2 unit
      ],
      3,
      5
    );
    expect(valid5.isValid).toBe(true);
    expect(valid5.usedUnits).toBe(5);

    // Test 3: Melebihi batas (6 unit) -> Tidak valid
    const over = validateUnitCapacity(
      [
        { kind: 'ISI', unitSize: 1, qty: 4 },
        { kind: 'ISI', unitSize: 2, qty: 1 },
      ],
      3,
      5
    );
    expect(over.isValid).toBe(false);
    expect(over.usedUnits).toBe(6);

    // Test 4: Komponen TAMBAHAN tidak menambah unit kapasitas
    const withAddon = validateUnitCapacity(
      [
        { kind: 'ISI', unitSize: 1, qty: 3 },
        { kind: 'TAMBAHAN', unitSize: 0, qty: 5 }, // Pita & Balon tidak makan unit
      ],
      3,
      5
    );
    expect(withAddon.isValid).toBe(true);
    expect(withAddon.usedUnits).toBe(3);
  });

  it('memformat rupiah dengan benar', () => {
    expect(formatRupiah(125000)).toMatch(/Rp125\.000/);
    expect(formatRupiah(0)).toMatch(/Rp0/);
  });
});
