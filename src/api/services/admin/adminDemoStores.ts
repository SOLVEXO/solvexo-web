import client from '../../client';

// ── Demo stores (Super Admin) ────────────────────────────────────────────────
// Ready-made example stores an admin builds in one click to show Solvexo to an
// industry (the first: a skin & aesthetic clinic). Must match
// solvexo-api/src/demo-stores/.

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export interface DemoStoreKind { key: string; name: string; description: string; storeName: string }
export interface DemoStoreRow { id: string; name: string; slug: string; kind: string; storefrontUrl: string; sellerEmail: string | null; createdAt: string }
export interface DemoStoresList { kinds: DemoStoreKind[]; assetsBaseUrl: string; stores: DemoStoreRow[] }
export interface DemoStoreCreated {
  id: string; name: string; slug: string; storefrontUrl: string; sellerEmail: string; sellerCreated: boolean;
  counts: { pages: number; posts: number; services: number; packages: number; providers: number; reviews: number; products: number; plans: number };
}

const BASE = '/api/admin/demo-stores';

export function apiListDemoStores() {
  return client.get<never, DemoStoresList>(BASE);
}

/** Builds the demo store of `kind`, owned by the seller account with `sellerEmail` (created when it does not exist). */
export function apiCreateDemoStore(kind: string, sellerEmail: string) {
  return client.post<never, DemoStoreCreated>(BASE, { kind, sellerEmail });
}

export type { ApiResponse as DemoStoresApiResponse };
