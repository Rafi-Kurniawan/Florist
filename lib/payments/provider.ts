export interface CreatePaymentParams {
  orderCode: string;
  grossAmount: number;
  buyerName: string;
  buyerEmail?: string | null;
  buyerPhone: string;
  itemDetails: Array<{
    id: string;
    price: number;
    quantity: number;
    name: string;
  }>;
}

export interface PaymentCreationResult {
  token: string;
  redirectUrl?: string;
  providerRef: string;
}

export interface PaymentNotificationPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
  transaction_time?: string;
  settlement_time?: string;
  [key: string]: any;
}

export interface PaymentProvider {
  name: string;
  createTransaction(params: CreatePaymentParams): Promise<PaymentCreationResult>;
  verifySignature(payload: PaymentNotificationPayload): boolean;
  mapStatus(payload: PaymentNotificationPayload): {
    paymentStatus: 'PAID' | 'PENDING' | 'FAILED' | 'EXPIRED';
    settledAt?: Date;
    method?: string;
  };
}
