import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError } from '@/lib/errors';
import { recordAuditLog } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const moduleName = searchParams.get('module');

    if (moduleName === 'payments') {
      await requireStaffPermission(PERMISSIONS.FINANCE_READ, req);
      const [payments, refunds] = await Promise.all([
        prisma.payment.findMany({
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: {
            order: { select: { orderNumber: true, customerName: true, customerEmail: true } },
            transactions: true,
          },
        }),
        prisma.refund.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
      ]);
      return NextResponse.json({ success: true, data: { payments, refunds } });
    }

    if (moduleName === 'shipping') {
      await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
      const zones = await prisma.shippingZone.findMany({
        include: { methods: { orderBy: { baseCostUSD: 'asc' } } },
        orderBy: { name: 'asc' },
      });
      return NextResponse.json({ success: true, data: zones });
    }

    if (moduleName === 'reviews') {
      await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
      const reviews = await prisma.review.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { title: true, slug: true } },
          user: { select: { name: true, email: true } },
        },
      });
      return NextResponse.json({ success: true, data: reviews });
    }

    if (moduleName === 'promotions') {
      await requireStaffPermission(PERMISSIONS.COUPONS_MANAGE, req);
      const [discounts, rewardPoints] = await Promise.all([
        prisma.discount.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.rewardPoint.findMany({
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: { user: { select: { name: true, email: true } } },
        }),
      ]);
      return NextResponse.json({ success: true, data: { discounts, rewardPoints } });
    }

    if (moduleName === 'reports') {
      await requireStaffPermission(PERMISSIONS.FINANCE_READ, req);
      const [expenses, orders] = await Promise.all([
        prisma.expense.findMany({ where: { deletedAt: null }, orderBy: { incurredAt: 'desc' } }),
        prisma.order.findMany({
          where: { deletedAt: null, status: { notIn: ['CANCELLED', 'REFUNDED'] } },
          select: { totalUSD: true, subtotalUSD: true, discountUSD: true, shippingUSD: true, createdAt: true },
        }),
      ]);
      return NextResponse.json({ success: true, data: { expenses, orders } });
    }

    if (moduleName === 'settings') {
      await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
      const settings = await prisma.websiteSetting.findMany({ orderBy: { key: 'asc' } });
      return NextResponse.json({ success: true, data: settings });
    }

    if (moduleName === 'audit-logs') {
      await requireStaffPermission(PERMISSIONS.AUDIT_READ, req);
      const [logs, roles] = await Promise.all([
        prisma.auditLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 60,
          include: { user: { select: { name: true, email: true } } },
        }),
        prisma.role.findMany({ include: { permissions: { include: { permission: true } } } }),
      ]);
      return NextResponse.json({ success: true, data: { logs, roles } });
    }

    if (moduleName === 'roles') {
      await requireStaffPermission(PERMISSIONS.STAFF_MANAGE, req);
      const roles = await prisma.role.findMany({
        include: { permissions: { include: { permission: true } } },
        orderBy: { name: 'asc' },
      });
      return NextResponse.json({ success: true, data: roles });
    }

    return NextResponse.json({ success: false, error: { message: 'Unknown module' } }, { status: 400 });
  } catch (error) {
    return handleApiError(error, 'AdminModulesGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { moduleName } = body;

    if (moduleName === 'shipping-update') {
      const staffCtx = await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
      const updated = await prisma.shippingMethod.update({
        where: { id: body.methodId },
        data: {
          baseCostUSD: Number(body.baseCostUSD),
          freeAboveUSD: body.freeAboveUSD ? Number(body.freeAboveUSD) : null,
          isActive: Boolean(body.isActive),
        },
      });
      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'SHIPPING_METHOD_UPDATED',
        entityType: 'ShippingMethod',
        entityId: updated.id,
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (moduleName === 'review-toggle') {
      const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
      const updated = await prisma.review.update({
        where: { id: body.reviewId },
        data: { isApproved: Boolean(body.isApproved) },
      });
      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'REVIEW_MODERATION',
        entityType: 'Review',
        entityId: updated.id,
      });
      return NextResponse.json({ success: true, data: updated });
    }

    if (moduleName === 'expense-create') {
      const staffCtx = await requireStaffPermission(PERMISSIONS.FINANCE_MANAGE, req);
      const expense = await prisma.expense.create({
        data: {
          title: String(body.title),
          category: String(body.category || 'Operations'),
          amountUSD: Number(body.amountUSD),
          notes: body.notes ? String(body.notes) : null,
          recordedBy: staffCtx.userId,
        },
      });
      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'EXPENSE_RECORDED',
        entityType: 'Expense',
        entityId: expense.id,
      });
      return NextResponse.json({ success: true, data: expense }, { status: 201 });
    }

    if (moduleName === 'promotion-create') {
      const staffCtx = await requireStaffPermission(PERMISSIONS.COUPONS_MANAGE, req);
      const promo = await prisma.discount.create({
        data: {
          name: String(body.name),
          discountType: body.discountType === 'FIXED_AMOUNT' ? 'FIXED_AMOUNT' : 'PERCENTAGE',
          value: Number(body.value),
          appliesTo: String(body.appliesTo || 'ALL'),
          isActive: true,
        },
      });
      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'PROMOTION_CREATED',
        entityType: 'Discount',
        entityId: promo.id,
      });
      return NextResponse.json({ success: true, data: promo }, { status: 201 });
    }

    if (moduleName === 'setting-upsert') {
      const staffCtx = await requireStaffPermission(PERMISSIONS.SETTINGS_MANAGE, req);
      const setting = await prisma.websiteSetting.upsert({
        where: { key: String(body.key) },
        update: { value: String(body.value) },
        create: {
          key: String(body.key),
          value: String(body.value),
          group: String(body.group || 'general'),
          isPublic: Boolean(body.isPublic ?? true),
        },
      });
      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'SETTING_UPDATED',
        entityType: 'WebsiteSetting',
        entityId: setting.id,
        metadata: { key: setting.key, value: setting.value },
      });
      return NextResponse.json({ success: true, data: setting });
    }

    return NextResponse.json({ success: false, error: { message: 'Unsupported action' } }, { status: 400 });
  } catch (error) {
    return handleApiError(error, 'AdminModulesPost');
  }
}
