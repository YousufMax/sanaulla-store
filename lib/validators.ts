import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  phone: z.string().trim().min(7).max(20).optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  preferredCurrency: z.enum(['USD', 'PKR', 'GBP', 'EUR', 'AED', 'CAD', 'SAR']).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
});

export const passwordResetConfirmSchema = z.object({
  token: z.string().min(16, 'Invalid reset token'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const productCreateSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().min(3).max(200).regex(/^[a-z0-9-]+$/),
  skuPrefix: z.string().trim().min(2).max(50),
  description: z.string().trim().max(5000).optional(),
  brandId: z.string().cuid(),
  categoryId: z.string().cuid(),
  subcategoryId: z.string().cuid().optional().nullable(),
  priceUSD: z.number().positive(),
  originalPriceUSD: z.number().positive().optional().nullable(),
  fabric: z.string().trim().max(100).optional(),
  color: z.string().trim().max(100).optional(),
  isNew: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  attributes: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        value: z.string().trim().min(1).max(200),
      })
    )
    .optional(),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .min(1)
          .refine(
            (v) => v.startsWith('/uploads/') || /^https?:\/\/.+/i.test(v),
            'Must be a valid image URL or uploaded image path'
          ),
        alt: z.string().max(200).optional(),
        isPrimary: z.boolean().optional(),
      })
    )
    .min(1, 'At least one product image is required'),
  variants: z
    .array(
      z.object({
        sku: z.string().trim().min(2).max(80),
        size: z.string().trim().min(1).max(40),
        color: z.string().trim().max(60).optional(),
        stitchingType: z.enum(['STITCHED', 'UNSTITCHED', 'CUSTOM']).default('STITCHED'),
        priceUSD: z.number().positive().optional(),
        initialStock: z.number().int().min(0).default(10),
      })
    )
    .min(1, 'At least one variant is required'),
});

export const productUpdateSchema = productCreateSchema
  .partial()
  .omit({ images: true, variants: true, attributes: true });

export const cartItemSchema = z.object({
  variantId: z.string().cuid(),
  quantity: z.number().int().min(1).max(20),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().toLowerCase(),
  customerPhone: z.string().trim().min(7).max(25),
  currency: z.enum(['USD', 'PKR', 'GBP', 'EUR', 'AED', 'CAD', 'SAR']).default('USD'),
  shippingMethodId: z.string().cuid().optional(),
  paymentMethod: z.enum(['CARD', 'COD', 'PAYPAL', 'BANK_TRANSFER', 'WALLET']).default('COD'),
  couponCode: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(500).optional(),
  shippingAddress: z.object({
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().min(2).max(30),
    country: z.string().trim().min(2).max(100),
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().cuid().optional(),
        productId: z.string().optional(),
        size: z.string().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Order must contain at least one item'),
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'PACKED',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'RETURN_REQUESTED',
    'RETURNED',
    'REFUNDED',
  ]),
  note: z.string().trim().max(500).optional(),
});

export const couponCreateSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  description: z.string().trim().max(255).optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']).default('PERCENTAGE'),
  value: z.number().positive(),
  minOrderUSD: z.number().min(0).optional(),
  maxUses: z.number().int().positive().optional(),
  expiresAt: z.string().datetime().optional(),
});

export const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  roleSlug: z.string().trim().min(2),
  employeeCode: z.string().trim().min(2).max(30),
  department: z.string().trim().max(80).optional(),
});
