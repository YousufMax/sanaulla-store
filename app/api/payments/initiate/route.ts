import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getPaymentProvider } from '@/lib/payments';
import { AppError, handleApiError, NotFoundError } from '@/lib/errors';

const initiateSchema = z.object({
  orderId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId } = initiateSchema.parse(body);

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: orderId }, { orderNumber: orderId }], deletedAt: null },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError('Order not found');

    const payment = order.payments[0];
    if (!payment) throw new NotFoundError('Payment record not found');
    if (payment.status === 'CAPTURED') {
      throw new AppError('Order payment is already captured', 400, 'ALREADY_PAID');
    }

    const provider = getPaymentProvider(payment.method);
    const addr = order.shippingAddressJson as Record<string, string>;

    const result = await provider.initiatePayment({
      orderId: order.id,
      orderNumber: order.orderNumber,
      amountUSD: Number(order.totalUSD),
      currency: order.currency,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      shippingAddress: {
        line1: addr.line1 || 'N/A',
        city: addr.city || 'N/A',
        postalCode: addr.postalCode || '00000',
        country: addr.country || 'Pakistan',
      },
    });

    await prisma.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        provider: result.provider,
        providerReference: result.transactionRef ?? null,
        amountUSD: order.totalUSD,
        status: 'PENDING',
        rawPayloadJson: result.raw ? (result.raw as object) : undefined,
      },
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error, 'PaymentInitiate');
  }
}
