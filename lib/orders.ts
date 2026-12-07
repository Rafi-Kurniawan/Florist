import crypto from 'crypto';
import { PaymentStatus, FulfillmentStatus } from '@prisma/client';

/**
 * Menghasilkan kode pesanan unik format KD-YYMMDD-XXXX
 * Contoh: KD-261124-A7K2
 */
export function generateOrderCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  const randomBytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) {
    rand += chars[randomBytes[i] % chars.length];
  }

  return `KD-${yy}${mm}${dd}-${rand}`;
}

/**
 * Menghasilkan access token acak panjang untuk pembeli mengakses detail pesanan
 */
export function generateAccessToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * State machine transisi PaymentStatus sesuai PRD Bagian 11:
 * PENDING -> PAID -> REFUNDED
 * PENDING -> FAILED
 * PENDING -> EXPIRED
 */
export function isValidPaymentTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return true;

  switch (from) {
    case PaymentStatus.PENDING:
      return ([PaymentStatus.PAID, PaymentStatus.FAILED, PaymentStatus.EXPIRED] as PaymentStatus[]).includes(to);
    case PaymentStatus.PAID:
      return to === PaymentStatus.REFUNDED;
    case PaymentStatus.FAILED:
    case PaymentStatus.EXPIRED:
    case PaymentStatus.REFUNDED:
      return false; // status terminal
    default:
      return false;
  }
}

/**
 * State machine transisi FulfillmentStatus sesuai PRD Bagian 11:
 * WAITING_PAYMENT -> NEW -> PREPARING -> SHIPPED -> DONE
 * WAITING_PAYMENT -> CANCELLED
 * (NEW, PREPARING, SHIPPED) -> CANCELLED
 */
export function isValidFulfillmentTransition(from: FulfillmentStatus, to: FulfillmentStatus): boolean {
  if (from === to) return true;

  switch (from) {
    case FulfillmentStatus.WAITING_PAYMENT:
      return ([FulfillmentStatus.NEW, FulfillmentStatus.CANCELLED] as FulfillmentStatus[]).includes(to);
    case FulfillmentStatus.NEW:
      return ([FulfillmentStatus.PREPARING, FulfillmentStatus.CANCELLED] as FulfillmentStatus[]).includes(to);
    case FulfillmentStatus.PREPARING:
      return ([FulfillmentStatus.SHIPPED, FulfillmentStatus.CANCELLED] as FulfillmentStatus[]).includes(to);
    case FulfillmentStatus.SHIPPED:
      return ([FulfillmentStatus.DONE, FulfillmentStatus.CANCELLED] as FulfillmentStatus[]).includes(to);
    case FulfillmentStatus.DONE:
    case FulfillmentStatus.CANCELLED:
      return false; // status terminal, mundur status tidak diizinkan di MVP
    default:
      return false;
  }
}

export const FULFILLMENT_LABELS: Record<FulfillmentStatus, string> = {
  WAITING_PAYMENT: 'Menunggu pembayaran',
  NEW: 'Pembayaran diterima',
  PREPARING: 'Sedang dirangkai',
  SHIPPED: 'Dalam pengiriman',
  DONE: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Menunggu pembayaran',
  PAID: 'Lunas',
  FAILED: 'Gagal',
  EXPIRED: 'Kedaluwarsa',
  REFUNDED: 'Dana Dikembalikan',
};
