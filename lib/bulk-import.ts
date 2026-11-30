import { prisma } from '@/lib/db';
import { ImportMode, StitchingType } from '@prisma/client';
import { CanonicalCsvField } from '@/lib/csv';
import { importAndStoreImage, extractGoogleDriveFileId } from '@/lib/image-importer';
import { ensureDefaultSizeProfiles } from '@/lib/size-profiles';
import { recordAuditLog } from '@/lib/logger';

export interface NormalizedImportRow {
  rowNumber: number;
  productName: string;
  productSlug: string;
  description: string;
  categoryRaw: string;
  subcategoryRaw: string;
  brandRaw: string;
  regularPrice: number | null;
  salePrice: number | null;
  parentSku: string;
  color: string;
  size: string;
  variantSku: string;
  stockQuantity: number;
  images: string[];
  productStatus: 'ACTIVE' | 'DRAFT';
  fabric: string;
  gender: string;
  productType: string;
  barcode: string;
  weightGrams: number | null;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  stitchingType: StitchingType;
  trackInventory: boolean;
  rawRow: Record<string, string>;
}

export interface RowValidationError {
  rowNumber: number;
  parentSku: string;
  variantSku: string;
  field: string;
  message: string;
  rawRow: Record<string, string>;
}

export interface ImportPreviewResult {
  totalRows: number;
  uniqueProducts: number;
  totalVariants: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  validImages: number;
  failedImages: number;
  newProducts: number;
  productsToUpdate: number;
  unmappedCategories: string[];
  unmappedSizes: string[];
  errors: RowValidationError[];
  validNormalizedRows: NormalizedImportRow[];
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isSyntaxValidImageUrl(url: string): boolean {
  const t = url.trim();
  if (!t) return false;
  if (t.startsWith('/uploads/products/')) return true;
  if (extractGoogleDriveFileId(t)) return true;
  try {
    const u = new URL(t);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h.endsWith('.local') || h.endsWith('.internal')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function extractMappedRow(
  rawRow: Record<string, string>,
  columnMap: Record<string, CanonicalCsvField | ''>
): Record<CanonicalCsvField, string> {
  const out = {} as Record<CanonicalCsvField, string>;
  for (const [csvHeader, canonical] of Object.entries(columnMap)) {
    if (!canonical) continue;
    if (out[canonical] === undefined || out[canonical] === '') {
      out[canonical] = (rawRow[csvHeader] ?? '').trim();
    }
  }
  return out;
}

export async function validateAndPreviewImport(params: {
  rows: Array<{ rowNumber: number; raw: Record<string, string> }>;
  columnMap: Record<string, CanonicalCsvField | ''>;
  categoryMap?: Record<string, string>; // raw category string -> Category.id
  sizeMap?: Record<string, string>; // raw size string -> canonical size label
  mode: ImportMode;
}): Promise<ImportPreviewResult> {
  await ensureDefaultSizeProfiles();

  const [categories, subcategories, sizeProfiles, existingProducts, existingVariants] =
    await Promise.all([
      prisma.category.findMany({
        where: { deletedAt: null },
        include: { sizeProfile: { include: { options: { where: { isActive: true } } } } },
      }),
      prisma.subcategory.findMany({ where: { deletedAt: null } }),
      prisma.sizeProfile.findMany({
        where: { isActive: true },
        include: { options: { where: { isActive: true } } },
      }),
      prisma.product.findMany({
        where: { deletedAt: null },
        select: { id: true, skuPrefix: true, slug: true },
      }),
      prisma.productVariant.findMany({
        select: { id: true, sku: true, productId: true },
      }),
    ]);

  const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c]));
  const catBySlug = new Map(categories.map((c) => [c.slug.toLowerCase(), c]));
  const catById = new Map(categories.map((c) => [c.id, c]));
  const allGlobalSizeLabels = new Map<string, string>();
  for (const sp of sizeProfiles) {
    for (const opt of sp.options) {
      allGlobalSizeLabels.set(opt.code.toUpperCase(), opt.label);
      allGlobalSizeLabels.set(opt.label.toUpperCase(), opt.label);
    }
  }

