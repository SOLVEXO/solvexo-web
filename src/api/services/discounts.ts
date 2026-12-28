import client from '../client';
import { ENDPOINTS } from '../endpoints';

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export type DiscountType = 'percentage' | 'fixed' | 'bogo' | 'free_shipping';
export type DiscountTarget = 'store' | 'category' | 'products' | 'collections';

export interface AutomaticDiscount {
  _id: string;
  storeId: string;
  name: string;
  discountType: DiscountType;
  discountValue: number;
  /** bogo only. */
  buyQuantity: number | null;
  /** bogo only. */
  getQuantity: number | null;
  /** bogo only — 100 = the "get" units are free. */
  getDiscountPercent: number;
  currency: string | null;
  target: DiscountTarget;
  categoryIds: string[];
  collectionIds?: string[];
  productIds: string[];
  minOrderAmount: number | null;
  /** Saved customer segment: only its members get this discount (null = everyone). */
  customerSegmentId?: string | null;
  /** A discount code may also be used on the items this discount covers (default true). */
  combinesWithCoupons?: boolean;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreateDiscountPayload {
  name: string;
  discountType: DiscountType;
  discountValue: number;
  buyQuantity?: number;
  getQuantity?: number;
  getDiscountPercent?: number;
  target: DiscountTarget;
  categoryIds?: string[];
  collectionIds?: string[];
  productIds?: string[];
  minOrderAmount?: number;
  customerSegmentId?: string | null;
  combinesWithCoupons?: boolean;
  startsAt?: string;
  endsAt?: string;
}

export type UpdateDiscountPayload = Partial<CreateDiscountPayload> & { isActive?: boolean };

/** POST /api/discounts/:storeId */
export function apiCreateDiscount(storeId: string, payload: CreateDiscountPayload) {
  return client.post<never, ApiResponse<AutomaticDiscount>>(ENDPOINTS.DISCOUNTS.LIST(storeId), payload);
}

/** GET /api/discounts/:storeId */
export function apiGetDiscounts(storeId: string) {
  return client.get<never, ApiResponse<AutomaticDiscount[]>>(ENDPOINTS.DISCOUNTS.LIST(storeId));
}

/** PATCH /api/discounts/:storeId/:discountId */
export function apiUpdateDiscount(storeId: string, discountId: string, payload: UpdateDiscountPayload) {
  return client.patch<never, ApiResponse<AutomaticDiscount>>(ENDPOINTS.DISCOUNTS.UPDATE(storeId, discountId), payload);
}

/** DELETE /api/discounts/:storeId/:discountId */
export function apiDeleteDiscount(storeId: string, discountId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.DISCOUNTS.DELETE(storeId, discountId));
}

/** GET /api/discounts/:storeId/export — real CSV export, the Tier-2 audit's
 *  disclosed gap (CRUD already real, no export route existed at all). */
export function apiExportDiscountsCsv(storeId: string) {
  return client.get<never, Blob>(ENDPOINTS.DISCOUNTS.EXPORT(storeId), { responseType: 'blob' });
}
