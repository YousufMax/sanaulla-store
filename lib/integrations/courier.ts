export interface CourierConsignmentRequest {
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  city: string;
  codAmount: number;
}

export interface CourierConsignmentResponse {
  accepted: boolean;
  carrier: string;
  trackingNumber?: string;
  error?: string;
}

export interface CourierPartnerClient {
  carrierName: string;
  isConfigured(): boolean;
  createConsignment(req: CourierConsignmentRequest): Promise<CourierConsignmentResponse>;
}

export function getCourierIntegrationsStatus() {
  const steadfastOk = Boolean(process.env.STEADFAST_API_KEY && process.env.STEADFAST_SECRET_KEY);
  const pathaoOk = Boolean(process.env.PATHAO_CLIENT_ID);
  const dhlOk = Boolean(process.env.DHL_API_KEY);

  return [
    {
      id: 'courier-steadfast',
      name: 'Steadfast Courier API',
      status: steadfastOk ? ('CONFIGURATION_REQUIRED' as const) : ('NOT_CONNECTED' as const),
      details: steadfastOk
        ? 'API keys present; live handshake verification pending.'
        : 'Missing STEADFAST_API_KEY / STEADFAST_SECRET_KEY.',
    },
    {
      id: 'courier-pathao',
      name: 'Pathao Courier API',
      status: pathaoOk ? ('CONFIGURATION_REQUIRED' as const) : ('NOT_CONNECTED' as const),
      details: pathaoOk ? 'Client ID present; token test pending.' : 'Missing PATHAO_CLIENT_ID.',
    },
    {
      id: 'courier-dhl',
      name: 'DHL Express International API',
      status: dhlOk ? ('CONFIGURATION_REQUIRED' as const) : ('NOT_CONNECTED' as const),
      details: dhlOk ? 'API key present; sandbox test pending.' : 'Missing DHL_API_KEY.',
    },
  ];
}