  const existingParentSkus = new Map(existingProducts.map((p) => [p.skuPrefix.toUpperCase(), p]));
  const existingVariantSkus = new Map(existingVariants.map((v) => [v.sku.toUpperCase(), v]));

  const errors: RowValidationError[] = [];
  const validNormalizedRows: NormalizedImportRow[] = [];
  const seenVariantSkus = new Set<string>();
  const parentSnapshot = new Map<
    string,
    { productName: string; categoryRaw: string; brandRaw: string; salePrice: number | null }
  >();
  const unmappedCategories = new Set<string>();
  const unmappedSizes = new Set<string>();

  let duplicateRows = 0;
  let validImages = 0;
  let failedImages = 0;

  for (const { rowNumber, raw } of params.rows) {
    const m = extractMappedRow(raw, params.columnMap);
    const productName = (m['Product Name'] || '').trim();
    const parentSku = (m['Parent SKU'] || '').trim().toUpperCase();
    const variantSku = (m['Variant SKU'] || '').trim().toUpperCase();
    const brandRaw = (m['Brand'] || '').trim();
    const rawCatInput = (m['Category'] || '').trim();
    const rawSubcatInput = (m['Subcategory'] || '').trim();
    const color = (m['Color'] || '').trim();
    const rawSize = (m['Size'] || '').trim();
    const mappedSize = rawSize ? (params.sizeMap?.[rawSize] ?? rawSize) : 'Default';

    const rowErrors: RowValidationError[] = [];
    const pushErr = (field: string, message: string) => {
      rowErrors.push({ rowNumber, parentSku, variantSku, field, message, rawRow: raw });
    };

    if (!productName && params.mode === 'CREATE_ONLY') {
      pushErr('Product Name', 'Product Name is required');
    }
    if (!parentSku) pushErr('Parent SKU', 'Parent SKU is required');
    if (!variantSku) pushErr('Variant SKU', 'Variant SKU is required');
    if (!brandRaw && params.mode === 'CREATE_ONLY') pushErr('Brand', 'Brand is required');

    // Duplicate Variant SKU within CSV
    if (variantSku) {
      if (seenVariantSkus.has(variantSku)) {
        duplicateRows++;
        pushErr('Variant SKU', `Duplicate Variant SKU "${variantSku}" in CSV`);
      } else {
        seenVariantSkus.add(variantSku);
      }
    }

    // Prices
    const regStr = (m['Regular Price'] || '').trim();
    const saleStr = (m['Sale Price'] || '').trim();
    const regularPrice = regStr ? Number(regStr) : null;
    const salePrice = saleStr ? Number(saleStr) : regularPrice;

    if (regStr && (!Number.isFinite(regularPrice) || (regularPrice ?? 0) <= 0)) {
      pushErr('Regular Price', 'Regular Price must be a positive number');
    }
    if (saleStr && (!Number.isFinite(salePrice) || (salePrice ?? 0) <= 0)) {
      pushErr('Sale Price', 'Sale Price must be a positive number');
    }
    if (!regStr && !saleStr && params.mode === 'CREATE_ONLY') {
      pushErr('Sale Price', 'Sale Price or Regular Price is required');
    }

    // Stock
    const stockStr = (m['Stock Quantity'] || '').trim();
    const stockQuantity = stockStr === '' ? 0 : Number(stockStr);
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      pushErr('Stock Quantity', 'Stock Quantity must be a non-negative integer (0 or greater)');
    }

    // Category resolution (supports "Parent > Child" syntax or Category Map)
    let resolvedCategory =
      (rawCatInput && params.categoryMap?.[rawCatInput]
        ? catById.get(params.categoryMap[rawCatInput])
        : undefined) ||
      catByName.get(rawCatInput.toLowerCase()) ||
      catBySlug.get(rawCatInput.toLowerCase());

