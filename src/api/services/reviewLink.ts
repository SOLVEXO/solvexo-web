import client from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';

/** What the seller chose for the review-link form (the same shape the API validates). */
export type ReviewContactMode = 'email' | 'phone' | 'either';

export interface ReviewExtraQuestion { id: string; label: string; required: boolean }

export interface ReviewFormSettings {
  enabled:         boolean;
  contactMode:     ReviewContactMode;
  askComment:      boolean;
  commentRequired: boolean;
  askPhotos:       boolean;
  askProduct:      boolean;
  extraQuestions:  ReviewExtraQuestion[];
  buttonText:      string;
  thankYouTitle:   string;
  thankYouText:    string;
  redirectUrl:     string;
}

export const MAX_REVIEW_EXTRA_QUESTIONS = 5;

/** The page the common link opens: an ordinary store page (address /review) with a Review form section. */
export interface ReviewPageInfo { exists: boolean; published: boolean; pageId: string | null }

interface ApiResponse<T> { success: boolean; message?: string; data: T }

/** GET /api/store-reviews/:storeId/settings — the form settings plus the common link the seller shares. */
export function apiGetReviewLinkSettings(storeId: string) {
  return client.get<never, ApiResponse<{ form: ReviewFormSettings; link: { url: string }; page: ReviewPageInfo; customFields?: boolean }>>(ENDPOINTS.REVIEW_LINK.SETTINGS(storeId));
}

/** POST /api/store-reviews/:storeId/page — makes the review page once (an existing page with that address is left alone). */
export function apiEnsureReviewPage(storeId: string) {
  return client.post<never, ApiResponse<{ pageId: string; published: boolean; url: string }> & { created: boolean }>(ENDPOINTS.REVIEW_LINK.PAGE(storeId));
}

export type ReviewSiteStatus = 'live' | 'draft_only' | 'missing';

/** GET /api/store-reviews/:storeId/site-check — is a Live customer reviews section on the site visitors see? */
export function apiReviewSiteCheck(storeId: string) {
  return client.get<never, ApiResponse<{ status: ReviewSiteStatus; pages: { title: string; state: 'live' | 'draft' }[] }>>(ENDPOINTS.REVIEW_LINK.SITE_CHECK(storeId));
}

/** PUT /api/store-reviews/:storeId/settings — only the fields sent are changed. */
export function apiSaveReviewLinkSettings(storeId: string, patch: Partial<ReviewFormSettings>) {
  return client.put<never, ApiResponse<{ form: ReviewFormSettings }>>(ENDPOINTS.REVIEW_LINK.SETTINGS(storeId), patch);
}

/** GET /api/store-reviews/:storeId/order-link/:orderId — a signed link for one order ("Verified purchase"). */
export function apiGetReviewOrderLink(storeId: string, orderId: string) {
  return client.get<never, ApiResponse<{ url: string }>>(ENDPOINTS.REVIEW_LINK.ORDER_LINK(storeId, orderId));
}

/** The WhatsApp share link: the person picks who to send it to. */
export function reviewWhatsappUrl(link: string, storeName: string, text?: string): string {
  const intro = text ?? `${storeName ? `${storeName}: ` : ''}We would love to hear what you think. It takes a minute:`;
  return `https://wa.me/?text=${encodeURIComponent(`${intro} ${link}`)}`;
}
