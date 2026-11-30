import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedContext } from '@/lib/auth';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { generateBarcodeSvg, generateQrCodeSvg } from '@/lib/erp/barcode';
import { escapeHtml } from '@/lib/sanitize';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await getAuthenticatedContext(req);
    const { searchParams } = new URL(req.url);
    const emailParam = searchParams.get('email')?.trim().toLowerCase();

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: params.id }, { orderNumber: params.id }], deletedAt: null },
      include: { items: true, payments: true, shippingMethod: true },
    });

    if (!order) throw new NotFoundError('Order not found');

    const authorized =
      (ctx && (ctx.userType === 'STAFF' || order.userId === ctx.userId)) ||
      (emailParam && order.customerEmail.toLowerCase() === emailParam);

    if (!authorized) {
      throw new NotFoundError('Order not found');
    }

    const addr = order.shippingAddressJson as Record<string, string>;
    const rowsHtml = order.items
      .map(
        (item) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee;">${escapeHtml(item.productTitle)} (${escapeHtml(item.size)})<br/><small style="color:#666;">SKU: ${escapeHtml(item.sku)}</small></td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">$${Number(item.unitPriceUSD).toFixed(2)}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">$${Number(item.totalPriceUSD).toFixed(2)}</td>
      </tr>`
      )
      .join('');

    const barcodeSvg = generateBarcodeSvg(order.orderNumber, 210, 46);
    const qrSvg = generateQrCodeSvg(`${order.orderNumber}|${Number(order.totalUSD).toFixed(2)}`, 78);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>Invoice ${order.orderNumber} - Sanaulla Store</title>
  <style>
    @page { size: A4; margin: 16mm; }
    @media print { .no-print { display: none !important; } body { margin: 0; } }
  </style>
</head>
<body style="font-family:Arial,sans-serif;max-width:794px;margin:28px auto;color:#222;padding:0 16px;">
  <div class="no-print" style="margin-bottom:16px;text-align:right;">
    <button onclick="window.print()" style="background:#e00078;color:#fff;border:none;padding:8px 16px;border-radius:4px;font-weight:bold;cursor:pointer;">Print / Save as A4 PDF</button>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #e00078;padding-bottom:16px;">
    <div>
      <h1 style="margin:0;color:#e00078;font-style:italic;font-size:28px;">SANAULLA</h1>
      <p style="margin:2px 0 0;font-size:12px;color:#555;">The Big Store — Zaibunnisa Street, Saddar, Karachi</p>
      <p style="margin:2px 0 0;font-size:11px;color:#777;">care@sanaullastore.com | +92 (21) 111-SANAULLA</p>
    </div>
    <div style="text-align:right;font-size:12px;">
      <strong style="font-size:14px;">OFFICIAL A4 INVOICE</strong><br/>
      <strong>Invoice #:</strong> ${order.orderNumber}<br/>
      <strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}<br/>
      <strong>Order Status:</strong> ${order.status} | <strong>Payment:</strong> ${order.paymentStatus}
    </div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin:20px 0;font-size:13px;">
    <div>
      <strong>Billed &amp; Shipped To:</strong><br/>
      ${escapeHtml(order.customerName)} (${escapeHtml(order.customerEmail)} | ${escapeHtml(order.customerPhone)})<br/>
      ${escapeHtml(addr.line1)}, ${escapeHtml(addr.city)}, ${escapeHtml(addr.postalCode)}, ${escapeHtml(addr.country)}
    </div>
    <div style="display:flex;gap:12px;align-items:center;">
      ${barcodeSvg}
      ${qrSvg}
    </div>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    <thead>
      <tr style="background:#f9f9f9;">
        <th style="padding:8px;text-align:left;">Item</th>
        <th style="padding:8px;text-align:center;">Qty</th>
        <th style="padding:8px;text-align:right;">Unit Price</th>
        <th style="padding:8px;text-align:right;">Total</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div style="margin-top:20px;text-align:right;font-size:13px;line-height:1.8;">
    Subtotal: $${Number(order.subtotalUSD).toFixed(2)}<br/>
    Discount: -$${Number(order.discountUSD).toFixed(2)}<br/>
    Shipping: $${Number(order.shippingUSD).toFixed(2)}<br/>
    <strong style="font-size:16px;color:#e00078;">Grand Total: $${Number(order.totalUSD).toFixed(2)}</strong>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename="invoice-${order.orderNumber}.html"`,
      },
    });
  } catch (error) {
    return handleApiError(error, 'OrderInvoice');
  }
}
