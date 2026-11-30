import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, AppError } from '@/lib/errors';

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB per image
const MAX_FILES = 10;

export async function POST(req: NextRequest) {
  try {
    await requireStaffPermission(PERMISSIONS.PRODUCTS_WRITE, req);
    const formData = await req.formData();
    const entries = formData.getAll('files');
    const files = entries.filter((f): f is File => f instanceof File && f.size > 0);

    if (files.length === 0) {
      throw new AppError('Please select at least one image file to upload', 400, 'VALIDATION_ERROR');
    }
    if (files.length > MAX_FILES) {
      throw new AppError(`Maximum ${MAX_FILES} images can be uploaded at once`, 400, 'VALIDATION_ERROR');
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
    await mkdir(uploadDir, { recursive: true });

    const urls: string[] = [];
    for (const file of files) {
      const ext = ALLOWED_MIME_EXT[file.type.toLowerCase()];
      if (!ext) {
        throw new AppError(
          `Unsupported file type (${file.type || file.name}). Allowed: JPG, PNG, WEBP, GIF, AVIF.`,
          400,
          'VALIDATION_ERROR'
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        throw new AppError(`File "${file.name}" exceeds the 5 MB limit.`, 400, 'VALIDATION_ERROR');
      }

      const safeBase = file.name
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .slice(0, 40) || 'product';
      const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, uniqueName), buffer);
      urls.push(`/uploads/products/${uniqueName}`);
    }

    return NextResponse.json({ success: true, data: { urls } }, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'AdminProductImageUpload');
  }
}
