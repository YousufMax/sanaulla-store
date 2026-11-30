import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { SslcommerzPaymentProvider } from '@/lib/payments/sslcommerz';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { sendCustomerNotification } from '@/lib/notifications';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const payload: Record<string, string> = {};
    formData.forEach((value, key) => {
      payload[key] = String(value);
    });

    const tranId = payload.tran_id;
    if (!tranId) {
      return NextResponse.json({ success: false, message: 'Missing tran_id' }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: { orderNumber: tranId, deletedAt: null },
      include: { payments: true },
    });
    if (!order || !order.payments[0]) {
      throw new NotFoundError('Order not found for IPN');
    }

    const provider = new SslcommerzPaymentProvider();
    const verification = await provider.verifyPayment(payload);
    const payment = order.payments[0];

    if (verification.verified) {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'CAPTURED' },
        });
        await tx.paymentTransaction.create({
          data: {
            paymentId: payment.id,
            provider: 'sslcommerz',
            providerReference: verification.providerReference,
            amountUSD: order.totalUSD,
            status: 'CAPTURED',
            rawPayloadJson: verification.raw as object,
          },
        });
        await tx.order.update({
          where: { id: order.id },
          data: { paymentStatus: 'CAPTURED', status: 'CONFIRMED' },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            status: 'CONFIRMED',
            note: `Payment verified via SSLCOMMERZ (${verification.providerReference})`,
          },
        });
      });

      await sendCustomerNotification({
        userId: order.userId,
        email: order.customerEmail,
        type: 'PAYMENT_CONFIRMATION',
        title: `Payment Received for ${order.orderNumber}`,
        message: `Your payment for order ${order.orderNumber} has been verified.`,
        orderNumber: order.orderNumber,
      });
    } else {
      await prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          provider: 'sslcommerz',
          providerReference: verification.providerReference,
          amountUSD: order.totalUSD,
          status: 'FAILED',
          rawPayloadJson: payload,
        },
      });
    }

    return NextResponse.json({ success: true, verified: verification.verified });
  } catch (error) {
    return handleApiError(error, 'SslcommerzIPN');
  }
}
