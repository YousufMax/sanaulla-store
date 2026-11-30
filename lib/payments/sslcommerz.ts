import { AppError } from '../errors';
import type {
  PaymentInitiationInput,
  PaymentInitiationResult,
  PaymentProvider,
  PaymentVerificationResult,
} from './types';

export class SslcommerzPaymentProvider implements PaymentProvider {
  public readonly name = 'sslcommerz';

  private getConfig() {
    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWORD;
    const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX !== 'false';
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    if (!storeId || !storePasswd) {
      throw new AppError(
        'SSLCOMMERZ gateway credentials (SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD) are not configured on the server.',
        503,
        'PAYMENT_PROVIDER_NOT_CONFIGURED'
      );
    }

    const baseUrl = isSandbox
      ? 'https://sandbox.sslcommerz.com'
      : 'https://securepay.sslcommerz.com';

    return { storeId, storePasswd, baseUrl, appUrl };
  }

  async initiatePayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult> {
    const { storeId, storePasswd, baseUrl, appUrl } = this.getConfig();

    const params = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePasswd,
      total_amount: input.amountUSD.toFixed(2),
      currency: input.currency || 'USD',
      tran_id: input.orderNumber,
      success_url: `${appUrl}/api/payments/sslcommerz/callback?status=success`,
      fail_url: `${appUrl}/api/payments/sslcommerz/callback?status=fail`,
      cancel_url: `${appUrl}/api/payments/sslcommerz/callback?status=cancel`,
      ipn_url: `${appUrl}/api/payments/sslcommerz/ipn`,
      shipping_method: 'Courier',
      product_name: `Sanaulla Order ${input.orderNumber}`,
      product_category: 'Fashion',
      product_profile: 'physical-goods',
      cus_name: input.customerName,
      cus_email: input.customerEmail,
      cus_add1: input.shippingAddress.line1,
      cus_city: input.shippingAddress.city,
      cus_postcode: input.shippingAddress.postalCode,
      cus_country: input.shippingAddress.country,
      cus_phone: input.customerPhone,
      ship_name: input.customerName,
      ship_add1: input.shippingAddress.line1,
      ship_city: input.shippingAddress.city,
      ship_postcode: input.shippingAddress.postalCode,
      ship_country: input.shippingAddress.country,
    });

    const response = await fetch(`${baseUrl}/gwprocess/v4/api.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = await response.json();
    if (data?.status !== 'SUCCESS' || !data?.GatewayPageURL) {
      throw new AppError(
        data?.failedreason || 'Failed to initiate SSLCOMMERZ payment session',
        502,
        'PAYMENT_INITIATION_FAILED'
      );
    }

    return {
      provider: this.name,
      status: 'REDIRECT_REQUIRED',
      redirectUrl: data.GatewayPageURL,
      transactionRef: data.sessionkey || input.orderNumber,
      raw: data,
    };
  }

  async verifyPayment(payload: Record<string, string>): Promise<PaymentVerificationResult> {
    const { storeId, storePasswd, baseUrl } = this.getConfig();
    const valId = payload.val_id;
    if (!valId) {
      return { verified: false, providerReference: payload.tran_id || '' };
    }

    const query = new URLSearchParams({
      val_id: valId,
      store_id: storeId,
      store_passwd: storePasswd,
      format: 'json',
    });

    const response = await fetch(`${baseUrl}/validator/api/validationserverAPI.php?${query.toString()}`);
    const data = await response.json();

    const isVerified = data?.status === 'VALID' || data?.status === 'VALIDATED';
    return {
      verified: isVerified,
      providerReference: data?.bank_tran_id || valId,
      amountPaid: data?.amount ? Number(data.amount) : undefined,
      raw: data,
    };
  }
}