    let effectiveSubcategory = rawSubcatInput;
    if (!resolvedCategory && rawCatInput.includes('>')) {
      const parts = rawCatInput.split('>').map((p) => p.trim());
      const parentMatch =
        catByName.get(parts[0].toLowerCase()) || catBySlug.get(parts[0].toLowerCase());
      const childMatch =
        catByName.get(parts[parts.length - 1].toLowerCase()) ||
        catBySlug.get(parts[parts.length - 1].toLowerCase());
      resolvedCategory = childMatch || parentMatch;
      if (!effectiveSubcategory && parts[1]) {
        effectiveSubcategory = parts[1];
      }
    }

    if (rawCatInput && !resolvedCategory) {
      unmappedCategories.add(rawCatInput);
      pushErr('Category', `Unknown category "${rawCatInput}". Map it or approve creation first.`);
    } else if (!rawCatInput && params.mode === 'CREATE_ONLY') {
      pushErr('Category', 'Category is required');
    }

    // Size validation (if non-empty and not "Default" / "One Size")
    if (rawSize && mappedSize.toLowerCase() !== 'default' && mappedSize.toLowerCase() !== 'one size') {
      const profileOptions = resolvedCategory?.sizeProfile?.options;
      if (profileOptions && profileOptions.length > 0) {
        const allowed = new Set(profileOptions.map((o) => o.code.toUpperCase()));
        if (!allowed.has(mappedSize.toUpperCase())) {
          unmappedSizes.add(rawSize);
          pushErr(
            'Size',
            `Size "${rawSize}" is not in "${resolvedCategory?.sizeProfile?.name}" size profile.`
          );
        }
      } else if (!allGlobalSizeLabels.has(mappedSize.toUpperCase())) {
        unmappedSizes.add(rawSize);
        pushErr('Size', `Unrecognized size "${rawSize}". Map it or add it to a Size Profile.`);
      }
    }

    // Import mode rules
    const existingParent = parentSku ? existingParentSkus.get(parentSku) : undefined;
    const existingVar = variantSku ? existingVariantSkus.get(variantSku) : undefined;

    if (params.mode === 'CREATE_ONLY') {
      if (existingVar) {
        pushErr('Variant SKU', `Variant SKU "${variantSku}" already exists (Create-Only mode)`);
      }
    } else if (params.mode === 'UPDATE_ONLY') {
      if (!existingParent) {
        pushErr('Parent SKU', `Unknown Parent SKU "${parentSku}" (Update-Only mode)`);
      }
    }

    // Consistency across rows sharing Parent SKU
    if (parentSku) {
      const prev = parentSnapshot.get(parentSku);
      if (!prev) {
        parentSnapshot.set(parentSku, {
          productName,
          categoryRaw: rawCatInput,
          brandRaw,
          salePrice,
        });
      } else if (
        (productName && prev.productName && prev.productName !== productName) ||
        (brandRaw && prev.brandRaw && prev.brandRaw.toLowerCase() !== brandRaw.toLowerCase()) ||
        (rawCatInput && prev.categoryRaw && prev.categoryRaw.toLowerCase() !== rawCatInput.toLowerCase())
      ) {
        pushErr(
          'Parent SKU',
          `Conflicting product-level fields (Name/Brand/Category) for Parent SKU "${parentSku}"`
        );
      }
    }

    // Images 1..5
    const rowImages: string[] = [];
    for (const imgCol of ['Image 1', 'Image 2', 'Image 3', 'Image 4', 'Image 5'] as const) {
      const imgVal = (m[imgCol] || '').trim();
      if (!imgVal) continue;
      if (isSyntaxValidImageUrl(imgVal)) {
        validImages++;
        rowImages.push(imgVal);
      } else {
        failedImages++;
        pushErr(imgCol, `Invalid or restricted image URL: ${imgVal}`);
      }
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      continue;
    }

    const stitchingRaw = (m['Stitching Type'] || 'STITCHED').trim().toUpperCase();
    const stitchingType: StitchingType =
      stitchingRaw === 'UNSTITCHED' || mappedSize.toLowerCase() === 'unstitched'
        ? 'UNSTITCHED'
        : stitchingRaw === 'CUSTOM'
        ? 'CUSTOM'
        : 'STITCHED';

