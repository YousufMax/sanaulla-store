import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const envFlags = {
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    databaseUrlPrefix: process.env.DATABASE_URL
      ? process.env.DATABASE_URL.split(':')[0]
      : null,
    hasPostgresUrl: Boolean(process.env.POSTGRES_URL),
    hasPostgresPrismaUrl: Boolean(process.env.POSTGRES_PRISMA_URL),
    hasPrismaDatabaseUrl: Boolean(process.env.PRISMA_DATABASE_URL),
    hasStorageUrl: Boolean(process.env.STORAGE_URL || process.env.STORAGE_PRISMA_URL),
    hasJwtSecret: Boolean(process.env.JWT_SECRET),
  };

  try {
    const [userCount, productCount] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
    ]);
    return NextResponse.json({
      ok: true,
      envFlags,
      userCount,
      productCount,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        envFlags,
        error: err instanceof Error ? err.message.slice(0, 300) : 'Unknown DB error',
      },
      { status: 500 }
    );
  }
}
