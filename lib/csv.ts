export const CANONICAL_PRODUCT_CSV_HEADERS = [
  'Product Name',
  'Product Slug',
  'Description',
  'Category',
  'Subcategory',
  'Brand',
  'Regular Price',
  'Sale Price',
  'Parent SKU',
  'Color',
  'Size',
  'Variant SKU',
  'Stock Quantity',
  'Image 1',
  'Image 2',
  'Image 3',
  'Image 4',
  'Image 5',
  'Product Status',
  'Fabric',
  'Gender',
  'Product Type',
  'Barcode',
  'Weight (g)',
  'Tags',
  'SEO Title',
  'SEO Description',
  'Stitching Type',
  'Track Inventory',
] as const;

export type CanonicalCsvField = (typeof CANONICAL_PRODUCT_CSV_HEADERS)[number];

const HEADER_ALIASES: Record<string, CanonicalCsvField> = {
  'product name': 'Product Name',
  title: 'Product Name',
  name: 'Product Name',
  'product slug': 'Product Slug',
  slug: 'Product Slug',
  description: 'Description',
  category: 'Category',
  subcategory: 'Subcategory',
  brand: 'Brand',
  'regular price': 'Regular Price',
  'compare at price': 'Regular Price',
  'original price': 'Regular Price',
  'sale price': 'Sale Price',
  price: 'Sale Price',
  'price usd': 'Sale Price',
  'parent sku': 'Parent SKU',
  'sku prefix': 'Parent SKU',
  color: 'Color',
  size: 'Size',
  'variant sku': 'Variant SKU',
  sku: 'Variant SKU',
  'stock quantity': 'Stock Quantity',
  stock: 'Stock Quantity',
  qty: 'Stock Quantity',
  quantity: 'Stock Quantity',
  'image 1': 'Image 1',
  image1: 'Image 1',
  'image 2': 'Image 2',
  image2: 'Image 2',
  'image 3': 'Image 3',
  image3: 'Image 3',
  'image 4': 'Image 4',
  image4: 'Image 4',
  'image 5': 'Image 5',
  image5: 'Image 5',
  'product status': 'Product Status',
  status: 'Product Status',
  fabric: 'Fabric',
  material: 'Fabric',
  gender: 'Gender',
  'product type': 'Product Type',
  type: 'Product Type',
  barcode: 'Barcode',
  'weight (g)': 'Weight (g)',
  weight: 'Weight (g)',
  tags: 'Tags',
  'seo title': 'SEO Title',
  'seo description': 'SEO Description',
  'stitching type': 'Stitching Type',
  'track inventory': 'Track Inventory',
};

/**
 * Parses UTF-8 CSV text per RFC-4180 (handles BOM, quoted commas, escaped "", and newlines inside quotes).
 */
export function parseCsv(rawText: string): { headers: string[]; rows: Array<{ rowNumber: number; raw: Record<string, string> }> } {
  const text = rawText.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    matrix.push(row);
  }

  const nonEmptyMatrix = matrix.filter((r) => r.some((c) => c.trim() !== ''));
  if (nonEmptyMatrix.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = nonEmptyMatrix[0].map((h) => h.trim());
  const rows: Array<{ rowNumber: number; raw: Record<string, string> }> = [];

  for (let rIdx = 1; rIdx < nonEmptyMatrix.length; rIdx++) {
    const values = nonEmptyMatrix[rIdx];
    const record: Record<string, string> = {};
    for (let cIdx = 0; cIdx < headers.length; cIdx++) {
      const key = headers[cIdx];
      if (!key) continue;
      record[key] = (values[cIdx] ?? '').trim();
    }
    rows.push({ rowNumber: rIdx + 1, raw: record });
  }

  return { headers, rows };
}

export function autoDetectColumnMap(csvHeaders: string[]): Record<string, CanonicalCsvField | ''> {
  const map: Record<string, CanonicalCsvField | ''> = {};
  for (const h of csvHeaders) {
    const normalized = h.trim().toLowerCase().replace(/[_-]+/g, ' ');
    map[h] = HEADER_ALIASES[normalized] || '';
  }
  return map;
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function stringifyCsv(
  headers: readonly string[],
  rows: Array<Record<string, string | number | boolean | null | undefined>>
): string {
  const lines = [headers.map((h) => escapeCsvCell(h)).join(',')];
  for (const r of rows) {
    lines.push(headers.map((h) => escapeCsvCell(r[h])).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function generateProductCsvTemplate(): string {
  const sampleRows = [
    {
      'Product Name': 'Zari Embroidered Lawn 3-Piece Suit',
      'Product Slug': 'zari-embroidered-lawn-3pc-suit',
      Description: 'Three-piece embroidered lawn shirt, dyed trousers, and chiffon dupatta.',
      Category: "Women's Clothing",
      Subcategory: 'Luxury Formals',
      Brand: 'Maria.B',
      'Regular Price': '110.00',
      'Sale Price': '85.00',
      'Parent SKU': 'MB-ZARI-2026',
      Color: 'Ivory',
      Size: 'S',
      'Variant SKU': 'MB-ZARI-2026-IVR-S',
      'Stock Quantity': '15',
      'Image 1': 'https://example.com/images/zari-front.jpg',
      'Image 2': 'https://example.com/images/zari-back.jpg',
      'Image 3': '',
      'Image 4': '',
      'Image 5': '',
      'Product Status': 'ACTIVE',
      Fabric: 'Lawn & Chiffon',
      Gender: 'Women',
      'Product Type': '3-Piece Suit',
      Barcode: '890123456001',
      'Weight (g)': '750',
      Tags: 'eid,lawn,embroidered',
      'SEO Title': 'Zari Embroidered Lawn 3-Piece Suit | Maria.B',
      'SEO Description': 'Shop authentic Maria.B embroidered lawn 3-piece suit.',
      'Stitching Type': 'STITCHED',
      'Track Inventory': 'true',
    },
    {
      'Product Name': 'Zari Embroidered Lawn 3-Piece Suit',
      'Product Slug': 'zari-embroidered-lawn-3pc-suit',
      Description: 'Three-piece embroidered lawn shirt, dyed trousers, and chiffon dupatta.',
      Category: "Women's Clothing",
      Subcategory: 'Luxury Formals',
      Brand: 'Maria.B',
      'Regular Price': '110.00',
      'Sale Price': '85.00',
      'Parent SKU': 'MB-ZARI-2026',
      Color: 'Ivory',
      Size: 'M',
      'Variant SKU': 'MB-ZARI-2026-IVR-M',
      'Stock Quantity': '20',
      'Image 1': 'https://example.com/images/zari-front.jpg',
      'Image 2': 'https://example.com/images/zari-back.jpg',
      'Image 3': '',
      'Image 4': '',
      'Image 5': '',
      'Product Status': 'ACTIVE',
      Fabric: 'Lawn & Chiffon',
      Gender: 'Women',
      'Product Type': '3-Piece Suit',
      Barcode: '890123456002',
      'Weight (g)': '750',
      Tags: 'eid,lawn,embroidered',
      'SEO Title': 'Zari Embroidered Lawn 3-Piece Suit | Maria.B',
      'SEO Description': 'Shop authentic Maria.B embroidered lawn 3-piece suit.',
      'Stitching Type': 'STITCHED',
      'Track Inventory': 'true',
    },
  ];
  return stringifyCsv(CANONICAL_PRODUCT_CSV_HEADERS, sampleRows);
}
