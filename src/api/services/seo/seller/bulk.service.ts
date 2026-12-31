import client from '../../../client';
import { ENDPOINTS } from '../../../endpoints';

export type BulkSeoType = 'product' | 'collection' | 'category' | 'page';

export interface BulkSeoRow {
  type: BulkSeoType;
  id: string;
  name: string;
  path: string;
  fallbackDescription: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  noindex: boolean;
}

export interface BulkSeoItem {
  type: BulkSeoType;
  id: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  noindex?: boolean;
}

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export function apiBulkSeoList(storeId: string, type: BulkSeoType) {
  return client.get<never, ApiResponse<BulkSeoRow[]>>(`${ENDPOINTS.SEO.SELLER.BULK(storeId)}?type=${type}`);
}

export function apiBulkSeoSave(storeId: string, items: BulkSeoItem[]) {
  return client.post<never, ApiResponse<{ updated: number }>>(ENDPOINTS.SEO.SELLER.BULK(storeId), { items });
}
