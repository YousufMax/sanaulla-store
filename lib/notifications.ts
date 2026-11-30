import { prisma } from './db';
import { logEvent } from './logger';
import { sendTelegramAlert, TelegramAlertType } from './integrations/telegram';

export type CustomerNotificationType =
  | 'ORDER_CONFIRMATION'
  | 'PAYMENT_CONFIRMATION'
  | 'ORDER_STATUS_UPDATE'
  | 'SHIPMENT_NOTIFICATION'
  | 'CANCELLATION_NOTIFICATION';

export async function sendCustomerNotification(params: {
  userId?: string | null;
  email: string;
  type: CustomerNotificationType;
  title: string;
  message: string;
  orderNumber?: string;
}) {
  logEvent('INFO', 'NotificationService', `${params.type}: ${params.title}`, {
    to: params.email,
    orderNumber: params.orderNumber,
  });

  if (params.userId) {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
      },
    });
  }

  const telegramMap: Partial<Record<CustomerNotificationType, TelegramAlertType>> = {
    ORDER_CONFIRMATION: 'NEW_ORDER',
    PAYMENT_CONFIRMATION: 'PAYMENT_CONFIRMATION',
    CANCELLATION_NOTIFICATION: 'ORDER_CANCELLATION',
  };
  const tgType = telegramMap[params.type];
  if (tgType) {
    await sendTelegramAlert({
      type: tgType,
      title: params.title,
      body: params.message,
    });
  }
}
