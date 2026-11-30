import type {
  PaymentInitiationInput,
  PaymentInitiationResult,
  PaymentProvider,
  PaymentVerificationResult,
} from './types';

export class CodPaymentProvider implements PaymentProvider {
  public readonly name = 'cod';

  async initiatePayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult> {
    return {
      provider: this.name,
      status: 'PENDING',
      transactionRef: `COD-${input.orderNumber}`,
    };
  }

  async verifyPayment(): Promise<PaymentVerificationResult> {
    return {
      verified: false,
      providerReference: 'COD_MANUAL_CAPTURE_ON_DELIVERY',
    };
  }
}
