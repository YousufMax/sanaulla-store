import { logEvent } from '../logger';

export type TelegramAlertType =
  | 'NEW_ORDER'
  | 'PAYMENT_CONFIRMATION'
  | 'ORDER_CANCELLATION'
  | 'LOW_STOCK'
  | 'BUSINESS_ALERT';

export function getTelegramIntegrationStatus() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return {
      id: 'telegram',
      name: 'Telegram Bot Alerts',
      status: 'CONFIGURATION_REQUIRED' as const,
      details: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in environment.',
    };
  }
  return {
    id: 'telegram',
    name: 'Telegram Bot Alerts',
    status: 'CONNECTED' as const,
    details: 'Configured via server-side environment credentials.',
  };
}

export async function sendTelegramAlert(params: {
  type: TelegramAlertType;
  title: string;
  body: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    logEvent('INFO', 'TelegramIntegration', `Skipped (${params.type}): credentials not configured`);
    return { sent: false, reason: 'CONFIGURATION_REQUIRED' };
  }

  const text = `*[Sanaulla ERP — ${params.type}]*\n*${params.title}*\n${params.body}`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      logEvent('WARN', 'TelegramIntegration', 'Telegram API rejected message', { errText });
      return { sent: false, reason: 'API_ERROR' };
    }

    return { sent: true };
  } catch (err) {
    logEvent('ERROR', 'TelegramIntegration', 'Failed to send Telegram alert', {
      error: err instanceof Error ? err.message : String(err),
    });
    return { sent: false, reason: 'NETWORK_ERROR' };
  }
}
