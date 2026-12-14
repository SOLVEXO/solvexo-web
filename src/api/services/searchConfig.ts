import client from '@/api/client';

export type BrowseFilterKey = 'availability' | 'price' | 'categories' | 'vendor' | 'tags' | 'options';
export interface BrowseConfig {
  /** `label` = the seller's own name for the filter (empty/missing = the theme's default). */
  filters: { key: string; enabled: boolean; label?: string }[];
  sorts: { key: string; enabled: boolean }[];
  showCounts: boolean;
}

/** Storefront (no login): which filters and sort choices the seller wants on product lists. The server answers with the settings themselves (no `data` wrapper). */
export function apiGetPublicSearchConfig(storeId: string) {
  return client.get<never, BrowseConfig>(`/api/public/search-config/${encodeURIComponent(storeId)}`);
}
