export interface CustomComponentSelection {
  componentId: string;
  name: string;
  kind: 'ISI' | 'TAMBAHAN';
  unitPrice: number;
  qty: number;
  unitSize: number;
}

export interface CustomOrderItemInput {
  type: 'CUSTOM';
  variantId: string;
  variantName: string;
  basePrice: number;
  components: CustomComponentSelection[];
}

export interface ReadyOrderItemInput {
  type: 'READY';
  productId: string;
  productName: string;
  unitPrice: number;
  qty: number;
}

export type OrderItemInput = CustomOrderItemInput | ReadyOrderItemInput;

export interface PriceCalculationResult {
  items: Array<{
    name: string;
    type: 'READY' | 'CUSTOM';
    unitPrice: number;
    qty: number;
    lineTotal: number;
    components?: Array<{
      name: string;
      kind: 'ISI' | 'TAMBAHAN';
      unitPrice: number;
      qty: number;
      lineTotal: number;
    }>;
  }>;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
}

/**
 * Menghitung line_total untuk item rakitan kustom:
 * line_total = variant.base_price + Σ (component.price × qty)
 */
export function calculateCustomLineTotal(
  basePrice: number,
  components: Array<{ unitPrice: number; qty: number }>
): number {
  const compTotal = components.reduce((sum, c) => sum + Math.round(c.unitPrice) * Math.max(0, Math.floor(c.qty)), 0);
  return Math.round(basePrice) + compTotal;
}

/**
 * Menghitung line_total untuk produk siap beli:
 * line_total = product.price × qty
 */
export function calculateReadyLineTotal(unitPrice: number, qty: number): number {
  return Math.round(unitPrice) * Math.max(0, Math.floor(qty));
}

/**
 * Menghitung total pesanan secara murni dan deterministik:
 * subtotal = Σ line_total
 * total = Math.max(0, subtotal + shippingFee - discount)
 * Semua nilai disimpan dan dihitung dalam integer IDR.
 */
export function calculateOrderPrice(
  items: OrderItemInput[],
  shippingFee: number = 0,
  discount: number = 0
): PriceCalculationResult {
  let subtotal = 0;
  const calculatedItems = items.map((item) => {
    if (item.type === 'CUSTOM') {
      const lineTotal = calculateCustomLineTotal(item.basePrice, item.components);
      subtotal += lineTotal;
      return {
        name: item.variantName,
        type: 'CUSTOM' as const,
        unitPrice: Math.round(item.basePrice),
        qty: 1,
        lineTotal,
        components: item.components.map((c) => ({
          name: c.name,
          kind: c.kind,
          unitPrice: Math.round(c.unitPrice),
          qty: Math.max(0, Math.floor(c.qty)),
          lineTotal: Math.round(c.unitPrice) * Math.max(0, Math.floor(c.qty)),
        })),
      };
    } else {
      const lineTotal = calculateReadyLineTotal(item.unitPrice, item.qty);
      subtotal += lineTotal;
      return {
        name: item.productName,
        type: 'READY' as const,
        unitPrice: Math.round(item.unitPrice),
        qty: Math.max(0, Math.floor(item.qty)),
        lineTotal,
      };
    }
  });

  const validShipping = Math.max(0, Math.round(shippingFee));
  const validDiscount = Math.max(0, Math.round(discount));
  const total = Math.max(0, subtotal + validShipping - validDiscount);

  return {
    items: calculatedItems,
    subtotal,
    shippingFee: validShipping,
    discount: validDiscount,
    total,
  };
}

/**
 * Memvalidasi apakah jumlah unit komponen berada dalam batas kapasitas varian:
 * min_units <= Σ (qty × unit_size) <= capacity_units
 */
export function validateUnitCapacity(
  components: Array<{ kind: 'ISI' | 'TAMBAHAN'; unitSize: number; qty: number }>,
  minUnits: number,
  capacityUnits: number
): { isValid: boolean; usedUnits: number; minUnits: number; capacityUnits: number; error?: string } {
  const usedUnits = components
    .filter((c) => c.kind === 'ISI')
    .reduce((sum, c) => sum + (c.unitSize || 0) * Math.max(0, c.qty), 0);

  if (usedUnits < minUnits) {
    return {
      isValid: false,
      usedUnits,
      minUnits,
      capacityUnits,
      error: `Pilihan isi buket (${usedUnits} unit) masih kurang dari batas minimal ${minUnits} unit.`,
    };
  }

  if (usedUnits > capacityUnits) {
    return {
      isValid: false,
      usedUnits,
      minUnits,
      capacityUnits,
      error: `Pilihan isi buket (${usedUnits} unit) melebihi batas kapasitas maksimal ${capacityUnits} unit.`,
    };
  }

  return {
    isValid: true,
    usedUnits,
    minUnits,
    capacityUnits,
  };
}

export function formatRupiah(amount: number): string {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
}