    const statusRaw = (m['Product Status'] || 'ACTIVE').trim().toUpperCase();
    const productStatus: 'ACTIVE' | 'DRAFT' =
      statusRaw === 'DRAFT' || statusRaw === 'ARCHIVED' || statusRaw === 'FALSE'
        ? 'DRAFT'
        : 'ACTIVE';

    const weightRaw = (m['Weight (g)'] || '').trim();
    const weightGrams = weightRaw && Number.isFinite(Number(weightRaw)) ? Math.round(Number(weightRaw)) : null;

    const canonicalSize =
      allGlobalSizeLabels.get(mappedSize.toUpperCase()) || mappedSize || 'Default';

    validNormalizedRows.push({
      rowNumber,
      productName: productName || parentSku,
      productSlug: slugify(m['Product Slug'] || productName || parentSku),
      description: m['Description'] || '',
      categoryRaw: resolvedCategory ? resolvedCategory.id : rawCatInput,
      subcategoryRaw: effectiveSubcategory,
      brandRaw,
      regularPrice,
      salePrice,
      parentSku,
      color,
      size: canonicalSize,
      variantSku,
      stockQuantity,
      images: rowImages.slice(0, 5),
      productStatus,
      fabric: m['Fabric'] || '',
      gender: m['Gender'] || '',
      productType: m['Product Type'] || '',
      barcode: m['Barcode'] || '',
      weightGrams,
      tags: (m['Tags'] || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      seoTitle: m['SEO Title'] || '',
      seoDescription: m['SEO Description'] || '',
      stitchingType,
      trackInventory: (m['Track Inventory'] || 'true').trim().toLowerCase() !== 'false',
      rawRow: raw,
    });
  }

  const invalidRowNums = new Set(errors.map((e) => e.rowNumber));
  const uniqueParentSkus = new Set(validNormalizedRows.map((r) => r.parentSku));
  let newProducts = 0;
  let productsToUpdate = 0;
  for (const sku of uniqueParentSkus) {
    if (existingParentSkus.has(sku)) productsToUpdate++;
    else newProducts++;
  }

  return {
    totalRows: params.rows.length,
    uniqueProducts: uniqueParentSkus.size,
    totalVariants: validNormalizedRows.length,
    validRows: validNormalizedRows.length,
    invalidRows: invalidRowNums.size,
    duplicateRows,
    validImages,
    failedImages,
    newProducts,
    productsToUpdate,
    unmappedCategories: Array.from(unmappedCategories),
    unmappedSizes: Array.from(unmappedSizes),
    errors,
    validNormalizedRows,
  };
}

/**
 * Processes a batch of parent-product groups for an ImportJob.
 * Runs safely in chunks so 1,000-2,000+ products never time out a single request.
 */
