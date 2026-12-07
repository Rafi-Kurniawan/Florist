import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { MidtransProvider } from '../lib/payments/midtrans';

describe('Payment Provider & Webhook Verification (lib/payments/midtrans.ts)', () => {
  const provider = new MidtransProvider();
  const serverKey = process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-EXAMPLE_KEY_TEST';

  function generateSignature(orderId: string, statusCode: string, grossAmount: string, key: string) {
    const raw = `${orderId}${statusCode}${grossAmount}${key}`;
    return crypto.createHash('sha512').update(raw).digest('hex');
  }

  it('memverifikasi signature webhook Midtrans SHA512 yang valid', () => {
    const payload = {
      order_id: 'KD-261124-TEST1',
      status_code: '200',
      gross_amount: '150000.00',
      signature_key: generateSignature('KD-261124-TEST1', '200', '150000.00', serverKey),
      transaction_status: 'settlement',
    };

    expect(provider.verifySignature(payload)).toBe(true);
  });

  it('menolak signature webhook yang salah atau dimanipulasi', () => {
    const payload = {
      order_id: 'KD-261124-TEST1',
      status_code: '200',
      gross_amount: '150000.00',
      signature_key: 'invalid_tampered_signature_hex_1234567890',
      transaction_status: 'settlement',
    };

    expect(provider.verifySignature(payload)).toBe(false);
  });

  it('memetakan status settlement/capture ke PAID dan settle date', () => {
    const payload = {
      order_id: 'KD-261124-TEST1',
      status_code: '200',
      gross_amount: '150000.00',
      signature_key: '',
      transaction_status: 'settlement',
      payment_type: 'qris',
      settlement_time: '2026-11-24 14:30:00',
    };

    const result = provider.mapStatus(payload);
    expect(result.paymentStatus).toBe('PAID');
    expect(result.method).toBe('qris');
    expect(result.settledAt).toBeInstanceOf(Date);
  });

  it('memetakan status expire ke EXPIRED dan cancel/deny ke FAILED', () => {
    const expirePayload = {
      order_id: 'KD-261124-TEST2',
      status_code: '202',
      gross_amount: '100000.00',
      signature_key: '',
      transaction_status: 'expire',
    };
    expect(provider.mapStatus(expirePayload).paymentStatus).toBe('EXPIRED');

    const denyPayload = {
      order_id: 'KD-261124-TEST3',
      status_code: '202',
      gross_amount: '100000.00',
      signature_key: '',
      transaction_status: 'deny',
    };
    expect(provider.mapStatus(denyPayload).paymentStatus).toBe('FAILED');
  });
});
