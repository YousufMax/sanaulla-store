import { PrismaClient, StitchingType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PERMISSIONS, ROLE_PERMISSION_MATRIX } from '../lib/rbac';
import { ALL_PRODUCTS } from '../data/products';
import { FEATURED_BRANDS } from '../data/brands';
import stitchImages from '../data/stitch_images.json';

const prisma = new PrismaClient();

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildFiveGalleryImages(
  primaryUrl: string,
  category: string,
  title: string,
  seedOffset: number
): Array<{ url: string; alt: string; isPrimary: boolean; sortOrder: number }> {
  const poolMap: Record<string, Array<{ src: string; alt: string }>> = {
    eid: [...stitchImages.eid, ...stitchImages.women],
    women: [...stitchImages.women, ...stitchImages.homepage],
    festive: [...stitchImages.women, ...stitchImages.eid],
    pret: [...stitchImages.women, ...stitchImages.homepage],
    unstitched: [...stitchImages.women, ...stitchImages.homepage],
    men: [...stitchImages.men, ...stitchImages.homepage],
    kids: [...stitchImages.kids, ...stitchImages.homepage],
  };

  const pool = poolMap[category] ?? stitchImages.women;
  const chosenUrls: string[] = [primaryUrl];

  for (let i = 0; i < pool.length && chosenUrls.length < 5; i++) {
    const candidate = pool[(i + seedOffset * 3) % pool.length].src;
    if (!chosenUrls.includes(candidate)) {
      chosenUrls.push(candidate);
    }
  }

  const viewLabels = [
    `${title} - Front Full Look`,
    `${title} - Embroidery & Fabric Detail`,
    `${title} - Side Silhouette`,
    `${title} - Dupatta & Styling View`,
    `${title} - Complete Ensemble`,
  ];

  return chosenUrls.map((url, idx) => ({
    url,
    alt: viewLabels[idx] ?? `${title} view ${idx + 1}`,
    isPrimary: idx === 0,
    sortOrder: idx,
  }));
}

function buildAttributesForProduct(p: (typeof ALL_PRODUCTS)[number]) {
  const gender =
    p.category === 'men'
      ? 'Men'
      : p.category === 'kids'
      ? p.subCategory?.includes('Boys')
        ? 'Boys'
        : 'Girls'
      : 'Women';

  const season =
    p.fabric?.toLowerCase().includes('velvet') || p.fabric?.toLowerCase().includes('khaddar')
      ? 'Winter'
      : p.category === 'eid' || p.category === 'festive'
      ? 'All Season Festive'
      : 'Summer / Spring';

  const occasion =
    p.category === 'eid'
      ? 'Eid & Festive Celebrations'
      : p.category === 'festive' || p.subCategory?.includes('Formal')
      ? 'Wedding & Evening Formals'
      : 'Daily & Smart Casual Pret';

  const embroidery =
    p.fabric?.toLowerCase().includes('chiffon') || p.fabric?.toLowerCase().includes('organza')
      ? 'Intricate Zari, Sequins & Resham Threadwork'
      : p.category === 'men'
      ? 'Tonal Collar & Placket Threadwork'
      : 'Schiffli & Floral Digital Embroidery';

  const fit =
    p.sizes?.some((s) => s.toLowerCase().includes('unstitched'))
      ? 'Unstitched (Custom Tailoring Ready)'
      : 'Tailored Regular Fit';

  const care =
    p.fabric?.toLowerCase().includes('silk') ||
    p.fabric?.toLowerCase().includes('velvet') ||
    p.fabric?.toLowerCase().includes('chiffon')
      ? 'Dry clean only. Steam iron on low heat from reverse side.'
      : 'Hand wash cold with mild detergent. Dry in shade.';

  return [
    { name: 'Gender', value: gender },
    { name: 'Season', value: season },
    { name: 'Occasion', value: occasion },
    { name: 'Embroidery', value: embroidery },
    { name: 'Fit', value: fit },
    { name: 'Care', value: care },
    { name: 'Delivery', value: '3–6 Business Days (DHL Express Worldwide)' },
    { name: 'Returns', value: '7-Day Hassle-Free Return & Exchange' },
  ];
}