export async function processImportJobBatch(jobId: string, staffUserId?: string) {
  const job = await prisma.importJob.findUnique({ where: { id: jobId } });
  if (!job) throw new Error('Import job not found');

  const rows = (job.payloadJson as unknown as NormalizedImportRow[]) || [];
  if (rows.length === 0) {
    return prisma.importJob.update({
      where: { id: jobId },
      data: {
        status: job.invalidRows > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED',
        completedAt: new Date(),
      },
    });
  }

  // Group rows by Parent SKU preserving row order
  const groupsMap = new Map<string, NormalizedImportRow[]>();
  for (const r of rows) {
    const arr = groupsMap.get(r.parentSku) || [];
    arr.push(r);
    groupsMap.set(r.parentSku, arr);
  }
  const allGroups = Array.from(groupsMap.entries());

  // Determine offset based on processedRows
  let seenRows = 0;
  let startGroupIdx = 0;
  for (let i = 0; i < allGroups.length; i++) {
    if (seenRows >= job.processedRows) {
      startGroupIdx = i;
      break;
    }
    seenRows += allGroups[i][1].length;
    if (i === allGroups.length - 1) startGroupIdx = allGroups.length;
  }

  if (startGroupIdx >= allGroups.length) {
    const finalStatus = job.invalidRows > 0 || job.failedImages > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED';
    return prisma.importJob.update({
      where: { id: jobId },
      data: { status: finalStatus, completedAt: new Date() },
    });
  }

  await prisma.importJob.update({
    where: { id: jobId },
    data: { status: 'PROCESSING', startedAt: job.startedAt ?? new Date() },
  });

  const batchGroups = allGroups.slice(startGroupIdx, startGroupIdx + Math.max(1, job.batchSize));
  const imageCache = new Map<string, { ok: boolean; storedUrl?: string; error?: string }>();

  let batchProcessedRows = 0;
  let batchCreatedProducts = 0;
  let batchUpdatedProducts = 0;
  let batchCreatedVariants = 0;
  let batchUpdatedVariants = 0;
  let batchValidImages = 0;
  let batchFailedImages = 0;

  for (const [parentSku, groupRows] of batchGroups) {
    const first = groupRows[0];
    batchProcessedRows += groupRows.length;

    try {
      // 1. Download & validate unique images for this product (max 5)
      const collectedSourceUrls: string[] = [];
      for (const r of groupRows) {
        for (const u of r.images) {
          if (!collectedSourceUrls.includes(u) && collectedSourceUrls.length < 5) {
            collectedSourceUrls.push(u);
          }
        }
      }

      const validatedImageUrls: string[] = [];
      for (let idx = 0; idx < collectedSourceUrls.length; idx++) {
        const srcUrl = collectedSourceUrls[idx];
        let res = imageCache.get(srcUrl);
        if (!res) {
          res = await importAndStoreImage(srcUrl);
          imageCache.set(srcUrl, res);
        }
        if (res.ok && res.storedUrl) {
          validatedImageUrls.push(res.storedUrl);
          batchValidImages++;
        } else {
          batchFailedImages++;
          await prisma.importError.create({
            data: {
              jobId,
              rowNumber: first.rowNumber,
              parentSku,
              variantSku: first.variantSku,
              field: `Image ${idx + 1}`,
              message: res.error || 'Image download failed',
              rawRowJson: first.rawRow,
            },
          });
        }
      }

      // 2. Ensure Brand exists (match by slug OR case-insensitive name to avoid unique constraint clashes)
      const brandName = (first.brandRaw || 'Sanaulla').trim();
      const brandSlug = slugify(brandName) || 'sanaulla';
      let brand = await prisma.brand.findFirst({
        where: {
          OR: [
            { slug: brandSlug },
            { name: { equals: brandName, mode: 'insensitive' } },
          ],
        },
      });
      if (brand) {
        if (brand.deletedAt) {
          brand = await prisma.brand.update({
            where: { id: brand.id },
            data: { deletedAt: null },
          });
        }
      } else {
        brand = await prisma.brand.create({
          data: { name: brandName, slug: brandSlug },
        });
      }

      // 3. Resolve Optional Subcategory if provided (match by categoryId + case-insensitive name)
      let subcategoryId: string | null = null;
      if (first.subcategoryRaw) {
        const subName = first.subcategoryRaw.trim();
        let sub = await prisma.subcategory.findFirst({
          where: {
            categoryId: first.categoryRaw,
            name: { equals: subName, mode: 'insensitive' },
          },
        });
        if (sub) {
          if (sub.deletedAt) {
            sub = await prisma.subcategory.update({
              where: { id: sub.id },
              data: { deletedAt: null },
            });
          }
          subcategoryId = sub.id;
        } else {
          const parentCat = await prisma.category.findUnique({
            where: { id: first.categoryRaw },
            select: { slug: true },
          });
          let subSlug = slugify(`${parentCat?.slug || first.categoryRaw}-${subName}`);
          const slugTaken = await prisma.subcategory.findUnique({ where: { slug: subSlug } });
          if (slugTaken) {
            subSlug = `${subSlug}-${first.categoryRaw.slice(-4)}`;
          }
          const createdSub = await prisma.subcategory.create({
            data: {
              categoryId: first.categoryRaw,
              name: subName,
              slug: subSlug,
            },
          });
          subcategoryId = createdSub.id;
        }
      }

      // 4. Transactional Product + Images + Variants + Inventory Upsert
      await prisma.$transaction(async (tx) => {
        const existingProduct = await tx.product.findUnique({
          where: { skuPrefix: parentSku },
          include: { images: true },
        });

        let productId: string;
        const salePrice = first.salePrice ?? first.regularPrice ?? 0;
        const originalPrice =
          first.regularPrice && first.regularPrice > salePrice ? first.regularPrice : null;

        if (!existingProduct) {
          if (job.mode === 'UPDATE_ONLY') {
            throw new Error(`Parent SKU "${parentSku}" not found for update`);
          }
          // Ensure unique slug
          let finalSlug = first.productSlug || slugify(parentSku);
          const slugClash = await tx.product.findUnique({ where: { slug: finalSlug } });
          if (slugClash) finalSlug = `${finalSlug}-${slugify(parentSku)}`;

          const created = await tx.product.create({
            data: {
              title: first.productName,
              slug: finalSlug,
              skuPrefix: parentSku,
              description: first.description || null,
              brandId: brand.id,
              categoryId: first.categoryRaw,
              subcategoryId,
              priceUSD: salePrice,
              originalPriceUSD: originalPrice,
              fabric: first.fabric || null,
              color: first.color || null,
              gender: first.gender || null,
              productType: first.productType || null,
              weightGrams: first.weightGrams,
              tags: first.tags,
              seoTitle: first.seoTitle || null,
              seoDescription: first.seoDescription || null,
              trackInventory: first.trackInventory,
              isActive: first.productStatus === 'ACTIVE',
            },
          });
          productId = created.id;
          batchCreatedProducts++;
        } else {
          if (job.mode === 'CREATE_ONLY') {
            throw new Error(`Parent SKU "${parentSku}" already exists (Create-Only mode)`);
          }
          const updateData: Record<string, unknown> = {
            brandId: brand.id,
            categoryId: first.categoryRaw,
            isActive: first.productStatus === 'ACTIVE',
            trackInventory: first.trackInventory,
          };
          if (first.productName) updateData.title = first.productName;
          if (salePrice > 0) updateData.priceUSD = salePrice;
          if (originalPrice !== null) updateData.originalPriceUSD = originalPrice;
          if (first.description || job.clearEmptyCells) updateData.description = first.description || null;
          if (first.fabric || job.clearEmptyCells) updateData.fabric = first.fabric || null;
          if (first.color || job.clearEmptyCells) updateData.color = first.color || null;
          if (first.gender || job.clearEmptyCells) updateData.gender = first.gender || null;
          if (first.productType || job.clearEmptyCells) updateData.productType = first.productType || null;
          if (first.weightGrams !== null || job.clearEmptyCells) updateData.weightGrams = first.weightGrams;
          if (first.tags.length > 0 || job.clearEmptyCells) updateData.tags = first.tags;
          if (first.seoTitle || job.clearEmptyCells) updateData.seoTitle = first.seoTitle || null;
          if (first.seoDescription || job.clearEmptyCells) updateData.seoDescription = first.seoDescription || null;
          if (subcategoryId) updateData.subcategoryId = subcategoryId;

          await tx.product.update({ where: { id: existingProduct.id }, data: updateData });
          productId = existingProduct.id;
          batchUpdatedProducts++;
        }

        // Preserve existing images; add only non-duplicate validated images up to max 5
        if (validatedImageUrls.length > 0) {
          const existingImgs = await tx.productImage.findMany({
            where: { productId },
            orderBy: { sortOrder: 'asc' },
          });
          const existingSet = new Set(existingImgs.map((i) => i.url));
          let nextOrder = existingImgs.length;
          for (const imgUrl of validatedImageUrls) {
            if (existingSet.has(imgUrl) || nextOrder >= 5) continue;
            await tx.productImage.create({
              data: {
                productId,
                url: imgUrl,
                alt: first.productName,
                isPrimary: existingImgs.length === 0 && nextOrder === 0,
                sortOrder: nextOrder,
              },
            });
            existingSet.add(imgUrl);
            nextOrder++;
          }
        }

        // Upsert each variant & its inventory
        for (const vRow of groupRows) {
          const existingVar = await tx.productVariant.findUnique({
            where: { sku: vRow.variantSku },
            include: { inventory: true },
          });

          const vPrice = vRow.salePrice && vRow.salePrice !== salePrice ? vRow.salePrice : null;

          if (!existingVar) {
            const variant = await tx.productVariant.create({
              data: {
                productId,
                sku: vRow.variantSku,
                size: vRow.size,
                color: vRow.color || '',
                barcode: vRow.barcode || null,
                stitchingType: vRow.stitchingType,
                priceUSD: vPrice,
              },
            });
            const inv = await tx.inventory.create({
              data: {
                variantId: variant.id,
                quantityAvailable: vRow.stockQuantity,
              },
            });
            if (vRow.stockQuantity > 0) {
              await tx.stockMovement.create({
                data: {
                  inventoryId: inv.id,
                  userId: staffUserId || null,
                  type: 'INBOUND',
                  quantity: vRow.stockQuantity,
                  reference: `IMPORT:${jobId.slice(-6)}`,
                  notes: 'Bulk CSV import initial stock',
                },
              });
            }
            batchCreatedVariants++;
          } else {
            await tx.productVariant.update({
              where: { id: existingVar.id },
              data: {
                size: vRow.size,
                color: vRow.color || '',
                ...(vRow.barcode || job.clearEmptyCells ? { barcode: vRow.barcode || null } : {}),
                stitchingType: vRow.stitchingType,
                ...(vPrice !== null ? { priceUSD: vPrice } : {}),
              },
            });
            if (existingVar.inventory) {
              const delta = vRow.stockQuantity - existingVar.inventory.quantityAvailable;
              await tx.inventory.update({
                where: { id: existingVar.inventory.id },
                data: { quantityAvailable: vRow.stockQuantity },
              });
              if (delta !== 0) {
                await tx.stockMovement.create({
                  data: {
                    inventoryId: existingVar.inventory.id,
                    userId: staffUserId || null,
                    type: 'ADJUSTMENT',
                    quantity: delta,
                    reference: `IMPORT:${jobId.slice(-6)}`,
                    notes: 'Bulk CSV import stock update',
                  },
                });
              }
            }
            batchUpdatedVariants++;
          }
        }
      });
    } catch (err) {
      for (const r of groupRows) {
        await prisma.importError.create({
          data: {
            jobId,
            rowNumber: r.rowNumber,
            parentSku,
            variantSku: r.variantSku,
            field: 'BatchExecution',
            message: err instanceof Error ? err.message : 'Unexpected database error',
            rawRowJson: r.rawRow,
          },
        });
      }
    }
  }

  const nextProcessed = Math.min(job.validRows, job.processedRows + batchProcessedRows);
  const isDone = startGroupIdx + batchGroups.length >= allGroups.length || nextProcessed >= job.validRows;
  const totalFailed = job.invalidRows + job.failedImages + batchFailedImages;

  const updatedJob = await prisma.importJob.update({
    where: { id: jobId },
    data: {
      processedRows: nextProcessed,
      createdProducts: { increment: batchCreatedProducts },
      updatedProducts: { increment: batchUpdatedProducts },
      createdVariants: { increment: batchCreatedVariants },
      updatedVariants: { increment: batchUpdatedVariants },
      validImages: { increment: batchValidImages },
      failedImages: { increment: batchFailedImages },
      status: isDone ? (totalFailed > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED') : 'PROCESSING',
      ...(isDone ? { completedAt: new Date() } : {}),
    },
  });

  if (isDone) {
    await recordAuditLog({
      userId: staffUserId,
      action: 'BULK_PRODUCT_IMPORT_COMPLETED',
      entityType: 'ImportJob',
      entityId: jobId,
      metadata: {
        fileName: job.fileName,
        mode: job.mode,
        createdProducts: updatedJob.createdProducts,
        updatedProducts: updatedJob.updatedProducts,
        createdVariants: updatedJob.createdVariants,
        updatedVariants: updatedJob.updatedVariants,
      },
    });
  }

  return updatedJob;
}
