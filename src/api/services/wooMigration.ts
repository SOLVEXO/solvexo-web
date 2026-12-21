import client from '../client';
import type { InvitePreview, MoveHealthFields, MoveInvites, MoveListCommon, MoveProblem, MoveStartedBy, MoveStatus, MoveStep } from './storeMove';

/** Move from WordPress (WooCommerce): seller Settings → Move from WordPress; Super Admin acts for a store with sales.manage. */
export type WooStepId = 'products' | 'collections' | 'customers' | 'orders' | 'pages' | 'blogs' | 'redirects' | 'discounts' | 'shipping';
/** In the order the server runs them. */
export const WOO_MOVE_STEPS: { id: WooStepId; label: string }[] = [
  { id: 'products', label: 'Products' }, { id: 'collections', label: 'Categories' }, { id: 'customers', label: 'Customers' },
  { id: 'orders', label: 'Order history' }, { id: 'pages', label: 'Pages' }, { id: 'blogs', label: 'Blog posts' },
  { id: 'redirects', label: 'Old links' }, { id: 'discounts', label: 'Coupons' }, { id: 'shipping', label: 'Shipping zones' },
];

export type WooUploadKind = 'products_csv' | 'wordpress_xml';
/** The server refuses bigger files; checked here too so nobody waits for a long upload to be turned down. */
export const WOO_UPLOAD_MAX_BYTES = 100 * 1024 * 1024;

export interface WooSite {
  name?: string | null; currency?: string | null; wcVersion?: string | null; wpVersion?: string | null;
  weightUnit?: string; dimensionUnit?: string;
  counts?: Partial<Record<'products' | 'customers' | 'orders' | 'coupons' | 'pages' | 'posts', number | null>>;
}
export interface WooUpload {
  fileName: string; uploadedAt: string;
  counts: Record<string, number>;
  warnings: string[];
  units?: { weight: string; dimension: string } | null;
}
export interface WooMove extends MoveHealthFields {
  connected: boolean;
  siteUrl?: string | null;
  /** Null when only export files were uploaded. Keys never come back: the consumer key only as ck_…last4. */
  api: {
    siteUrl: string; keyHint: string | null; authMode: 'header' | 'query' | null; routeMode: 'pretty' | 'plain' | null;
    site: WooSite | null; connectedAt: string | null;
  } | null;
  uploads: { productsCsv: WooUpload | null; wordpressXml: WooUpload | null };
  /** Where each step reads from: the API, an uploaded file, or nothing yet. */
  sources: Partial<Record<WooStepId, 'api' | 'upload' | 'links' | null>>;
  /** What export files cannot bring (WooCommerce has no export for them). */
  uploadCannotBring: { step: WooStepId; message: string }[];
  status?: MoveStatus;
  /** Queued and never taken, or running with no progress for a while: it can be started again. */
  stuck?: boolean;
  steps?: Partial<Record<WooStepId, MoveStep>>;
  problems?: MoveProblem[];
  startedAt?: string | null; finishedAt?: string | null; syncedFrom?: string | null; error?: string | null;
  startedBy?: MoveStartedBy | null;
  wooTotals?: { orders: number; sales: Record<string, number> } | null;
  invites?: MoveInvites | null;
  canCatchUp?: boolean;
  /** The old shop's server address, saved so the sync can still reach it after the domain moved here. */
  sourceAddress?: { saved: boolean; ips: string[]; from: 'dns' | 'manual' | null; at: string | null } | null;
  storeCurrency: string | null;
}
export interface WooMoveReport {
  rows: { id: string; label: string; woocommerce: number | null; solvexo: number }[];
  sales: { woocommerce: Record<string, number> | null; solvexo: Record<string, number> };
  problems: number;
  notAvailable: WooStepId[];
  uploadCannotBring: { step: WooStepId; message: string }[];
}
export interface ConnectWooBody { siteUrl: string; consumerKey: string; consumerSecret: string }

/** The same calls, for the seller's own store or (admin) for any store. */
export interface WooMoveApi {
  get(): Promise<WooMove>;
  connect(body: ConnectWooBody): Promise<WooMove>;
  upload(kind: WooUploadKind, file: File): Promise<WooMove>;
  start(catchUp: boolean): Promise<WooMove>;
  disconnect(): Promise<WooMove>;
  report(): Promise<WooMoveReport>;
  invitePreview(): Promise<InvitePreview>;
  sendInvites(): Promise<WooMove>;
  defaultZone(): Promise<WooMove>;
  sourceAddress(ip: string): Promise<WooMove>;
}

// The API returns the object itself (no { data } wrapper); the client unwraps the HTTP response.
const call = <T,>(p: Promise<unknown>) => p as Promise<T>;

const wooMoveApi = (base: string): WooMoveApi => ({
  get: () => call(client.get(base)),
  connect: body => call(client.post(`${base}/connect`, body, { toast: false })),
  upload: (kind, file) => {
    const form = new FormData();
    form.append('kind', kind);
    form.append('file', file);
    // The file is read on the server before it answers, so allow longer than the default timeout.
    return call(client.post(`${base}/upload`, form, { toast: false, headers: { 'Content-Type': 'multipart/form-data' }, timeout: 300_000 }));
  },
  start: catchUp => call(client.post(`${base}/start`, { catchUp }, { toast: false })),
  disconnect: () => call(client.delete(base, { toast: false })),
  report: () => call(client.get(`${base}/report`)),
  invitePreview: () => call(client.get(`${base}/invites/preview`)),
  sendInvites: () => call(client.post(`${base}/invites`, {}, { toast: false })),
  defaultZone: () => call(client.post(`${base}/default-zone`, {}, { toast: false })),
  sourceAddress: ip => call(client.post(`${base}/source-address`, { ip }, { toast: false })),
});

export const sellerWooMoveApi = (storeId: string) => wooMoveApi(`/api/stores/${storeId}/woo-migration`);
export const adminWooMoveApi = (storeId: string) => wooMoveApi(`/api/admin/woo-migrations/${storeId}`);

/** Super Admin → Sales Ops → Store moves: every store's move from WordPress. */
export interface WooMoveRow extends MoveListCommon {
  storeId: string; storeName: string | null;
  siteUrl: string | null; siteName: string | null;
  /** How it is connected: API keys and/or which export files (products_csv, wordpress_xml). */
  via: { api: boolean; uploads: string[] };
}
export const apiWooMoves = () => client.get('/api/admin/woo-migrations') as unknown as Promise<WooMoveRow[]>;
