import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireStaffPermission } from '@/lib/auth';
import { PERMISSIONS } from '@/lib/rbac';
import { handleApiError, NotFoundError } from '@/lib/errors';
import { escapeHtml } from '@/lib/sanitize';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireStaffPermission(PERMISSIONS.ORDERS_READ, req);
    const order = await prisma.order.findFirst({
      where: { OR: [{ id: params.id }, { orderNumber: params.id }] },
      include: { items: true, shipments: true },
    });
    if (!order) throw new NotFoundError('Order not found');

    const addr = order.shippingAddressJson as Record<string, string>;
    const shipment = order.shipments[0];

    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><title>Courier Slip ${order.orderNumber}</title></head>
<body style="font-family:monospace;max-width:480px;margin:24px auto;border:2px dashed #111;padding:20px;">
  <h2 style="margin:0 0 8px;">SANAULLA DISPATCH SLIP</h2>
  <hr/>
  <p><strong>ORDER #:</strong> ${order.orderNumber}</p>
  <p><strong>CARRIER:</strong> ${shipment?.carrier || 'Standard Courier'}</p>
  <p><strong>TRACKING #:</strong> ${shipment?.trackingNumber || 'PENDING'}</p>
  <p><strong>PAYMENT:</strong> ${order.paymentStatus} ($${Number(order.totalUSD).toFixed(2)})</p>
  <hr/>
  <p><strong>DELIVER TO:</strong><br/>
  ${escapeHtml(order.customerName)}<br/>
  ${escapeHtml(order.customerPhone)}<br/>
  ${escapeHtml(addr.line1)}<br/>
  ${escapeHtml(addr.city)} ${escapeHtml(addr.postalCode)}, ${escapeHtml(addr.country)}</p>
  <hr/>
  <p><strong>ITEMS (${order.items.length}):</strong></p>
  <ul>
    ${order.items.map((i) => `<li>${escapeHtml(i.sku)} — ${escapeHtml(i.productTitle)} (${escapeHtml(i.size)}) x${i.quantity}</li>`).join('')}
  </ul>
  <script>window.print && window.print();</script>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (error) {
    return handleApiError(error, 'CourierSlip');
  }
}
