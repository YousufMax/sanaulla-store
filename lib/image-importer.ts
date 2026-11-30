import { mkdir, writeFile, access } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const DOWNLOAD_TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 3;

export interface ImageImportResult {
  ok: boolean;
  sourceUrl: string;
  storedUrl?: string;
  error?: string;
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80:')
    );
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are permitted');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Local or internal hostnames are blocked');
  }
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error('Private IP addresses are blocked');
    return parsed;
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) throw new Error('Host could not be resolved');
    for (const r of records) {
      if (isPrivateIp(r.address)) {
        throw new Error('Host resolves to a restricted private IP address');
      }
    }
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : 'DNS resolution failed');
  }
  return parsed;
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const fileD = rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileD?.[1]) return fileD[1];
  const idParam = rawUrl.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (idParam?.[1]) return idParam[1];
  return null;
}

function detectImageExtensionByMagicBytes(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function fetchWithValidatedRedirects(startUrl: string): Promise<Response> {
  let currentUrl = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafePublicUrl(currentUrl);
    const res = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      headers: {
        'User-Agent': 'SanaullaCatalogImporter/1.0',
        Accept: 'image/webp,image/png,image/jpeg,*/*;q=0.8',
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) throw new Error(`Redirect (${res.status}) missing Location header`);
      currentUrl = new URL(loc, currentUrl).toString();
      continue;
    }
    return res;
  }
  throw new Error('Too many redirects while downloading image');
}

/**
 * Validates, downloads, checks magic bytes (JPEG/PNG/WebP), deduplicates by SHA-256,
 * and persists an external or Google Drive image into public/uploads/products/.
 * Never stores broken URLs or HTML error pages.
 */
export async function importAndStoreImage(rawUrl: string): Promise<ImageImportResult> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, sourceUrl: rawUrl, error: 'Empty image URL' };
  }

  // Already stored locally in /uploads/products/
  if (trimmed.startsWith('/uploads/products/')) {
    const safeRel = path.basename(trimmed);
    const localPath = path.join(process.cwd(), 'public', 'uploads', 'products', safeRel);
    try {
      await access(localPath);
      return { ok: true, sourceUrl: trimmed, storedUrl: `/uploads/products/${safeRel}` };
    } catch {
      return { ok: false, sourceUrl: trimmed, error: `Local file not found: ${trimmed}` };
    }
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  const downloadUrl = driveId
    ? `https://drive.google.com/uc?export=download&id=${driveId}`
    : trimmed;

  try {
    const res = await fetchWithValidatedRedirects(downloadUrl);
    if (!res.ok) {
      return {
        ok: false,
        sourceUrl: trimmed,
        error: driveId
          ? `Google Drive file inaccessible (HTTP ${res.status}). Ensure sharing is set to "Anyone with the link".`
          : `Image URL returned HTTP ${res.status}`,
      };
    }

    const contentLengthHeader = res.headers.get('content-length');
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        sourceUrl: trimmed,
        error: `Image exceeds 5 MB limit (${Math.round(Number(contentLengthHeader) / 1024)} KB)`,
      };
    }

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > MAX_IMAGE_BYTES) {
      return { ok: false, sourceUrl: trimmed, error: 'Downloaded image exceeds 5 MB limit' };
    }

    const buffer = Buffer.from(arrayBuf);
    const ext = detectImageExtensionByMagicBytes(buffer);
    if (!ext) {
      const contentType = res.headers.get('content-type') || 'unknown';
      return {
        ok: false,
        sourceUrl: trimmed,
        error: driveId
          ? `Google Drive link did not return a valid JPEG/PNG/WebP image (received ${contentType}). Check public permissions.`
          : `File content is not a valid JPEG, PNG, or WebP image (Content-Type: ${contentType})`,
      };
    }

    const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);
    const filename = `imp-${hash}.${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
    await mkdir(uploadDir, { recursive: true });
    const targetPath = path.join(uploadDir, filename);

    try {
      await access(targetPath);
    } catch {
      await writeFile(targetPath, buffer);
    }

    return {
      ok: true,
      sourceUrl: trimmed,
      storedUrl: `/uploads/products/${filename}`,
    };
  } catch (err) {
    return {
      ok: false,
      sourceUrl: trimmed,
      error: err instanceof Error ? err.message : 'Failed to download image',
    };
  }
}
