import { describe, it, expect } from 'vitest';
import {
  generateOrderCode,
  generateAccessToken,
  isValidPaymentTransition,
  isValidFulfillmentTransition,
} from '../lib/orders';
import { PaymentStatus, FulfillmentStatus } from '@prisma/client';

describe('Order Code & State Machine (lib/orders.ts)', () => {
  it('menghasilkan format kode pesanan KD-YYMMDD-XXXX yang valid', () => {
    const code = generateOrderCode();
    expect(code).toMatch(/^KD-\d{6}-[A-Z0-9]{4}$/);
  });

  it('menghasilkan access token acak 48 hex characters', () => {
    const token = generateAccessToken();
    expect(token).toHaveLength(48);
    expect(token).toMatch(/^[0-9a-f]{48}$/);
  });

  it('memvalidasi transisi PaymentStatus sesuai PRD Bagian 11', () => {
    // PENDING -> PAID (valid)
    expect(isValidPaymentTransition(PaymentStatus.PENDING, PaymentStatus.PAID)).toBe(true);
    // PENDING -> FAILED (valid)
    expect(isValidPaymentTransition(PaymentStatus.PENDING, PaymentStatus.FAILED)).toBe(true);
    // PENDING -> EXPIRED (valid)
    expect(isValidPaymentTransition(PaymentStatus.PENDING, PaymentStatus.EXPIRED)).toBe(true);
    // PAID -> REFUNDED (valid)
    expect(isValidPaymentTransition(PaymentStatus.PAID, PaymentStatus.REFUNDED)).toBe(true);

    // Invalid transitions
    // PAID -> PENDING (tidak boleh mundur)
    expect(isValidPaymentTransition(PaymentStatus.PAID, PaymentStatus.PENDING)).toBe(false);
    // EXPIRED -> PAID (tidak boleh langsung)
    expect(isValidPaymentTransition(PaymentStatus.EXPIRED, PaymentStatus.PAID)).toBe(false);
    // FAILED -> PAID (tidak boleh langsung)
    expect(isValidPaymentTransition(PaymentStatus.FAILED, PaymentStatus.PAID)).toBe(false);
    // REFUNDED -> PAID
    expect(isValidPaymentTransition(PaymentStatus.REFUNDED, PaymentStatus.PAID)).toBe(false);
  });

  it('memvalidasi transisi FulfillmentStatus sesuai PRD Bagian 11', () => {
    // Alur sukses: WAITING_PAYMENT -> NEW -> PREPARING -> SHIPPED -> DONE
    expect(isValidFulfillmentTransition(FulfillmentStatus.WAITING_PAYMENT, FulfillmentStatus.NEW)).toBe(true);
    expect(isValidFulfillmentTransition(FulfillmentStatus.NEW, FulfillmentStatus.PREPARING)).toBe(true);
    expect(isValidFulfillmentTransition(FulfillmentStatus.PREPARING, FulfillmentStatus.SHIPPED)).toBe(true);
    expect(isValidFulfillmentTransition(FulfillmentStatus.SHIPPED, FulfillmentStatus.DONE)).toBe(true);

    // Pembatalan admin
    expect(isValidFulfillmentTransition(FulfillmentStatus.WAITING_PAYMENT, FulfillmentStatus.CANCELLED)).toBe(true);
    expect(isValidFulfillmentTransition(FulfillmentStatus.NEW, FulfillmentStatus.CANCELLED)).toBe(true);
    expect(isValidFulfillmentTransition(FulfillmentStatus.PREPARING, FulfillmentStatus.CANCELLED)).toBe(true);
    expect(isValidFulfillmentTransition(FulfillmentStatus.SHIPPED, FulfillmentStatus.CANCELLED)).toBe(true);

    // Transisi terlarang / mundur status
    expect(isValidFulfillmentTransition(FulfillmentStatus.DONE, FulfillmentStatus.SHIPPED)).toBe(false);
    expect(isValidFulfillmentTransition(FulfillmentStatus.CANCELLED, FulfillmentStatus.NEW)).toBe(false);
    expect(isValidFulfillmentTransition(FulfillmentStatus.WAITING_PAYMENT, FulfillmentStatus.DONE)).toBe(false);
  });
});
