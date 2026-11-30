import assert from 'node:assert/strict';
import { prisma } from '../lib/db';
import {
  getCatalogProducts,
  getFilterFacetOptions,
  getProductDetailBySlug,
  getAllBrandsWithCounts,
} from '../lib/catalog';
import sitemap from '../app/sitemap';

async function runPhase03Tests() {
  console.log('=== Starting Phase 03 Product System & SEO Tests ===\n');

  // 1. Verify all products have 5 distinct gallery images & fashion attributes
  const sampleProducts = await prisma.product.findMany({
    take: 10,
    include: { images: true, attributes: true, variants: { include: { inventory: true } } },
  });
  assert.ok(sampleProducts.length > 0, 'Expected seeded products');
  for (const p of sampleProducts) {
    assert.equal(p.images.length, 5, `Product ${p.slug} must have 5 gallery images`);
    const uniqueUrls = new Set(p.images.map((i) => i.url));
    assert.equal(uniqueUrls.size, 5, `Product ${p.slug} must have 5 distinct image URLs`);
    assert.ok(p.attributes.length >= 6, `Product ${p.slug} must have fashion attributes`);
    assert.ok(p.variants.length >= 1, `Product ${p.slug} must have variants`);
  }
  console.log('PASS [1/6]: 5-image distinct galleries & fashion attributes verified');

  // 2. Verify collection filtering (Women, Men, Kids, Eid, Sale, New, Bestsellers)
  const [women, men, kids, eid, newArr, best, sale] = await Promise.all([
    getCatalogProducts({ categorySlugs: ['women', 'eid', 'festive', 'pret', 'unstitched'] }),
    getCatalogProducts({ categorySlugs: ['men'] }),
    getCatalogProducts({ categorySlugs: ['kids'] }),
    getCatalogProducts({ categorySlugs: ['eid', 'festive'] }),
    getCatalogProducts({ isNew: true }),
    getCatalogProducts({ isBestseller: true }),
    getCatalogProducts({ onSaleOnly: true }),
  ]);
  assert.ok(women.total >= 10);
  assert.ok(men.total >= 6);
  assert.ok(kids.total >= 6);
  assert.ok(eid.total >= 6);
  assert.ok(newArr.total >= 5);
  assert.ok(best.total >= 5);
  assert.ok(sale.total >= 10);
  console.log('PASS [2/6]: All 7 collection queries return live PostgreSQL results');

  // 3. Verify multi-facet filtering (gender, season, fabric, inStock, price, sort)
  const filtered = await getCatalogProducts({
    gender: 'Men',
    inStockOnly: true,
    maxPrice: 100,
    sortBy: 'price-low',
  });
  assert.ok(filtered.items.length >= 1);
  for (let i = 1; i < filtered.items.length; i++) {
    assert.ok(filtered.items[i].priceUSD >= filtered.items[i - 1].priceUSD);
  }
  console.log('PASS [3/6]: Gender, availability, price & sorting filters verified');

  // 4. Verify facets & brands directory
  const [facets, brands] = await Promise.all([
    getFilterFacetOptions(),
    getAllBrandsWithCounts(),
  ]);
  assert.ok(facets.brands.length >= 10);
  assert.ok(facets.fabrics.length >= 5);
  assert.ok(facets.genders.length >= 2);
  assert.ok(brands.length >= 10);
  console.log('PASS [4/6]: Facet options & brand directory counts verified');

  // 5. Verify individual product detail page data & no fake reviews
  const firstProduct = sampleProducts[0];
  const detail = await getProductDetailBySlug(firstProduct.slug);
  assert.ok(detail !== null);
  assert.equal(detail.product.images.length, 5);
  assert.equal(detail.product.reviewsCount, 0, 'Must not contain fake seeded review counts');
  assert.ok(detail.relatedProducts.length > 0);
  console.log('PASS [5/6]: Product detail DTO, 5-image gallery, related products & zero fake reviews verified');

  // 6. Verify Dynamic Sitemap generation
  const sitemapEntries = await sitemap();
  assert.ok(sitemapEntries.some((e) => e.url.endsWith('/women')));
  assert.ok(sitemapEntries.some((e) => e.url.includes('/products/')));
  assert.ok(sitemapEntries.some((e) => e.url.includes('/brands/')));
  console.log(`PASS [6/6]: Dynamic sitemap generated (${sitemapEntries.length} URLs)`);

  console.log('\n=== All 6/6 Phase 03 Catalog & SEO Tests PASSED ===');
}

runPhase03Tests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
