import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockOrderCreate = vi.fn();
const mockPaymentCreate = vi.fn();
const mockMidtransCreate = vi.fn();
const mockGetUserSession = vi.fn();

vi.mock('@/lib/user-auth', () => ({
  getUserSession: () => mockGetUserSession(),
}));

vi.mock('@/lib/inventory', () => ({
  reserveDeliverySlot: vi.fn().mockResolvedValue(true),
  reserveProductStock: vi.fn().mockResolvedValue(true),
  reserveComponentStock: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/lib/payments/midtrans', () => ({
  midtransProvider: {
    createTransaction: (...args: unknown[]) => mockMidtransCreate(...args),
  },
}));

vi.mock('@/lib/analytics', () => ({
  track: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    setting: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    deliveryZone: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'zone-1',
        name: 'Zona A',
        fee: 15000,
        is_active: true,
      }),
    },
    product: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'prod-1',
        name: 'Buket Mawar',
        price: 120000,
        stock: 10,
        is_active: true,
      }),
    },
    payment: {
      create: (...args: unknown[]) => mockPaymentCreate(...args),
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
      return fn({
        order: {
          create: (...args: unknown[]) => mockOrderCreate(...args),
        },
      });
    },
  },
}));

import { POST } from '../app/api/orders/route';

function makeOrderRequest(paymentMethod?: string) {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return new NextRequest('http://localhost:3000/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      buyer_name: 'Pembeli Florist',
      buyer_phone: '081234567890',
      buyer_email: 'pembeli@example.com',
      recipient_name: 'Penerima Kado',
      recipient_phone: '081987654321',
      address_line: 'Jl. Melati No. 123, Jakarta',
      zone_id: 'zone-1',
      delivery_date: futureDate,
      ...(paymentMethod ? { payment_method: paymentMethod } : {}),
      items: [{ type: 'READY', productId: 'prod-1', qty: 1 }],
    }),
  });
}

describe('Pilihan Metode Pembayaran Checkout (POST /api/orders)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUserSession.mockResolvedValue({
      id: 'user-1',
      email: 'pembeli@example.com',
      name: 'Pembeli',
      phone: '081234567890',
      address: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockOrderCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'order-1',
      ...data,
    }));
    mockPaymentCreate.mockResolvedValue({ id: 'pay-1' });
    mockMidtransCreate.mockResolvedValue({
      token: 'snap-test-token',
      redirectUrl: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-test-token',
      providerRef: 'snap-test-token',
    });
  });

  it('membuat pesanan COD langsung dengan status NEW tanpa memanggil Midtrans', async () => {
    const res = await POST(makeOrderRequest('COD'));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.paymentMethod).toBe('COD');
    expect(json.paymentProvider).toBe('COD');
    expect(json.snapToken).toBeNull();
    expect(mockMidtransCreate).not.toHaveBeenCalled();

    const orderArg = mockOrderCreate.mock.calls[0][0];
    expect(orderArg.data.fulfillment_status).toBe('NEW');
    expect(orderArg.data.payment_status).toBe('PENDING');

    const paymentArg = mockPaymentCreate.mock.calls[0][0];
    expect(paymentArg.data.provider).toBe('COD');
    expect(paymentArg.data.method).toBe('COD');
  });

  it('membuat pesanan Transfer Bank BCA dengan status WAITING_PAYMENT dan provider BANK_TRANSFER', async () => {
    const res = await POST(makeOrderRequest('BANK_BCA'));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.paymentMethod).toBe('BANK_BCA');
    expect(json.paymentProvider).toBe('BANK_TRANSFER');
    expect(json.snapToken).toBeNull();
    expect(mockMidtransCreate).not.toHaveBeenCalled();

    const orderArg = mockOrderCreate.mock.calls[0][0];
    expect(orderArg.data.fulfillment_status).toBe('WAITING_PAYMENT');
    expect(orderArg.data.payment_status).toBe('PENDING');

    const paymentArg = mockPaymentCreate.mock.calls[0][0];
    expect(paymentArg.data.provider).toBe('BANK_TRANSFER');
    expect(paymentArg.data.method).toBe('BANK_BCA');
  });

  it('membuat pesanan QRIS / E-Wallet dengan provider E_WALLET tanpa memanggil Midtrans', async () => {
    const res = await POST(makeOrderRequest('QRIS'));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.paymentMethod).toBe('QRIS');
    expect(json.paymentProvider).toBe('E_WALLET');
    expect(mockMidtransCreate).not.toHaveBeenCalled();

    const paymentArg = mockPaymentCreate.mock.calls[0][0];
    expect(paymentArg.data.provider).toBe('E_WALLET');
    expect(paymentArg.data.method).toBe('QRIS');
  });

  it('tetap mendukung Midtrans Snap saat metode MIDTRANS dipilih', async () => {
    const res = await POST(makeOrderRequest('MIDTRANS'));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.paymentMethod).toBe('MIDTRANS');
    expect(json.snapToken).toBe('snap-test-token');
    expect(mockMidtransCreate).toHaveBeenCalledTimes(1);
  });

  it('menolak payment_method tidak dikenal dengan status 400', async () => {
    const res = await POST(makeOrderRequest('CRYPTO_UNKNOWN'));
    expect(res.status).toBe(400);
    expect(mockOrderCreate).not.toHaveBeenCalled();
  });
});
