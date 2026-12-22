import client from '../../../client';
import { ENDPOINTS } from '../../../endpoints';

// ── Shared response shapes ──────────────────────────────────────────────────────
// Mirrors the embedded `.seo` sub-document written by `UpdateSeoMetaDto` (see
// `seo/dto/update-seo-meta.dto.ts`), plus the two fields the service stamps on
// every write (`aiGenerated`, `updatedAt`) — confirmed from
// `SeoContentService.updateProductSeo`/`getProductSeo`.

export interface ProductSeoMeta {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  canonicalUrlOverride?: string;
  noindex?: boolean;
  keywords?: string[];
  /** The page address part (/product/<handle>). */
  urlHandle?: string;
  aiGenerated?: boolean;
  updatedAt?: string;
}

// ── Request DTOs (verbatim from backend) ─────────────────────────────────────────

export interface UpdateSeoMetaDto {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  canonicalUrlOverride?: string;
  noindex?: boolean;
  keywords?: string[];
  /** Changing it keeps the old link working (301). */
  urlHandle?: string;
}

export interface BulkApplyProductTemplateDto {
  titleTemplate?: string;
  descriptionTemplate?: string;
  categoryId?: string;
  /** Replace a title / description the seller already wrote. Default: only empty fields are filled. */
  overwrite?: boolean;
  /** Only report what would change; nothing is saved. */
  dryRun?: boolean;
}

// ── Query params ──────────────────────────────────────────────────────────────
// The controller accepts `@Query() query: any` and forwards it verbatim to
// `SeoContentService.listProductSeo(storeId, query)`, which only actually reads
// `page`/`limit` (see seo-content.service.ts) — no search/category filter is
// wired up server-side yet. Kept as an open index signature so callers can pass
// forward-looking filters without a type error once the backend adds them.
export interface SeoProductsListParams {
  page?: number;
  limit?: number;
  [key: string]: unknown;
}

// ── Response shapes ──────────────────────────────────────────────────────────────

export interface SeoProductListItem {
  _id: string;
  name: string;
  slug: string;
  seo: ProductSeoMeta;
  /** 0-100 heuristic from `computeSeoCompleteness` (title/description/keywords/ogImage). */
  completeness: number;
}

export interface SeoProductsPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface SeoProductsListData {
  items: SeoProductListItem[];
  pagination: SeoProductsPagination;
}

export interface BulkTemplateSample {
  _id: string;
  name: string;
  titleBefore: string;
  titleAfter: string;
  descriptionBefore: string;
  descriptionAfter: string;
}

export interface BulkApplySeoTemplateResultData {
  dryRun: boolean;
  /** Products saved (0 on a dry run). */
  updated: number;
  /** Products that would change (same as `updated` after a real run). */
  willChange: number;
  /** Products left alone because they already have the text. */
  skipped: number;
  total: number;
  overwrite: boolean;
  sample: BulkTemplateSample[];
}

interface ApiResponse<T> { success: boolean; message?: string; data: T }

// ── Query-string helper (mirrors the convention in services/finance/adminFinance.ts) ─

function qs(query: Record<string, unknown> = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : '';
}

// ── List / detail ──────────────────────────────────────────────────────────────

export function apiSeoProductsList(storeId: string, params: SeoProductsListParams = {}) {
  return client.get<never, ApiResponse<SeoProductsListData>>(`${ENDPOINTS.SEO.SELLER.PRODUCTS.LIST(storeId)}${qs(params)}`);
}

export function apiSeoProductGetById(storeId: string, productId: string) {
  return client.get<never, ApiResponse<ProductSeoMeta>>(ENDPOINTS.SEO.SELLER.PRODUCTS.GET_BY_ID(storeId, productId));
}

// ── Update ────────────────────────────────────────────────────────────────────

export function apiUpdateSeoProduct(storeId: string, productId: string, payload: UpdateSeoMetaDto) {
  return client.patch<never, ApiResponse<ProductSeoMeta>>(ENDPOINTS.SEO.SELLER.PRODUCTS.UPDATE(storeId, productId), payload);
}

// ── Bulk apply template ────────────────────────────────────────────────────────

export function apiBulkApplySeoProductTemplate(storeId: string, payload: BulkApplyProductTemplateDto) {
  return client.post<never, ApiResponse<BulkApplySeoTemplateResultData>>(ENDPOINTS.SEO.SELLER.PRODUCTS.BULK_APPLY_TEMPLATE(storeId), payload);
}

// ── Export ────────────────────────────────────────────────────────────────────

/** GET /api/store/:storeId/seo/products/export — bypasses `SeoResponseInterceptor`, streams a raw CSV file; downloads it and triggers the browser save dialog. */
export async function apiExportSeoProducts(storeId: string, params: SeoProductsListParams = {}) {
  const blob = await client.get<never, Blob>(`${ENDPOINTS.SEO.SELLER.PRODUCTS.EXPORT(storeId)}${qs(params)}`, { responseType: 'blob' } as never);
  const filename = `seo-products-${storeId}.csv`;

  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objUrl);
}
