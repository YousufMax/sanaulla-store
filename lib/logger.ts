import { prisma } from './db';
import type { Prisma } from '@prisma/client';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

export function logEvent(level: LogLevel, context: string, message: string, meta?: Record<string, unknown>) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    context,
    message,
    ...(meta ? { meta } : {}),
  };

  if (level === 'ERROR') {
    console.error(JSON.stringify(entry));
  } else if (level === 'WARN') {
    console.warn(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }
}

export async function recordAuditLog(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    logEvent('ERROR', 'AuditLog', 'Failed to persist audit log', {
      action: params.action,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
