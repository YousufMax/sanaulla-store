import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, AppError, NotFoundError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';
import { ensureDefaultSizeProfiles } from '@/lib/size-profiles';

export const dynamic = 'force-dynamic';

const optionSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1).max(40),
  code: z.string().trim().min(1).max(40).optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

const profileCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional().nullable(),
  options: z.array(optionSchema).min(1, 'At least one size option is required'),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeOptions(options: z.infer<typeof optionSchema>[]) {
  const seen = new Set<string>();
  return options.map((opt, idx) => {
    const code = (opt.code || opt.label).trim().toUpperCase();
    if (seen.has(code)) {
      throw new AppError(`Duplicate size option "${opt.label}" in profile.`, 400, 'DUPLICATE_SIZE');
    }
    seen.add(code);
    return {
      label: opt.label.trim(),
      code,
      sortOrder: opt.sortOrder ?? idx,
      isActive: opt.isActive ?? true,
    };
  });
}

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
    await ensureDefaultSizeProfiles();

    const profiles = await prisma.sizeProfile.findMany({
      orderBy: { name: 'asc' },
      include: {
        options: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { categories: true, products: true } },
      },
    });

    return NextResponse.json({ success: true, data: profiles });
  } catch (error) {
    return handleApiError(error, 'AdminSizesGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const data = profileCreateSchema.parse(body);
    const slug = toSlug(data.name);
    const normalizedOptions = normalizeOptions(data.options);

    const existing = await prisma.sizeProfile.findFirst({
      where: {
        OR: [
          { name: { equals: data.name, mode: 'insensitive' } },
          { slug },
        ],
      },
    });
    if (existing) {
      throw new AppError(`Size profile "${existing.name}" already exists.`, 409, 'DUPLICATE_PROFILE');
    }

    const created = await prisma.sizeProfile.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        options: { create: normalizedOptions },
      },
      include: {
        options: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { categories: true, products: true } },
      },
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'SIZE_PROFILE_CREATED',
      entityType: 'SizeProfile',
      entityId: created.id,
      metadata: { name: created.name, optionCount: created.options.length },
    });

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'AdminSizesPost');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const id = z.string().cuid().parse(body.id);

    const existing = await prisma.sizeProfile.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Size profile not found');

    const normalizedOptions = body.options
      ? normalizeOptions(z.array(optionSchema).min(1).parse(body.options))
      : null;

    const updated = await prisma.$transaction(async (tx) => {
      if (normalizedOptions) {
        await tx.sizeOption.deleteMany({ where: { profileId: id } });
      }
      return tx.sizeProfile.update({
        where: { id },
        data: {
          ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
          ...(normalizedOptions ? { options: { create: normalizedOptions } } : {}),
        },
        include: {
          options: { orderBy: { sortOrder: 'asc' } },
          _count: { select: { categories: true, products: true } },
        },
      });
    });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'SIZE_PROFILE_UPDATED',
      entityType: 'SizeProfile',
      entityId: updated.id,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error, 'AdminSizesPatch');
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_DELETE, req);
    const { searchParams } = new URL(req.url);
    const id = z.string().cuid().parse(searchParams.get('id'));

    const profile = await prisma.sizeProfile.findUnique({
      where: { id },
      include: { _count: { select: { categories: true, products: true } } },
    });
    if (!profile) throw new NotFoundError('Size profile not found');

    if (profile._count.categories > 0 || profile._count.products > 0) {
      throw new AppError(
        `Cannot delete "${profile.name}" while assigned to ${profile._count.categories} categories or ${profile._count.products} products.`,
        400,
        'SIZE_PROFILE_IN_USE'
      );
    }

    await prisma.sizeProfile.delete({ where: { id } });

    await recordAuditLog({
      userId: staffCtx.userId,
      action: 'SIZE_PROFILE_DELETED',
      entityType: 'SizeProfile',
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, 'AdminSizesDelete');
  }
}
