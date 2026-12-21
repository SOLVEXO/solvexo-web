import client from '../client';
import type { InvitePreview, MoveHealthFields, MoveStep } from './storeMove';

export type { InvitePreview, MoveStep } from './storeMove';

/** Move from Shopify (seller Settings → Move from Shopify; Super Admin acts for a store with sales.manage). */
export type MoveStepId = 'products' | 'collections' | 'customers' | 'orders' | 'pages' | 'blogs' | 'redirects' | 'discounts' | 'giftCards' | 'shipping';
export const MOVE_STEPS: { id: MoveStepId; label: string }[] = [
  { id: 'products', label: 'Products' }, { id: 'collections', label: 'Collections' }, { id: 'customers', label: 'Customers' },
  { id: 'orders', label: 'Order history' }, { id: 'pages', label: 'Pages' }, { id: 'blogs', label: 'Blog posts' }, { id: 'redirects', label: 'Old links' },
  { id: 'discounts', label: 'Discount codes' }, { id: 'giftCards', label: 'Gift cards' }, { id: 'shipping', label: 'Shipping zones' },
];
export interface ShopifyMove extends MoveHealthFields {
  connected: boolean;
  shopDomain?: string;
  authKind?: 'client' | 'token';
  shop?: { name?: string; currencyCode?: string; primaryDomain?: string; plan?: string; counts?: { products: number | null; customers: number | null; orders: number | null } } | null;
  status?: 'connected' | 'queued' | 'running' | 'done' | 'failed';
  /** Queued and never taken, or running with no progress for a while: it can be started again. */
  stuck?: boolean;
  steps?: Partial<Record<MoveStepId, MoveStep>>;
  problems?: { step: MoveStepId; ref: string; message: string }[];
  giftCardsToReissue?: { lastCharacters: string; balance: number; currency: string; customerEmail: string | null; expiresOn: string | null }[];
  missingRequired?: string[];
  missingOptional?: { scope: string; what: string }[];
  startedAt?: string | null; finishedAt?: string | null; syncedFrom?: string | null; error?: string | null;
  startedBy?: { kind: 'seller' | 'admin'; name: string | null } | null;
  storeCurrency?: string | null;
  shopifyTotals?: { orders: number; sales: Record<string, number> } | null;
  invites?: { status: 'queued' | 'sending' | 'done' | 'failed'; total: number; sent: number; failed: number; startedAt: string | null; finishedAt: string | null; error?: string | null } | null;
}
export interface MoveReport {
  rows: { id: string; label: string; shopify: number | null; solvexo: number }[];
  sales: { shopify: Record<string, number> | null; solvexo: Record<string, number> };
  problems: number;
  giftCardsToReissue: number;
}
export interface ConnectShopifyBody { shopDomain: string; clientId?: string; secret: string }

/** The same four calls, for the seller's own store or (admin) for any store. */
export interface ShopifyMoveApi {
  get(): Promise<ShopifyMove>;
  connect(body: ConnectShopifyBody): Promise<ShopifyMove>;
  start(catchUp: boolean): Promise<ShopifyMove>;
  disconnect(): Promise<ShopifyMove>;
  report(): Promise<MoveReport>;
  invitePreview(): Promise<InvitePreview>;
  sendInvites(): Promise<ShopifyMove>;
  defaultZone(): Promise<ShopifyMove>;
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
    report: () => call(client.get(`${base}/report`)),
    invitePreview: () => call(client.get(`${base}/invites/preview`)),
    sendInvites: () => call(client.post(`${base}/invites`, {}, { toast: false })),
    defaultZone: () => call(client.post(`${base}/default-zone`, {}, { toast: false })),
  };
};

export const adminShopifyMoveApi = (storeId: string): ShopifyMoveApi => {
  const base = `/api/admin/shopify-migrations/${storeId}`;
  return {
    get: () => call(client.get(base)),
    connect: body => call(client.post(`${base}/connect`, body, { toast: false })),
    start: catchUp => call(client.post(`${base}/start`, { catchUp }, { toast: false })),
    disconnect: () => call(client.delete(base, { toast: false })),
    report: () => call(client.get(`${base}/report`)),
    invitePreview: () => call(client.get(`${base}/invites/preview`)),
    sendInvites: () => call(client.post(`${base}/invites`, {}, { toast: false })),
    defaultZone: () => call(client.post(`${base}/default-zone`, {}, { toast: false })),
  };
};

/** Super Admin → Sales Ops → Store moves: every store's move. */
export interface ShopifyMoveRow {
  storeId: string; storeName: string | null; shopDomain: string; shopName: string | null;
  status: 'connected' | 'queued' | 'running' | 'done' | 'failed'; stuck: boolean;
  startedAt: string | null; finishedAt: string | null; updatedAt: string | null;
  startedBy: { kind: 'seller' | 'admin'; name: string | null } | null;
  brought: number; notBrought: number; problems: number; giftCardsToReissue: number;
  invites: { status: string; sent: number; total: number } | null;
  caughtUpAt: string | null; error: string | null;
}
export const apiShopifyMoves = () => client.get('/api/admin/shopify-migrations') as unknown as Promise<ShopifyMoveRow[]>;
