import client from '../client';

/** Move from Shopify (seller Settings → Move from Shopify; Super Admin acts for a store with sales.manage). */
export type MoveStepId = 'products' | 'collections' | 'customers' | 'orders' | 'pages' | 'blogs' | 'discounts' | 'giftCards';
export const MOVE_STEPS: { id: MoveStepId; label: string }[] = [
  { id: 'products', label: 'Products' }, { id: 'collections', label: 'Collections' }, { id: 'customers', label: 'Customers' },
  { id: 'orders', label: 'Order history' }, { id: 'pages', label: 'Pages' }, { id: 'blogs', label: 'Blog posts' },
  { id: 'discounts', label: 'Discount codes' }, { id: 'giftCards', label: 'Gift cards' },
];
export interface MoveStep { status: 'pending' | 'running' | 'done' | 'skipped' | 'failed'; seen: number; created: number; updated: number; failed: number; note: string | null }
export interface ShopifyMove {
  connected: boolean;
  shopDomain?: string;
  authKind?: 'client' | 'token';
  shop?: { name?: string; currencyCode?: string; primaryDomain?: string; plan?: string; counts?: { products: number | null; customers: number | null; orders: number | null } } | null;
  status?: 'connected' | 'queued' | 'running' | 'done' | 'failed';
  steps?: Partial<Record<MoveStepId, MoveStep>>;
  problems?: { step: MoveStepId; ref: string; message: string }[];
  giftCardsToReissue?: { lastCharacters: string; balance: number; currency: string; customerEmail: string | null; expiresOn: string | null }[];
  missingRequired?: string[];
  missingOptional?: { scope: string; what: string }[];
  startedAt?: string | null; finishedAt?: string | null; syncedFrom?: string | null; error?: string | null;
  startedBy?: { kind: 'seller' | 'admin'; name: string | null } | null;
  storeCurrency?: string | null;
}
export interface ConnectShopifyBody { shopDomain: string; clientId?: string; secret: string }

/** The same four calls, for the seller's own store or (admin) for any store. */
export interface ShopifyMoveApi {
  get(): Promise<ShopifyMove>;
  connect(body: ConnectShopifyBody): Promise<ShopifyMove>;
  start(catchUp: boolean): Promise<ShopifyMove>;
  disconnect(): Promise<ShopifyMove>;
}

// The API returns the object itself (no { data } wrapper); the client unwraps the HTTP response.
const call = <T,>(p: Promise<unknown>) => p as Promise<T>;

export const sellerShopifyMoveApi = (storeId: string): ShopifyMoveApi => {
  const base = `/api/stores/${storeId}/shopify-migration`;
  return {
    get: () => call(client.get(base)),
    connect: body => call(client.post(`${base}/connect`, body, { toast: false })),
    start: catchUp => call(client.post(`${base}/start`, { catchUp }, { toast: false })),
    disconnect: () => call(client.delete(base, { toast: false })),
  };
};

export const adminShopifyMoveApi = (storeId: string): ShopifyMoveApi => {
  const base = `/api/admin/shopify-migrations/${storeId}`;
  return {
    get: () => call(client.get(base)),
    connect: body => call(client.post(`${base}/connect`, body, { toast: false })),
    start: catchUp => call(client.post(`${base}/start`, { catchUp }, { toast: false })),
    disconnect: () => call(client.delete(base, { toast: false })),
  };
};
