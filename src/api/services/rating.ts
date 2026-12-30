import client from '../client';
import { ENDPOINTS } from '../endpoints';
import { apiReportEntity } from './messaging';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ReviewComment {
  text:      string;
  createdAt: string;
}

export interface SellerReply {
  text:      string;
  createdAt: string;
  updatedAt: string;
}

export type ReviewStatus = 'pending' | 'published' | 'rejected';

export interface Review {
  _id:                string;
  userId:              string;
  productId:           string;
  storeId:             string | null;
  productVariantId:    string | null;
  orderId:             string | null;
  rating:              number | null;
  comments:            ReviewComment[];
  media:               string[];
  isAnonymous:         boolean;
  isVerifiedPurchase:  boolean;
  sellerReply:         SellerReply | null;
  isFlagged:           boolean;
  status:              ReviewStatus;
  createdAt:           string;
  updatedAt:           string;
}

export interface AddReviewPayload {
  productId:         string;
  productVariantId?: string;
  orderId?:          string;
  rating?:           number;
  comment?:          string;
  isAnonymous?:      boolean;
  media?:            string[];
}

export interface EditReviewPayload {
  rating?:  number;
  comment?: string;
  media?:   string[];
}

export interface Pagination {
  page:       number;
  limit:      number;
  total:      number;
  totalPages: number;
}

export interface MyReviewEntry {
  reviewId:           string;
  product:            { productId: string; name: string; image: string | null } | null;
  rating:             number | null;
  comments:           ReviewComment[];
  media:              string[];
  isVerifiedPurchase: boolean;
  sellerReply:        SellerReply | null;
  status:             ReviewStatus;
  createdAt:          string;
}

export interface ProductReviewEntry {
  reviewId:           string;
  customerName:       string;
  isOwn:              boolean;
  status:             ReviewStatus;
  rating:             number | null;
  comments:           ReviewComment[];
  media:              string[];
  isVerifiedPurchase: boolean;
  sellerReply:        SellerReply | null;
  helpfulCount:       number;
  helpfulByMe:        boolean;
  createdAt:          string;
}

export interface ProductReviewStats {
  averageRating:   number;
  totalReviews:    number;
  ratingBreakdown: Record<'1' | '2' | '3' | '4' | '5', number>;
}

export type ReviewKind = 'product' | 'store' | 'service';
export type ReviewSource = 'product_page' | 'link' | 'order_link';

export interface StoreReviewEntry {
  reviewId:           string;
  /** A review of one product, or of the whole store (sent through the review link). */
  kind:               ReviewKind;
  /** Set on a review of a bookable service (sent through the review link). */
  serviceName?:       string | null;
  source:             ReviewSource;
  /** The seller's own switch: show it in the site's "Customer reviews" section. */
  showOnSite:         boolean;
  extraAnswers:       { question: string; answer: string }[];
  /** For a review that came through a link, `email` holds the contact the person typed (an email or a phone). */
  customer:           { name: string; email: string | null };
  productId:          string | null;
  productVariantId:   string | null;
  rating:             number | null;
  comments:           ReviewComment[];
  media:              string[];
  isVerifiedPurchase: boolean;
  sellerReply:        SellerReply | null;
  isFlagged:          boolean;
  status:             ReviewStatus;
  createdAt:          string;
}

export interface StoreReviewStats {
  averageRating:    number;
  totalReviews:     number;
  ratingBreakdown:  Record<'1' | '2' | '3' | '4' | '5', string>;
  reviewsThisMonth: number;
  flaggedReviews:   number;
  pendingReviews:   number;
  reviewedProducts: { productId: string; name: string }[];
  fiveStarRate:     string;
  responseRate:     string;
  avgResponseTime:  string;
}

export type StoreReviewReplyStatus = 'replied' | 'unreplied' | 'flagged';

export interface StoreReviewsQuery {
  page?:        number;
  rating?:      number | 'all';
  productId?:   string;
  status?:      ReviewStatus | 'all';
  replyStatus?: StoreReviewReplyStatus;
  kind?:        ReviewKind;
  source?:      'link' | 'product_page';
  showOnSite?:  boolean;
  verified?:    boolean;
  /** Review text, customer name / contact or product name. */
  search?:      string;
}

interface ApiResponse<T> { success: boolean; message?: string; data: T }
interface MessageResponse { success: boolean; message: string }

// ── Buyer: write ──────────────────────────────────────────────────────────────

/** POST /api/rating/add-review */
export function apiAddReview(payload: AddReviewPayload) {
  return client.post<never, ApiResponse<Review>>(ENDPOINTS.RATING.ADD_REVIEW, payload);
}

/** PATCH /api/rating/:reviewId */
export function apiEditReview(reviewId: string, payload: EditReviewPayload) {
  return client.patch<never, ApiResponse<Review>>(ENDPOINTS.RATING.EDIT_REVIEW(reviewId), payload);
}

/** DELETE /api/rating/:reviewId */
export function apiDeleteReview(reviewId: string) {
  return client.delete<never, MessageResponse>(ENDPOINTS.RATING.DELETE_REVIEW(reviewId));
}

