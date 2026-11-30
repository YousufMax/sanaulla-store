import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || 'cancel';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const formData = await req.formData().catch(() => null);
  const tranId = formData?.get('tran_id') ? String(formData.get('tran_id')) : '';

  if (status === 'success' && tranId) {
    return NextResponse.redirect(`${appUrl}/orders/${tranId}?payment=pending_verification`);
  }
  return NextResponse.redirect(`${appUrl}/checkout?payment=${status}`);
}
