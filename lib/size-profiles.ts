import { prisma } from '@/lib/db';

const DEFAULT_SIZE_PROFILES = [
  {
    name: "Women's Clothing",
    slug: 'womens-clothing',
    description: 'Standard stitched apparel sizes for women',
    options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    name: "Men's Clothing",
    slug: 'mens-clothing',
    description: 'Standard stitched apparel sizes for men',
    options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    name: 'Kids Clothing',
    slug: 'kids-clothing',
    description: 'Age-based sizing for children',
    options: ['2Y', '4Y', '6Y', '8Y', '10Y', '12Y'],
  },
  {
    name: 'Shoes',
    slug: 'shoes',
    description: 'EU footwear sizing',
    options: ['38', '39', '40', '41', '42', '43'],
  },
  {
    name: 'Unstitched',
    slug: 'unstitched',
    description: 'Single-option unstitched fabric sets',
    options: ['Unstitched'],
  },
];

export async function ensureDefaultSizeProfiles() {
  const count = await prisma.sizeProfile.count();
  if (count > 0) return;

  for (const profile of DEFAULT_SIZE_PROFILES) {
    await prisma.sizeProfile.upsert({
      where: { slug: profile.slug },
      update: {},
      create: {
        name: profile.name,
        slug: profile.slug,
        description: profile.description,
        options: {
          create: profile.options.map((label, idx) => ({
            label,
            code: label.toUpperCase(),
            sortOrder: idx,
          })),
        },
      },
    });
  }
}
