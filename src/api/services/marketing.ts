import client from '../client';
import { ENDPOINTS } from '../endpoints';

export type DiscountType = 'percentage' | 'fixed';

export type CouponType = 'percentage' | 'fixed' | 'bogo' | 'free_shipping';

export interface Coupon {
  _id:            string;
  storeId:        string;
  code:           string;
  discountType:   CouponType;
  discountValue:  number;
  appliesTo?:     'order' | 'products' | 'collections';
  productIds?:    string[];
  collectionIds?: string[];
  oncePerOrder?:  boolean;
  buyQuantity?:   number | null;
  getQuantity?:   number | null;
  getDiscountPercent?: number;
  getAppliesTo?:  'products' | 'collections';
  getProductIds?: string[];
  getCollectionIds?: string[];
  maxUsesPerOrder?: number | null;
  shippingCountries?: string[];
  maxShippingRate?: number | null;
  minOrderAmount: number | null;
  usageLimit:     number | null;
  /** Saved customer segment: only its members can redeem (null = everyone). */
  customerSegmentId?: string | null;
  usageCount:     number;
  minQuantity?:   number | null;
  oncePerCustomer?: boolean;
  /** Can be used on items that already have an automatic discount (default true). */
  combinesWithAutomatic?: boolean;
  combinesWithProduct?: boolean;
  combinesWithOrder?: boolean;
  combinesWithShipping?: boolean;
  posEnabled?:    boolean;
  /** Coupon is inactive until this date — null means active immediately. */
  startsAt:       string | null;
  expiresAt:      string | null;
  isActive:       boolean;
  createdAt:      string;
}

export interface CreateCouponPayload {
  code:            string;
  discountType:    CouponType;
  discountValue:   number;
  appliesTo?:      'order' | 'products' | 'collections';
  productIds?:     string[];
  collectionIds?:  string[];
  oncePerOrder?:   boolean;
  buyQuantity?:    number;
  getQuantity?:    number;
  getDiscountPercent?: number;
  getAppliesTo?:   'products' | 'collections';
  getProductIds?:  string[];
  getCollectionIds?: string[];
  maxUsesPerOrder?: number | null;
  shippingCountries?: string[];
  maxShippingRate?: number | null;
  minOrderAmount?: number | null;
  customerSegmentId?: string | null;
  usageLimit?:     number | null;
  minQuantity?:    number | null;
  oncePerCustomer?: boolean;
  combinesWithAutomatic?: boolean;
  combinesWithProduct?: boolean;
  combinesWithOrder?: boolean;
  combinesWithShipping?: boolean;
  posEnabled?:     boolean;
  startsAt?:       string | null;
  expiresAt?:      string | null;
}

export type UpdateCouponPayload = Partial<CreateCouponPayload> & { isActive?: boolean };

interface ApiResponse<T> { success: boolean; message?: string; data: T }
interface PaginatedCoupons {
  pagination: { page: number; limit: number; total: number; totalPages: number };
  coupons:    Coupon[];
}

/** POST /api/marketing/:storeId/coupons */
export function apiCreateCoupon(storeId: string, payload: CreateCouponPayload) {
  return client.post<never, ApiResponse<Coupon>>(ENDPOINTS.MARKETING.COUPONS.CREATE(storeId), payload);
}

/** GET /api/marketing/:storeId/coupons */
export function apiGetCoupons(storeId: string, params?: { page?: number; limit?: number; search?: string }) {
  return client.get<never, ApiResponse<PaginatedCoupons>>(ENDPOINTS.MARKETING.COUPONS.LIST(storeId), { params });
}

/** PATCH /api/marketing/:storeId/coupons/:couponId */
export function apiUpdateCoupon(storeId: string, couponId: string, payload: UpdateCouponPayload) {
  return client.patch<never, ApiResponse<Coupon>>(ENDPOINTS.MARKETING.COUPONS.UPDATE(storeId, couponId), payload);
}

/** DELETE /api/marketing/:storeId/coupons/:couponId */
export function apiDeleteCoupon(storeId: string, couponId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.MARKETING.COUPONS.DELETE(storeId, couponId));
}
