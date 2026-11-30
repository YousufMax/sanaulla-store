import { CodPaymentProvider } from './cod';
import { SslcommerzPaymentProvider } from './sslcommerz';
import type { PaymentProvider } from './types';

export function getPaymentProvider(method: string): PaymentProvider {
  const normalized = method.toUpperCase();
  if (normalized === 'COD') {
    return new CodPaymentProvider();
  }
  return new SslcommerzPaymentProvider();
}
