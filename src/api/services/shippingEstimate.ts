import client from '../client';

export interface ShippingEstimate {
  /** The store's currency; prices below are in it. */
  currency: string;
  rates: { name: string; price: number }[];
}

export function apiEstimateShipping(body: { storeId: string; country: string; city?: string; zip?: string; lines: { variantId: string; quantity: number }[] }) {
  return client.post<never, { success: boolean; data: ShippingEstimate }>('/api/checkout/shipping-estimate', body);
}