/** GET /api/rating/my-reviews?page= */
export function apiGetMyReviews(page = 1) {
  return client.get<never, ApiResponse<{ pagination: Pagination; reviews: MyReviewEntry[] }>>(
    `${ENDPOINTS.RATING.MY_REVIEWS}?page=${page}`,
  );
}

// ── Public / buyer-facing: read ────────────────────────────────────────────────

/** GET /api/rating/product/:productId?page=&limit=&rating=&sort=&hasMedia=&verifiedOnly= */
export function apiGetProductReviews(productId: string, query: {
  page?: number; limit?: number; rating?: number;
  sort?: 'newest' | 'oldest' | 'highest_rating' | 'lowest_rating' | 'most_helpful';
  hasMedia?: boolean; verifiedOnly?: boolean;
} = {}) {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  if (query.rating) params.set('rating', String(query.rating));
  if (query.sort) params.set('sort', query.sort);
  if (query.hasMedia) params.set('hasMedia', 'true');
  if (query.verifiedOnly) params.set('verifiedOnly', 'true');
  const qs = params.toString();
  return client.get<never, ApiResponse<{ stats: ProductReviewStats; pagination: Pagination; reviews: ProductReviewEntry[] }>>(
    `${ENDPOINTS.RATING.PRODUCT_REVIEWS(productId)}${qs ? `?${qs}` : ''}`,
  );
}

/** POST /api/rating/:reviewId/helpful — toggle */
export function apiToggleReviewHelpful(reviewId: string) {
  return client.post<never, ApiResponse<{ helpfulCount: number; helpfulByMe: boolean }>>(
    ENDPOINTS.RATING.TOGGLE_HELPFUL(reviewId),
  );
}

// ── Seller / admin: manage ─────────────────────────────────────────────────────

/** GET /api/rating/store-reviews/:storeId?page=&rating=&productId= */
export function apiGetStoreReviews(storeId: string, query: StoreReviewsQuery = {}) {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.rating && query.rating !== 'all') params.set('rating', String(query.rating));
  if (query.productId) params.set('productId', query.productId);
  if (query.status && query.status !== 'all') params.set('status', query.status);
  if (query.replyStatus) params.set('replyStatus', query.replyStatus);
  if (query.kind) params.set('kind', query.kind);
  if (query.source) params.set('source', query.source);
  if (query.showOnSite) params.set('showOnSite', 'yes');
  if (query.verified) params.set('verified', 'yes');
  if (query.search) params.set('q', query.search);
  const qs = params.toString();
  return client.get<never, ApiResponse<{ stats: StoreReviewStats; pagination: Pagination; reviews: StoreReviewEntry[] }>>(
    `${ENDPOINTS.RATING.STORE_REVIEWS(storeId)}${qs ? `?${qs}` : ''}`,
  );
}

/** PATCH /api/rating/moderate/:reviewId/approve — publishes a pending review (only meaningful when the store has review moderation enabled). */
export function apiApproveReview(reviewId: string) {
  return client.patch<never, MessageResponse>(ENDPOINTS.RATING.MODERATE_APPROVE(reviewId));
}

/** PATCH /api/rating/moderate/:reviewId/reject — keeps a pending review off the public listing. */
export function apiRejectReview(reviewId: string) {
  return client.patch<never, MessageResponse>(ENDPOINTS.RATING.MODERATE_REJECT(reviewId));
}

/** Reports a review for moderation — routes through the shared messaging report queue (Admin → Moderation), same as reporting a user/message/conversation. */
export function apiReportReview(reviewId: string, reason: string, details?: string) {
  return apiReportEntity({ targetType: 'review', targetId: reviewId, reason, details });
}

/** PATCH /api/rating/show-on-site/:reviewId — shows or hides one review in the site's "Customer reviews" section (approval is separate). */
export function apiSetReviewShowOnSite(reviewId: string, showOnSite: boolean) {
  return client.patch<never, ApiResponse<{ showOnSite: boolean; status: ReviewStatus }> & MessageResponse>(ENDPOINTS.RATING.SHOW_ON_SITE(reviewId), { showOnSite });
}

/** POST /api/rating/reply/:reviewId */
export function apiReplyToReview(reviewId: string, text: string) {
  return client.post<never, MessageResponse>(ENDPOINTS.RATING.REPLY(reviewId), { text });
}

/** PUT /api/rating/edit-reply/:reviewId */
export function apiEditReply(reviewId: string, text: string) {
  return client.put<never, MessageResponse>(ENDPOINTS.RATING.EDIT_REPLY(reviewId), { text });
}

/** POST /api/rating/flag/:reviewId */
export function apiFlagReview(reviewId: string) {
  return client.post<never, MessageResponse>(ENDPOINTS.RATING.FLAG(reviewId));
}

/** PATCH /api/rating/unflag/:reviewId */
export function apiUnflagReview(reviewId: string) {
  return client.patch<never, MessageResponse>(ENDPOINTS.RATING.UNFLAG(reviewId));
}

/** DELETE /api/rating/admin/:reviewId */
export function apiModerateDeleteReview(reviewId: string) {
  return client.delete<never, MessageResponse>(ENDPOINTS.RATING.MODERATE_DELETE(reviewId));
}
