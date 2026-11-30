import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { ImportMode } from '@prisma/client';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, AppError, NotFoundError } from '@/lib/errors';
import { parseCsv, autoDetectColumnMap, stringifyCsv, CANONICAL_PRODUCT_CSV_HEADERS } from '@/lib/csv';
import { validateAndPreviewImport, processImportJobBatch } from '@/lib/bulk-import';
import { recordAuditLog } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_READ, req);
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');
    const format = searchParams.get('format');

    if (jobId) {
      const job = await prisma.importJob.findUnique({
        where: { id: jobId },
        include: {
          errors: {
            orderBy: { rowNumber: 'asc' },
            take: format === 'errors-csv' ? 5000 : 200,
          },
        },
      });
      if (!job) throw new NotFoundError('Import job not found');

      if (format === 'errors-csv') {
        const headers = ['Row Number', 'Parent SKU', 'Variant SKU', 'Field', 'Error Message', ...CANONICAL_PRODUCT_CSV_HEADERS];
        const rows = job.errors.map((err) => {
          const raw = (err.rawRowJson as Record<string, string>) || {};
          return {
            'Row Number': err.rowNumber,
            'Parent SKU': err.parentSku || '',
            'Variant SKU': err.variantSku || '',
            Field: err.field || '',
            'Error Message': err.message,
            ...raw,
          };
        });
        const csv = stringifyCsv(headers, rows);
        return new NextResponse(csv, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="import-errors-${jobId.slice(-6)}.csv"`,
          },
        });
      }

      return NextResponse.json({ success: true, data: job });
    }

    const jobs = await prisma.importJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: {
        id: true,
        fileName: true,
        mode: true,
        status: true,
        batchSize: true,
        totalRows: true,
        uniqueProducts: true,
        totalVariants: true,
        validRows: true,
        invalidRows: true,
        duplicateRows: true,
        processedRows: true,
        createdProducts: true,
        updatedProducts: true,
        createdVariants: true,
        updatedVariants: true,
        validImages: true,
        failedImages: true,
        createdAt: true,
        completedAt: true,
      },
    });

    return NextResponse.json({ success: true, data: jobs });
  } catch (error) {
    return handleApiError(error, 'AdminImportJobsGet');
  }
}

export async function POST(req: NextRequest) {
  try {
    const staffCtx = await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const body = await req.json();
    const action = String(body.action || 'preview');

    if (action === 'preview') {
      const csvText = z.string().min(1, 'CSV content is required').parse(body.csvText);
      const fileName = String(body.fileName || 'products-import.csv').slice(0, 150);
      const mode = z.enum(['CREATE_ONLY', 'UPDATE_ONLY', 'UPSERT']).default('UPSERT').parse(body.mode) as ImportMode;
      const batchSize = Math.min(200, Math.max(5, Number(body.batchSize || 50)));
      const clearEmptyCells = Boolean(body.clearEmptyCells);

      const parsed = parseCsv(csvText);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        throw new AppError('CSV file contains no data rows.', 400, 'EMPTY_CSV');
      }

      const detectedColumnMap = autoDetectColumnMap(parsed.headers);
      const columnMap = body.columnMap || detectedColumnMap;
      const categoryMap = body.categoryMap || {};
      const sizeMap = body.sizeMap || {};

      const preview = await validateAndPreviewImport({
        rows: parsed.rows,
        columnMap,
        categoryMap,
        sizeMap,
        mode,
      });

      const job = await prisma.importJob.create({
        data: {
          userId: staffCtx.userId,
          fileName,
          mode,
          status: 'READY',
          batchSize,
          clearEmptyCells,
          totalRows: preview.totalRows,
          uniqueProducts: preview.uniqueProducts,
          totalVariants: preview.totalVariants,
          validRows: preview.validRows,
          invalidRows: preview.invalidRows,
          duplicateRows: preview.duplicateRows,
          validImages: 0,
          failedImages: preview.failedImages,
          payloadJson: preview.validNormalizedRows as unknown as object,
          columnMapJson: columnMap,
          categoryMapJson: categoryMap,
          sizeMapJson: sizeMap,
          errors: {
            create: preview.errors.slice(0, 1000).map((err) => ({
              rowNumber: err.rowNumber,
              parentSku: err.parentSku || null,
              variantSku: err.variantSku || null,
              field: err.field,
              message: err.message,
              rawRowJson: err.rawRow,
            })),
          },
        },
      });

      await recordAuditLog({
        userId: staffCtx.userId,
        action: 'BULK_IMPORT_PREVIEW_CREATED',
        entityType: 'ImportJob',
        entityId: job.id,
        metadata: {
          fileName,
          totalRows: preview.totalRows,
          validRows: preview.validRows,
          invalidRows: preview.invalidRows,
        },
      });

      return NextResponse.json({
        success: true,
        data: {
          jobId: job.id,
          headers: parsed.headers,
          detectedColumnMap,
          columnMap,
          preview: {
            totalRows: preview.totalRows,
            uniqueProducts: preview.uniqueProducts,
            totalVariants: preview.totalVariants,
            validRows: preview.validRows,
            invalidRows: preview.invalidRows,
            duplicateRows: preview.duplicateRows,
            validImages: preview.validImages,
            failedImages: preview.failedImages,
            newProducts: preview.newProducts,
            productsToUpdate: preview.productsToUpdate,
            unmappedCategories: preview.unmappedCategories,
            unmappedSizes: preview.unmappedSizes,
            errors: preview.errors.slice(0, 100),
          },
        },
      });
    }

    if (action === 'process-batch') {
      const jobId = z.string().cuid().parse(body.jobId);
      const updatedJob = await processImportJobBatch(jobId, staffCtx.userId);
      return NextResponse.json({ success: true, data: updatedJob });
    }

    if (action === 'retry-failed') {
      const jobId = z.string().cuid().parse(body.jobId);
      const job = await prisma.importJob.findUnique({
        where: { id: jobId },
        include: { errors: { where: { resolved: false } } },
      });
      if (!job) throw new NotFoundError('Import job not found');

      const failedRawRows = job.errors
        .filter((e) => e.rawRowJson)
        .map((e) => ({
          rowNumber: e.rowNumber,
          raw: e.rawRowJson as Record<string, string>,
        }));

      if (failedRawRows.length === 0) {
        throw new AppError('No failed rows available to retry.', 400, 'NO_FAILED_ROWS');
      }

      const columnMap = (body.columnMap || job.columnMapJson || {}) as Record<string, never>;
      const categoryMap = (body.categoryMap || job.categoryMapJson || {}) as Record<string, string>;
      const sizeMap = (body.sizeMap || job.sizeMapJson || {}) as Record<string, string>;

      const retryPreview = await validateAndPreviewImport({
        rows: failedRawRows,
        columnMap,
        categoryMap,
        sizeMap,
        mode: job.mode,
      });

      const retryJob = await prisma.importJob.create({
        data: {
          userId: staffCtx.userId,
          fileName: `retry-${job.fileName}`,
          mode: job.mode,
          status: 'READY',
          batchSize: job.batchSize,
          clearEmptyCells: job.clearEmptyCells,
          totalRows: retryPreview.totalRows,
          uniqueProducts: retryPreview.uniqueProducts,
          totalVariants: retryPreview.totalVariants,
          validRows: retryPreview.validRows,
          invalidRows: retryPreview.invalidRows,
          duplicateRows: retryPreview.duplicateRows,
          payloadJson: retryPreview.validNormalizedRows as unknown as object,
          columnMapJson: columnMap,
          categoryMapJson: categoryMap,
          sizeMapJson: sizeMap,
          errors: {
            create: retryPreview.errors.map((err) => ({
              rowNumber: err.rowNumber,
              parentSku: err.parentSku || null,
              variantSku: err.variantSku || null,
              field: err.field,
              message: err.message,
              rawRowJson: err.rawRow,
            })),
          },
        },
      });

      await prisma.importError.updateMany({
        where: { jobId },
        data: { retried: true },
      });

      return NextResponse.json({
        success: true,
        data: { retryJobId: retryJob.id, preview: retryPreview },
      });
    }

    throw new AppError('Unsupported import action', 400, 'INVALID_ACTION');
  } catch (error) {
    return handleApiError(error, 'AdminImportJobsPost');
  }
}
