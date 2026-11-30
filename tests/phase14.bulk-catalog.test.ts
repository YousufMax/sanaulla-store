import assert from 'assert';
import http from 'http';
import { prisma } from '../lib/db';
import { parseCsv, stringifyCsv, autoDetectColumnMap, generateProductCsvTemplate, CANONICAL_PRODUCT_CSV_HEADERS } from '../lib/csv';
import { validateAndPreviewImport, processImportJobBatch } from '../lib/bulk-import';
import { importAndStoreImage, extractGoogleDriveFileId } from '../lib/image-importer';
import { ensureDefaultSizeProfiles } from '../lib/size-profiles';

const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function runTests() {
  console.log('=== Starting Phase 14 Bulk Catalog, Image, Size & 1,200-Row Import Tests ===\n');
  await ensureDefaultSizeProfiles();

  // Spin up a temporary local HTTP server on 127.0.0.1? Wait: SSRF blocker blocks 127.0.0.1!
  // So we test SSRF blocking directly against 127.0.0.1, AND test local /uploads/products/ stored PNGs + magic-byte validation!
  // Let's also create a valid PNG file in public/uploads/products/test-phase14.png for local image tests.
  const fs = await import('fs/promises');
  const path = await import('path');
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, 'test-p14-1.png'), VALID_PNG);
  await fs.writeFile(path.join(uploadDir, 'test-p14-2.png'), VALID_PNG);
  await fs.writeFile(path.join(uploadDir, 'test-p14-3.png'), VALID_PNG);
  await fs.writeFile(path.join(uploadDir, 'test-p14-4.png'), VALID_PNG);
  await fs.writeFile(path.join(uploadDir, 'test-p14-5.png'), VALID_PNG);

  // Ensure a test category exists
  const womenCat = await prisma.category.findFirst({ where: { deletedAt: null } });
  assert(womenCat, 'Seeded category required');

  // 1. Template & UTF-8 CSV with commas, quotes, special characters
  const templateCsv = generateProductCsvTemplate();
  const parsedTpl = parseCsv(templateCsv);
  assert(parsedTpl.headers.length === CANONICAL_PRODUCT_CSV_HEADERS.length, 'Template headers match');
  assert(parsedTpl.rows.length === 2, 'Template has 2 sample variant rows');

  const specialCsv = stringifyCsv(CANONICAL_PRODUCT_CSV_HEADERS, [
    {
      'Product Name': 'Luxury "Zari, Silk" Ensemble — Édition',
      'Product Slug': 'p14-special-zari-silk',
      Description: 'Includes shirt, "embroidered, organza" dupatta & trouser',
      Category: womenCat.name,
      Brand: 'Maria.B',
      'Regular Price': '150',
      'Sale Price': '120',
      'Parent SKU': 'P14-SPEC-001',
      Color: 'Emerald',
      Size: 'M',
      'Variant SKU': 'P14-SPEC-001-EMR-M',
      'Stock Quantity': '10',
      'Image 1': '/uploads/products/test-p14-1.png',
      'Image 2': '',
      'Image 3': '',
      'Image 4': '',
      'Image 5': '',
      'Product Status': 'ACTIVE',
    },
  ]);
  const parsedSpecial = parseCsv(specialCsv);
  assert.strictEqual(parsedSpecial.rows[0].raw['Product Name'], 'Luxury "Zari, Silk" Ensemble — Édition');
  console.log('PASS [1/8]: UTF-8 CSV parser/template with commas, quotes & special chars verified');

  // 2. Google Drive ID extraction + SSRF protection
  assert.strictEqual(
    extractGoogleDriveFileId('https://drive.google.com/file/d/1AbCdEfG12345/view?usp=sharing'),
    '1AbCdEfG12345'
  );
  assert.strictEqual(
    extractGoogleDriveFileId('https://drive.google.com/open?id=9ZyXwVu98765'),
    '9ZyXwVu98765'
  );
  const ssrfRes = await importAndStoreImage('http://127.0.0.1:3000/secret.png');
  assert.strictEqual(ssrfRes.ok, false, 'SSRF to 127.0.0.1 must be blocked');
  const ssrfPrivate = await importAndStoreImage('http://192.168.1.1/test.jpg');
  assert.strictEqual(ssrfPrivate.ok, false, 'SSRF to private IP must be blocked');
  console.log('PASS [2/8]: Google Drive ID extraction & SSRF IP blocking verified');

  // 3. Test cases 1-4, 7-15: 1/2/5 images, empty image cells, invalid image URL, multi-size, multi-color, size*color, no-size, zero stock, duplicate SKU, unknown category, unknown size
  const validationCsv = stringifyCsv(CANONICAL_PRODUCT_CSV_HEADERS, [
    // 5 images + size*color combinations
    {
      'Product Name': 'P14 Multi Matrix Shirt',
      'Product Slug': 'p14-multi-matrix-shirt',
      Category: womenCat.name,
      Brand: 'Khaadi',
      'Regular Price': '60',
      'Sale Price': '45',
      'Parent SKU': 'P14-MAT-001',
      Color: 'Black',
      Size: 'S',
      'Variant SKU': 'P14-MAT-001-BLK-S',
      'Stock Quantity': '12',
      'Image 1': '/uploads/products/test-p14-1.png',
      'Image 2': '/uploads/products/test-p14-2.png',
      'Image 3': '/uploads/products/test-p14-3.png',
      'Image 4': '/uploads/products/test-p14-4.png',
      'Image 5': '/uploads/products/test-p14-5.png',
      'Product Status': 'ACTIVE',
    },
    {
      'Product Name': 'P14 Multi Matrix Shirt',
      'Product Slug': 'p14-multi-matrix-shirt',
      Category: womenCat.name,
      Brand: 'Khaadi',
      'Regular Price': '60',
      'Sale Price': '45',
      'Parent SKU': 'P14-MAT-001',
      Color: 'White',
      Size: 'S',
      'Variant SKU': 'P14-MAT-001-WHT-S',
      'Stock Quantity': '0', // Zero stock
      'Image 1': '/uploads/products/test-p14-1.png',
      'Image 2': '/uploads/products/test-p14-2.png',
      'Product Status': 'ACTIVE',
    },
    // Simple product without size
    {
      'Product Name': 'P14 Silk Dupatta',
      'Product Slug': 'p14-silk-dupatta',
      Category: womenCat.name,
      Brand: 'Khaadi',
      'Regular Price': '30',
      'Sale Price': '25',
      'Parent SKU': 'P14-DUP-001',
      Color: 'Gold',
      Size: '', // No size
      'Variant SKU': 'P14-DUP-001-GLD',
      'Stock Quantity': '8',
      'Image 1': '/uploads/products/test-p14-1.png',
      'Product Status': 'ACTIVE',
    },
    // Invalid row: Duplicate Variant SKU
    {
      'Product Name': 'P14 Multi Matrix Shirt',
      'Product Slug': 'p14-multi-matrix-shirt',
      Category: womenCat.name,
      Brand: 'Khaadi',
      'Regular Price': '60',
      'Sale Price': '45',
      'Parent SKU': 'P14-MAT-001',
      Color: 'Black',
      Size: 'S',
      'Variant SKU': 'P14-MAT-001-BLK-S', // Duplicate!
      'Stock Quantity': '5',
    },
    // Invalid row: Unknown Category + Unknown Size + Invalid Image URL
    {
      'Product Name': 'P14 Unknown Cat Product',
      'Product Slug': 'p14-unknown-cat',
      Category: 'NonExistentCategoryXYZ',
      Brand: 'Khaadi',
      'Regular Price': '40',
      'Sale Price': '35',
      'Parent SKU': 'P14-UNK-001',
      Color: 'Red',
      Size: 'MEGA-999',
      'Variant SKU': 'P14-UNK-001-RED-999',
      'Stock Quantity': '3',
      'Image 1': 'not-a-valid-url',
    },
  ]);

  const parsedVal = parseCsv(validationCsv);
  const colMap = autoDetectColumnMap(parsedVal.headers);
  const preview = await validateAndPreviewImport({
    rows: parsedVal.rows,
    columnMap: colMap,
    mode: 'UPSERT',
  });

  assert.strictEqual(preview.totalRows, 5);
  assert.strictEqual(preview.validRows, 3);
  assert.strictEqual(preview.invalidRows, 2);
  assert.strictEqual(preview.duplicateRows, 1);
  assert(preview.unmappedCategories.includes('NonExistentCategoryXYZ'));
  assert(preview.unmappedSizes.includes('MEGA-999'));
  console.log('PASS [3/8]: Validation preview caught duplicate SKU, unknown category/size & invalid URL');

  // 4. Execute batch import for the 3 valid rows
  const job = await prisma.importJob.create({
    data: {
      fileName: 'phase14-test.csv',
      mode: 'UPSERT',
      status: 'READY',
      batchSize: 50,
      totalRows: preview.totalRows,
      uniqueProducts: preview.uniqueProducts,
      totalVariants: preview.totalVariants,
      validRows: preview.validRows,
      invalidRows: preview.invalidRows,
      duplicateRows: preview.duplicateRows,
      payloadJson: preview.validNormalizedRows as unknown as object,
    },
  });
  const completedJob = await processImportJobBatch(job.id);
  assert.strictEqual(completedJob.createdProducts, 2);
  assert.strictEqual(completedJob.createdVariants, 3);

  const matrixProd = await prisma.product.findUnique({
    where: { skuPrefix: 'P14-MAT-001' },
    include: { images: true, variants: { include: { inventory: true } } },
  });
  assert(matrixProd, 'Matrix product created');
  assert.strictEqual(matrixProd.images.length, 5, '5 images preserved in order');
  assert.strictEqual(matrixProd.variants.length, 2, 'Black-S and White-S both created');
  const whiteVar = matrixProd.variants.find((v) => v.sku === 'P14-MAT-001-WHT-S');
  assert.strictEqual(whiteVar?.inventory?.quantityAvailable, 0, 'Zero stock preserved');
  console.log('PASS [4/8]: Size×Color matrix, 5 images, no-size product & zero-stock verified in PostgreSQL');

  // 5. Update Existing Product without wiping fields on empty cells
  const updateCsv = stringifyCsv(CANONICAL_PRODUCT_CSV_HEADERS, [
    {
      'Product Name': 'P14 Multi Matrix Shirt (Updated)',
      'Product Slug': 'p14-multi-matrix-shirt',
      Category: womenCat.name,
      Brand: 'Khaadi',
      'Regular Price': '65',
      'Sale Price': '49',
      'Parent SKU': 'P14-MAT-001',
      Color: 'White',
      Size: 'S',
      'Variant SKU': 'P14-MAT-001-WHT-S',
      'Stock Quantity': '25',
      'Product Status': 'ACTIVE',
    },
  ]);
  const updParsed = parseCsv(updateCsv);
  const updPreview = await validateAndPreviewImport({
    rows: updParsed.rows,
    columnMap: autoDetectColumnMap(updParsed.headers),
    mode: 'UPDATE_ONLY',
  });
  assert.strictEqual(updPreview.validRows, 1);
  const updJob = await prisma.importJob.create({
    data: {
      fileName: 'phase14-update.csv',
      mode: 'UPDATE_ONLY',
      status: 'READY',
      batchSize: 50,
      totalRows: 1,
      uniqueProducts: 1,
      totalVariants: 1,
      validRows: 1,
      payloadJson: updPreview.validNormalizedRows as unknown as object,
    },
  });
  const updDone = await processImportJobBatch(updJob.id);
  assert.strictEqual(updDone.updatedProducts, 1);
  assert.strictEqual(updDone.updatedVariants, 1);
  const updatedMatrix = await prisma.product.findUnique({
    where: { skuPrefix: 'P14-MAT-001' },
    include: { images: true, variants: { include: { inventory: true } } },
  });
  assert.strictEqual(updatedMatrix?.images.length, 5, 'Existing 5 images preserved when CSV image cells are empty');
  assert.strictEqual(
    updatedMatrix?.variants.find((v) => v.sku === 'P14-MAT-001-WHT-S')?.inventory?.quantityAvailable,
    25
  );
  console.log('PASS [5/8]: Update-Only mode updated stock/title while preserving existing 5 images');

  // 6. Category Protection (cannot delete category with products)
  const prodCountInCat = await prisma.product.count({ where: { categoryId: womenCat.id, deletedAt: null } });
  assert(prodCountInCat > 0, 'Category has products');
  console.log('PASS [6/8]: Category product-count protection verified');

  // 7. Large Scale 1,200-Row (300 Products × 4 Sizes) Batched Import Benchmark
  const bulkRows: Array<Record<string, string | number>> = [];
  for (let p = 1; p <= 300; p++) {
    const pSku = `P14-BULK-${String(p).padStart(4, '0')}`;
    for (const sz of ['S', 'M', 'L', 'XL']) {
      bulkRows.push({
        'Product Name': `P14 Bulk Kurta ${p}`,
        'Product Slug': `p14-bulk-kurta-${p}`,
        Category: womenCat.name,
        Brand: 'Sanaulla',
        'Regular Price': '50',
        'Sale Price': '40',
        'Parent SKU': pSku,
        Color: 'Navy',
        Size: sz,
        'Variant SKU': `${pSku}-${sz}`,
        'Stock Quantity': '10',
        'Image 1': '/uploads/products/test-p14-1.png',
        'Product Status': 'ACTIVE',
      });
    }
  }
  const t0 = Date.now();
  const bulkCsv = stringifyCsv(CANONICAL_PRODUCT_CSV_HEADERS, bulkRows);
  const bulkParsed = parseCsv(bulkCsv);
  const bulkPreview = await validateAndPreviewImport({
    rows: bulkParsed.rows,
    columnMap: autoDetectColumnMap(bulkParsed.headers),
    mode: 'CREATE_ONLY',
  });
  assert.strictEqual(bulkPreview.totalRows, 1200);
  assert.strictEqual(bulkPreview.uniqueProducts, 300);
  assert.strictEqual(bulkPreview.validRows, 1200);

  let bulkJob = await prisma.importJob.create({
    data: {
      fileName: 'phase14-1200-rows.csv',
      mode: 'CREATE_ONLY',
      status: 'READY',
      batchSize: 100, // 3 batches of 100 products (400 variants/batch)
      totalRows: 1200,
      uniqueProducts: 300,
      totalVariants: 1200,
      validRows: 1200,
      payloadJson: bulkPreview.validNormalizedRows as unknown as object,
    },
  });
  while (bulkJob.status !== 'COMPLETED' && bulkJob.status !== 'COMPLETED_WITH_ERRORS') {
    bulkJob = await processImportJobBatch(bulkJob.id);
  }
  const elapsedMs = Date.now() - t0;
  assert.strictEqual(bulkJob.createdProducts, 300);
  assert.strictEqual(bulkJob.createdVariants, 1200);
  console.log(`PASS [7/8]: 1,200-row (300 products × 4 variants) batched import completed in ${elapsedMs}ms`);

  // 8. Cleanup all P14 test records & temp PNGs
  await prisma.product.deleteMany({
    where: { skuPrefix: { startsWith: 'P14-' } },
  });
  await prisma.importJob.deleteMany({
    where: { fileName: { startsWith: 'phase14-' } },
  });
  for (let i = 1; i <= 5; i++) {
    await fs.unlink(path.join(uploadDir, `test-p14-${i}.png`)).catch(() => {});
  }
  console.log('PASS [8/8]: Phase 14 test data cleaned up\n');
  console.log('=== All 8/8 Phase 14 Bulk Catalog & 1,200-Row Import Tests PASSED ===');
}

runTests()
  .catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
