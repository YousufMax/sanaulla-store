import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { prisma } from './db';
import { UnauthorizedError, ForbiddenError } from './errors';
import { assertPermission, PermissionCode } from './rbac';

export const SESSION_COOKIE_NAME = 'sanaulla_session';
const BCRYPT_ROUNDS = 12;

function getJwtSecret(): string {
  const dbFallback =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.STORAGE_URL ||
    process.env.STORAGE_PRISMA_URL;
  const secret =
    process.env.JWT_SECRET ||
    process.env.SESSION_SECRET ||
    (dbFallback
      ? crypto.createHash('sha256').update(`sanaulla-jwt:${dbFallback}`).digest('hex')
      : '');
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET environment variable is not configured securely');
  }
  return secret;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export interface SessionJwtPayload {
  sub: string; // userId
  sid: string; // sessionId
  userType: 'CUSTOMER' | 'STAFF';
}

export function signSessionJwt(payload: SessionJwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: '7d',
  });
}

export function verifySessionJwt(token: string): SessionJwtPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionJwtPayload;
  } catch {
    return null;
  }
}

export interface AuthenticatedContext {
  userId: string;
  sessionId: string;
  email: string;
  name: string;
  userType: 'CUSTOMER' | 'STAFF';
  roleSlug: string | null;
  permissions: string[];
}

export async function createSessionForUser(params: {
  userId: string;
  userType: 'CUSTOMER' | 'STAFF';
  userAgent?: string | null;
  ipAddress?: string | null;
}) {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      userId: params.userId,
      tokenHash,
      userAgent: params.userAgent ?? null,
      ipAddress: params.ipAddress ?? null,
      expiresAt,
    },
  });

  const jwtToken = signSessionJwt({
    sub: params.userId,
    sid: session.id,
    userType: params.userType,
  });

  return { session, jwtToken, expiresAt };
}

export function extractBearerOrCookieToken(req?: NextRequest): string | null {
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookieToken) return cookieToken;
  }

  try {
    const cookieStore = cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedContext(req?: NextRequest): Promise<AuthenticatedContext | null> {
  const token = extractBearerOrCookieToken(req);
  if (!token) return null;

  const decoded = verifySessionJwt(token);
  if (!decoded) return null;

  const session = await prisma.session.findUnique({
    where: { id: decoded.sid },
    include: {
      user: {
        include: {
          staff: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    !session ||
    session.revokedAt !== null ||
    session.expiresAt < new Date() ||
    !session.user ||
    !session.user.isActive ||
    session.user.deletedAt !== null
  ) {
    return null;
  }

  const staffRecord = session.user.staff;
  const roleSlug = staffRecord?.isActive ? staffRecord.role.slug : null;
  const permissions = staffRecord?.isActive
    ? staffRecord.role.permissions.map((rp) => rp.permission.code)
    : [];

  return {
    userId: session.user.id,
    sessionId: session.id,
    email: session.user.email,
    name: session.user.name,
    userType: session.user.userType,
    roleSlug,
    permissions,
  };
}

export async function requireAuth(req?: NextRequest): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext(req);
  if (!ctx) {
    throw new UnauthorizedError('Valid authentication session is required');
  }
  return ctx;
}

export async function requireStaffPermission(
  permission: PermissionCode,
  req?: NextRequest
): Promise<AuthenticatedContext> {
  const ctx = await requireAuth(req);
  if (ctx.userType !== 'STAFF' || !ctx.roleSlug) {
    throw new ForbiddenError('Staff access required');
  }
  assertPermission(ctx.permissions, permission);
  return ctx;
}
