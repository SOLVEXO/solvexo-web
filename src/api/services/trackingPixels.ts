import client from '../client';
import { ENDPOINTS } from '../endpoints';

export interface TrackingPixelSettings {
  facebookPixelId:          string | null;
  googleAnalyticsId:        string | null;
  googleAdsId:               string | null;
  googleAdsConversionLabel: string | null;
  tiktokPixelId:             string | null;
  /** Public settings only: purchases are also reported from our server (Meta Conversions API). */
  metaCapi?:                 boolean;
}

export type UpdateTrackingPixelSettingsPayload = Partial<Record<keyof TrackingPixelSettings, string>>;

interface ApiResponse<T> { success: boolean; message?: string; data: T }

/** GET /api/tracking-pixels/:storeId — seller-facing, returns current settings. */
export function apiGetTrackingPixelSettings(storeId: string) {
  return client.get<never, ApiResponse<TrackingPixelSettings>>(ENDPOINTS.TRACKING_PIXELS.SETTINGS(storeId));
}

/** PATCH /api/tracking-pixels/:storeId — seller-facing, send '' to clear a field. */
export function apiUpdateTrackingPixelSettings(storeId: string, payload: UpdateTrackingPixelSettingsPayload) {
  return client.patch<never, ApiResponse<TrackingPixelSettings>>(ENDPOINTS.TRACKING_PIXELS.SETTINGS(storeId), payload);
}

export interface MetaCapiStatus {
  enabled: boolean;
  hasToken: boolean;
  tokenLast4: string | null;
  testEventCode: string | null;
  hasPixelId: boolean;
  last7Days: { sent: number; failed: number };
  lastError: string | null;
}

/** GET /api/tracking-pixels/:storeId/meta-capi — seller: whether server-side purchases are on. The token is never returned. */
export function apiGetMetaCapi(storeId: string) {
  return client.get<never, ApiResponse<MetaCapiStatus>>(ENDPOINTS.TRACKING_PIXELS.META_CAPI(storeId));
}

/** PUT — an empty accessToken keeps the saved one; testEventCode '' clears it. */
export function apiSaveMetaCapi(storeId: string, payload: { accessToken?: string; testEventCode?: string; enabled?: boolean }) {
  return client.put<never, ApiResponse<MetaCapiStatus>>(ENDPOINTS.TRACKING_PIXELS.META_CAPI(storeId), payload);
}

/** DELETE — removes the token and switches server-side purchases off. */
export function apiClearMetaCapi(storeId: string) {
  return client.delete<never, ApiResponse<MetaCapiStatus>>(ENDPOINTS.TRACKING_PIXELS.META_CAPI(storeId));
}

/** POST — buyer: report a finished purchase to the store's Meta Conversions API (called by the pixel code, after marketing consent). */
export function apiReportMetaPurchase(storeId: string, payload: { orderIds: string[]; eventId: string; sourceUrl: string; fbp?: string; fbc?: string }) {
  return client.post<never, ApiResponse<{ sent: boolean; reason?: string }>>(ENDPOINTS.TRACKING_PIXELS.META_CAPI_PURCHASE(storeId), payload);
}

/** GET /api/tracking-pixels/:storeId/public — unauthenticated, used by the storefront. */
export function apiGetPublicTrackingPixelSettings(storeId: string) {
  return client.get<never, ApiResponse<TrackingPixelSettings>>(ENDPOINTS.TRACKING_PIXELS.PUBLIC(storeId));
}
