export interface PaymentInitiationInput {
  orderId: string;
  orderNumber: string;
  amountUSD: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    city: string;
    postalCode: string;
    country: string;
  };
}

export interface PaymentInitiationResult {
  provider: string;
  status: 'PENDING' | 'REDIRECT_REQUIRED';
  redirectUrl?: string;
  transactionRef?: string;
  raw?: unknown;
}

export interface PaymentVerificationResult {
  verified: boolean;
  providerReference: string;
  amountPaid?: number;
  raw?: unknown;
}

export interface PaymentProvider {
  name: string;
  initiatePayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult>;
  verifyPayment(payload: Record<string, string>): Promise<PaymentVerificationResult>;
}