async function main() {
  console.log('Seeding Sanaulla International PostgreSQL database...');

  // 1. Seed Permissions
  const permissionMap = new Map<string, string>();
  for (const code of Object.values(PERMISSIONS)) {
    const [moduleName] = code.split(':');
    const perm = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: {
        code,
        module: moduleName,
        description: `Allows ${code.replace(':', ' ')}`,
      },
    });
    permissionMap.set(code, perm.id);
  }

  // 2. Seed 9 System Roles & RolePermissions
  const roleDefinitions = [
    { name: 'Super Admin', slug: 'super-admin', description: 'Full unrestricted platform access' },
    { name: 'Admin', slug: 'admin', description: 'Full operational administration' },
    { name: 'Manager', slug: 'manager', description: 'Store operations manager' },
    { name: 'Product Manager', slug: 'product-manager', description: 'Catalog, brands & product management' },
    { name: 'Order Manager', slug: 'order-manager', description: 'Order fulfillment & shipping' },
    { name: 'Inventory Manager', slug: 'inventory-manager', description: 'Stock levels & warehouse movements' },
    { name: 'Finance Manager', slug: 'finance-manager', description: 'Payments, refunds & expenses' },
    { name: 'Customer Support', slug: 'customer-support', description: 'Customer tickets, returns & inquiries' },
    { name: 'Marketing Manager', slug: 'marketing-manager', description: 'Coupons, discounts & campaigns' },
  ];

  const roleMap = new Map<string, string>();
  for (const r of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, description: r.description },
      create: {
        name: r.name,
        slug: r.slug,
        description: r.description,
        isSystem: true,
      },
    });
    roleMap.set(r.slug, role.id);

    const permCodes = ROLE_PERMISSION_MATRIX[r.slug] ?? [];
    for (const pCode of permCodes) {
      const permissionId = permissionMap.get(pCode);
      if (permissionId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId } },
          update: {},
          create: { roleId: role.id, permissionId },
        });
      }
    }
  }

  // 3. Seed Dev Staff & Customer Accounts
  const devAdminPass = await bcrypt.hash('DevAdmin#2026', 12);
  const devCustomerPass = await bcrypt.hash('DevCustomer#2026', 12);

  const staffAccounts = [
    {
      email: 'superadmin@sanaulla.local',
      name: 'Sanaulla Super Admin',
      roleSlug: 'super-admin',
      employeeCode: 'EMP-001',
      department: 'Executive',
    },
    {
      email: 'products@sanaulla.local',
      name: 'Ayesha Product Manager',
      roleSlug: 'product-manager',
      employeeCode: 'EMP-002',
      department: 'Merchandising',
    },
    {
      email: 'orders@sanaulla.local',
      name: 'Bilal Order Manager',
      roleSlug: 'order-manager',
      employeeCode: 'EMP-003',
      department: 'Fulfillment',
    },
  ];

  for (const sa of staffAccounts) {
    const user = await prisma.user.upsert({
      where: { email: sa.email },
      update: {},
      create: {
        email: sa.email,
        name: sa.name,
        passwordHash: devAdminPass,
        userType: 'STAFF',
        emailVerifiedAt: new Date(),
      },
    });

    await prisma.staff.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        roleId: roleMap.get(sa.roleSlug)!,
        employeeCode: sa.employeeCode,
        department: sa.department,
      },
    });
  }

  const demoCustomer = await prisma.user.upsert({
    where: { email: 'customer@sanaulla.local' },
    update: {},
    create: {
      email: 'customer@sanaulla.local',
      name: 'Fatima Demo Customer',
      phone: '+92-300-1234567',
      passwordHash: devCustomerPass,
      userType: 'CUSTOMER',
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.customerProfile.upsert({
    where: { userId: demoCustomer.id },
    update: {},
    create: {
      userId: demoCustomer.id,
      preferredCurrency: 'USD',
      newsletterOptIn: true,
      loyaltyTier: 'GOLD',
    },
  });

  // 4. Seed Brands
  const brandMap = new Map<string, string>();
  const allBrandNames = Array.from(
    new Set([
      ...FEATURED_BRANDS.map((b) => b.name),
      ...ALL_PRODUCTS.map((p) => p.brand),
    ])
  );

  for (const bName of allBrandNames) {
    const slug = slugify(bName);
    const brand = await prisma.brand.upsert({
      where: { slug },
      update: {},
      create: {
        name: bName,
        slug,
        isFeatured: FEATURED_BRANDS.some((fb) => fb.name === bName),
      },
    });
    brandMap.set(bName, brand.id);
  }

  // 5. Seed Categories
  const categoryDefinitions = [
    { name: 'Eid Collection 2026', slug: 'eid', sortOrder: 1 },
    { name: 'Women', slug: 'women', sortOrder: 2 },
    { name: 'Men', slug: 'men', sortOrder: 3 },
    { name: 'Kids', slug: 'kids', sortOrder: 4 },
    { name: 'Festive Wear', slug: 'festive', sortOrder: 5 },
    { name: 'Pret', slug: 'pret', sortOrder: 6 },
    { name: 'Unstitched', slug: 'unstitched', sortOrder: 7 },
  ];

  const categoryMap = new Map<string, string>();
  for (const c of categoryDefinitions) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    categoryMap.set(c.slug, cat.id);
  }

  // 6. Seed Products with 5 distinct Gallery Images, Variants, Inventory & Fashion Attributes
  for (let idx = 0; idx < ALL_PRODUCTS.length; idx++) {
    const p = ALL_PRODUCTS[idx];
    const brandId = brandMap.get(p.brand)!;
    const categoryId = categoryMap.get(p.category)!;

    let subcategoryId: string | null = null;
    if (p.subCategory) {
      const subSlug = slugify(`${p.category}-${p.subCategory}`);
      const sub = await prisma.subcategory.upsert({
        where: { slug: subSlug },
        update: {},
        create: {
          categoryId,
          name: p.subCategory,
          slug: subSlug,
        },
      });
      subcategoryId = sub.id;
    }

    const productSlug = slugify(`${p.id}-${p.title}`).slice(0, 180);
    const galleryImages = buildFiveGalleryImages(p.image, p.category, p.title, idx + 1);
    const fashionAttributes = buildAttributesForProduct(p);

    const existingProduct = await prisma.product.findUnique({
      where: { slug: productSlug },
      include: { images: true, attributes: true },
    });

    if (!existingProduct) {
      const created = await prisma.product.create({
        data: {
          slug: productSlug,
          title: p.title,
          skuPrefix: p.id.toUpperCase(),
          description: p.description ?? '',
          brandId,
          categoryId,
          subcategoryId,
          priceUSD: p.priceUSD,
          originalPriceUSD: p.originalPriceUSD ?? null,
          fabric: p.fabric ?? null,
          color: p.color ?? null,
          isNew: p.isNew ?? false,
          isBestseller: p.isBestseller ?? false,
          isFeatured: true,
          ratingAvg: 0,
          reviewsCount: 0,
          images: {
            create: galleryImages,
          },
          attributes: {
            create: fashionAttributes,
          },
        },
      });

      const sizes = p.sizes && p.sizes.length > 0 ? p.sizes : ['Standard'];
      for (const size of sizes) {
        const stitchingType: StitchingType = size.toLowerCase().includes('unstitched')
          ? 'UNSTITCHED'
          : size.toLowerCase().includes('custom')
          ? 'CUSTOM'
          : 'STITCHED';

        const variantSku = `${p.id.toUpperCase()}-${slugify(size).toUpperCase()}`;
        const variant = await prisma.productVariant.create({
          data: {
            productId: created.id,
            sku: variantSku,
            size,
            color: p.color ?? '',
            stitchingType,
          },
        });

        await prisma.inventory.create({
          data: {
            variantId: variant.id,
            quantityAvailable: 25,
            reorderPoint: 5,
            warehouseLocation: 'KHI-MAIN-01',
          },
        });
      }
    } else {
      // Upgrade existing seeded product to 5 gallery images & fashion attributes without wiping variants/orders
      if (existingProduct.images.length < 5) {
        await prisma.productImage.deleteMany({ where: { productId: existingProduct.id } });
        await prisma.productImage.createMany({
          data: galleryImages.map((img) => ({ ...img, productId: existingProduct.id })),
        });
      }
      if (existingProduct.attributes.length === 0) {
        await prisma.productAttribute.createMany({
          data: fashionAttributes.map((attr) => ({ ...attr, productId: existingProduct.id })),
        });
      }
      // Remove fake seeded rating counts if no real reviews exist
      const realReviewCount = await prisma.review.count({ where: { productId: existingProduct.id } });
      if (realReviewCount === 0 && existingProduct.reviewsCount > 0) {
        await prisma.product.update({
          where: { id: existingProduct.id },
          data: { ratingAvg: 0, reviewsCount: 0 },
        });
      }
    }
  }

  // 7. Seed Shipping Zones & Methods (Dhaka, Outside Dhaka, International)
  const shippingConfigs = [
    {
      zoneName: 'Dhaka Delivery',
      countries: ['BD-DHK'],
      methodName: 'Dhaka Same/Next-Day Express',
      carrier: 'Sanaulla Express',
      baseCostUSD: 2,
      freeAboveUSD: 50,
      estimatedDaysMin: 1,
      estimatedDaysMax: 2,
    },
    {
      zoneName: 'Outside Dhaka Delivery',
      countries: ['BD'],
      methodName: 'Nationwide Courier (Outside Dhaka)',
      carrier: 'Steadfast / Pathao',
      baseCostUSD: 4,
      freeAboveUSD: 75,
      estimatedDaysMin: 2,
      estimatedDaysMax: 5,
    },
    {
      zoneName: 'International Express',
      countries: ['US', 'GB', 'CA', 'AE', 'SA', 'AU', 'PK'],
      methodName: 'DHL Express Worldwide',
      carrier: 'DHL',
      baseCostUSD: 15,
      freeAboveUSD: 150,
      estimatedDaysMin: 3,
      estimatedDaysMax: 6,
    },
  ];

  for (const sc of shippingConfigs) {
    const zone = await prisma.shippingZone.upsert({
      where: { name: sc.zoneName },
      update: { countries: sc.countries },
      create: {
        name: sc.zoneName,
        countries: sc.countries,
      },
    });

    const existingMethod = await prisma.shippingMethod.findFirst({
      where: { zoneId: zone.id, name: sc.methodName },
    });
    if (!existingMethod) {
      await prisma.shippingMethod.create({
        data: {
          zoneId: zone.id,
          name: sc.methodName,
          carrier: sc.carrier,
          baseCostUSD: sc.baseCostUSD,
          freeAboveUSD: sc.freeAboveUSD,
          estimatedDaysMin: sc.estimatedDaysMin,
          estimatedDaysMax: sc.estimatedDaysMax,
        },
      });
    }
  }

  // 8. Seed Coupons & Website Settings
  const coupons = [
    { code: 'BLESSED30', description: 'Blessed Friday 30% Off', value: 30, minOrderUSD: 50 },
    { code: 'EID2026', description: 'Eid 2026 Special 20% Off', value: 20, minOrderUSD: 40 },
    { code: 'FLAT15', description: 'Flat 15% Off Sitewide', value: 15, minOrderUSD: 0 },
  ];

  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: {
        code: c.code,
        description: c.description,
        discountType: 'PERCENTAGE',
        value: c.value,
        minOrderUSD: c.minOrderUSD,
        isActive: true,
      },
    });
  }

  const settings = [
    { key: 'store_name', value: 'Sanaulla - The Big Store', group: 'general', isPublic: true },
    { key: 'default_currency', value: 'USD', group: 'currency', isPublic: true },
    { key: 'free_shipping_threshold_usd', value: '150', group: 'shipping', isPublic: true },
  ];

  for (const s of settings) {
    await prisma.websiteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
