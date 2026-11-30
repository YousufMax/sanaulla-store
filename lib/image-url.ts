/**
 * Normalizes product image URLs:
 * - Preserves local uploaded paths (/uploads/...)
 * - Converts Google Drive share links (file/d/ID, open?id=ID, uc?id=ID) into direct embeddable Drive image URLs
 * - Preserves standard http(s) internet image URLs
 */
export function normalizeProductImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) return trimmed;

  // Google Drive formats:
  // 1) https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  // 2) https://drive.google.com/open?id=FILE_ID
  // 3) https://drive.google.com/uc?id=FILE_ID&export=download
  const fileDMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileDMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileDMatch[1]}&sz=w1600`;
  }

  const idParamMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (idParamMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${idParamMatch[1]}&sz=w1600`;
  }

  return trimmed;
}

export function isValidProductImageUrl(url: string): boolean {
  const normalized = normalizeProductImageUrl(url);
  return normalized.startsWith('/uploads/') || /^https?:\/\/.+/i.test(normalized);
}
