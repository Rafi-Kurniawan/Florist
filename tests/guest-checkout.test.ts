import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockOrderCreate = vi.fn();
const mockPaymentCreate = vi.fn();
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
    createTransaction: vi.fn().mockResolvedValue({
      token: 'snap-test-token',
      redirectUrl: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-test-token',
      providerRef: 'snap-test-token',
    }),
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
        fee: 10000,
        is_active: true,
      }),
    },
    product: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'prod-1',
        name: 'Buket Mawar',
        price: 100000,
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

function makeOrderRequest(extraBody: Record<string, unknown> = {}) {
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
      items: [{ type: 'READY', productId: 'prod-1', qty: 1 }],
      ...extraBody,
    }),
  });
}

describe('Wajib Login User saat Checkout (POST /api/orders)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrderCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'order-1',
      ...data,
    }));
    mockPaymentCreate.mockResolvedValue({ id: 'pay-1' });
  });

  it('menolak checkout tanpa login dengan status 401 dan tidak membuat pesanan', async () => {
    mockGetUserSession.mockResolvedValue(null);

    const res = await POST(makeOrderRequest({ userId: 'spoofed-user-id' }));
    expect(res.status).toBe(401);
    expect(mockOrderCreate).not.toHaveBeenCalled();
  });

  it('menolak checkout dengan status 500 jika USER_SESSION_SECRET belum diatur', async () => {
    mockGetUserSession.mockRejectedValue(
      new Error('Konfigurasi USER_SESSION_SECRET belum diatur di environment.')
    );

    const res = await POST(makeOrderRequest());
    expect(res.status).toBe(500);
    expect(mockOrderCreate).not.toHaveBeenCalled();
  });

  it('mengizinkan checkout untuk user yang login dan memakai userId dari sesi server', async () => {
    mockGetUserSession.mockResolvedValue({
      id: 'user-terautentikasi-1',
      email: 'pembeli@example.com',
      name: 'Pembeli Login',
      phone: '081234567890',
      address: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await POST(makeOrderRequest({ userId: 'spoofed-other-user' }));
    expect(res.status).toBe(200);

    expect(mockOrderCreate).toHaveBeenCalledTimes(1);
    const createArg = mockOrderCreate.mock.calls[0][0];
    expect(createArg.data.userId).toBe('user-terautentikasi-1');
  });
});
