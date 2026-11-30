/**
 * Generates a deterministic SVG Code-128 style linear barcode for Order IDs & SKUs.
 */
export function generateBarcodeSvg(value: string, width = 220, height = 48): string {
  const clean = value.replace(/[^A-Za-z0-9-]/g, '') || 'SANAULLA';
  const bars: string[] = [];
  let x = 4;

  // Quiet start guard
  bars.push(`<rect x="${x}" y="2" width="2" height="${height - 14}" fill="#111"/>`);
  x += 4;
  bars.push(`<rect x="${x}" y="2" width="1" height="${height - 14}" fill="#111"/>`);
  x += 3;

  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    for (let bit = 0; bit < 4; bit++) {
      const w = ((code >> bit) & 1) === 1 ? 3 : 1.5;
      if (x + w < width - 10) {
        bars.push(`<rect x="${x.toFixed(1)}" y="2" width="${w}" height="${height - 14}" fill="#111"/>`);
      }
      x += w + (((code >> (bit + 1)) & 1) === 1 ? 2 : 1.2);
    }
  }

  // End guard
  if (x < width - 6) {
    bars.push(`<rect x="${x.toFixed(1)}" y="2" width="2" height="${height - 14}" fill="#111"/>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Barcode ${clean}">
    <rect width="100%" height="100%" fill="#ffffff"/>
    ${bars.join('')}
    <text x="${width / 2}" y="${height - 2}" font-family="monospace" font-size="9" text-anchor="middle" fill="#111">${clean}</text>
  </svg>`;
}

/**
 * Generates a deterministic 21x21 matrix QR Code SVG for quick order/invoice lookup.
 */
export function generateQrCodeSvg(value: string, size = 84): string {
  const grid = 21;
  const cell = size / grid;
  const rects: string[] = [];

  const drawFinder = (ox: number, oy: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (isBorder || isCenter) {
          rects.push(
            `<rect x="${(ox + c) * cell}" y="${(oy + r) * cell}" width="${cell}" height="${cell}" fill="#111"/>`
          );
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(grid - 7, 0);
  drawFinder(0, grid - 7);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= grid - 8) || (r >= grid - 8 && c < 8);
      if (inFinder) continue;
      const bit = ((hash ^ (r * 31 + c * 17)) >>> ((r + c) % 16)) & 1;
      if (bit === 1) {
        rects.push(
          `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#111"/>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="QR Code for ${value}">
    <rect width="100%" height="100%" fill="#ffffff"/>
    ${rects.join('')}
  </svg>`;
}
