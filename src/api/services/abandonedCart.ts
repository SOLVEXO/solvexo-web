import client from '../client';
import { ENDPOINTS } from '../endpoints';

export interface AbandonedCartSettings {
  storeId:      string;
  enabled:      boolean;
  /** Who gets the reminder: customers who agreed to marketing emails (default) or every shopper who left a checkout. */
  audience?:    'subscribed' | 'all';
  /** Optional saved customer segment: only its members get the reminder. */
  customerSegmentId?: string | null;
  delayMinutes: number;
  subject:      string;
  message:      string;
  /** An existing coupon code of the store, shown in the reminder. Missing on older API versions. */
  discountCode?: string | null;
  secondReminderEnabled?: boolean;
  secondReminderDelayHours?: number;
  secondSubject?: string;
  secondMessage?: string;
  /** Designed versions (EmailDesign JSON + its rendered HTML); null = the plain text above is used. */
  design?: object | null;
  html?: string | null;
  secondDesign?: object | null;
  secondHtml?: string | null;
}

export type UpdateAbandonedCartSettingsPayload = Partial<Pick<AbandonedCartSettings,
  'enabled' | 'audience' | 'customerSegmentId' | 'delayMinutes' | 'subject' | 'message' | 'discountCode' | 'secondReminderEnabled' | 'secondReminderDelayHours' | 'secondSubject' | 'secondMessage' | 'design' | 'html' | 'secondDesign' | 'secondHtml'>>;

export interface AbandonedCartStats {
  abandonedCount:   number;
  emailsSent:       number;
  clicked:          number;
  recovered:        number;
  recoveredRevenue: number;
}

export type AbandonedCartRecoveryStatus = 'pending' | 'sent' | 'clicked' | 'recovered';

export interface AbandonedCartItem {
  checkoutId:     string;
  customerName:   string;
  customerEmail:  string | null;
  itemCount:      number;
  cartValue:      number;
  currency:       string;
  abandonedAt:    string;
  recoveryStatus: AbandonedCartRecoveryStatus;
}

interface ApiResponse<T> { success: boolean; message?: string; data: T }
interface PaginatedAbandonedCarts {
  items: AbandonedCartItem[];
  total: number;
  page:  number;
  limit: number;
}

/** GET /api/abandoned-cart/:storeId/settings — absence of a saved doc still
 *  comes back as "enabled with defaults" (see the backend schema's own doc
 *  comment on why recovery is on by default). */
export function apiGetAbandonedCartSettings(storeId: string) {
  return client.get<never, ApiResponse<AbandonedCartSettings>>(ENDPOINTS.ABANDONED_CART.SETTINGS(storeId));
}

/** POST /api/abandoned-cart/:storeId/test — sends the reminder (sample data) to the given address or the store's contact email. */
export function apiSendAbandonedCartTest(storeId: string, email?: string) {
  return client.post<never, ApiResponse<null>>(`/api/abandoned-cart/${storeId}/test`, email ? { email } : {});
}

/** PATCH /api/abandoned-cart/:storeId/settings */
export function apiUpdateAbandonedCartSettings(storeId: string, payload: UpdateAbandonedCartSettingsPayload) {
  return client.patch<never, ApiResponse<AbandonedCartSettings>>(ENDPOINTS.ABANDONED_CART.SETTINGS(storeId), payload);
}

/** GET /api/abandoned-cart/:storeId/stats */
export function apiGetAbandonedCartStats(storeId: string) {
  return client.get<never, ApiResponse<AbandonedCartStats>>(ENDPOINTS.ABANDONED_CART.STATS(storeId));
}

/** GET /api/abandoned-cart/:storeId — paginated list of this store's abandoned checkouts. */
export function apiListAbandonedCarts(storeId: string, params?: { page?: number; limit?: number; recoveryStatus?: AbandonedCartRecoveryStatus }) {
  return client.get<never, ApiResponse<PaginatedAbandonedCarts>>(ENDPOINTS.ABANDONED_CART.LIST(storeId), { params });
}
