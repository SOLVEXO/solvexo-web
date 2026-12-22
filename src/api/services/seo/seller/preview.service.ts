import client from '../../../client';
import { ENDPOINTS } from '../../../endpoints';

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export type SeoPreviewEntityType = 'product' | 'category' | 'store';

export interface SchemaPreviewData {
  jsonLd: Record<string, unknown> | Record<string, unknown>[];
}

export interface SocialPreviewData {
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterCard: string | null;
  url: string;
}

export interface PagePreviewData {
  /** False = the storefront has no page at this address (a crawler would get a 404). */
  found: boolean;
  path: string;
  message?: string;
  /** Set when the address is redirected (the seller's own redirect rules). */
  redirectTo?: string;
  statusCode?: number;
  title?: string;
  description?: string;
  /** The real storefront address of the page (its own domain, never the marketplace). */
  url?: string;
  canonicalUrl?: string;
  noindex?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string | null;
  twitterCard?: string;
  jsonLd?: Record<string, unknown>[];
}

export function apiPreviewSeoPage(storeId: string, path: string) {
  return client.get<never, ApiResponse<PagePreviewData>>(ENDPOINTS.SEO.SELLER.PREVIEW.PAGE(storeId), { params: { path } });
}

export function apiPreviewSeoSchema(storeId: string, entityType: SeoPreviewEntityType, entityId: string) {
  return client.get<never, ApiResponse<SchemaPreviewData>>(ENDPOINTS.SEO.SELLER.PREVIEW.SCHEMA(storeId, entityType, entityId));
}

export function apiPreviewSeoSocial(storeId: string, entityType: SeoPreviewEntityType, entityId: string) {
  return client.get<never, ApiResponse<SocialPreviewData>>(ENDPOINTS.SEO.SELLER.PREVIEW.SOCIAL(storeId, entityType, entityId));
}
