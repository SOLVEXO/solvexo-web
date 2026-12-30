import client from '@/api/client';

/** The storefront side of the review link: the form, a photo, the send, and the reviews a section shows. No login anywhere. */
interface ApiResponse<T> { success: boolean; message?: string; data: T }

export interface PublicReviewFormSettings {
  contactMode: 'email' | 'phone' | 'either';
  askComment: boolean;
  commentRequired: boolean;
  askPhotos: boolean;
  askProduct: boolean;
  extraQuestions: { id: string; label: string; required: boolean }[];
  buttonText: string;
  thankYouTitle: string;
  thankYouText: string;
  redirectUrl: string;
}

export type PublicReviewForm =
  | { enabled: false; store: { name: string } }
  | {
      enabled: true;
      store: { name: string; logo: string | null };
      form: PublicReviewFormSettings;
      products: { id: string; name: string; image: string | null }[];
      /** Only for a link made for one order: the buyer's name and what was already reviewed. */
      order: { buyerName: string; reviewedProductIds: string[]; storeReviewed: boolean } | null;
    };

export interface SubmitLinkReviewBody {
  name?: string;
  contact?: string;
  rating: number;
  comment?: string;
  productId?: string;
  media?: string[];
  answers?: { questionId: string; value: string }[];
  orderToken?: string;
  /** The Review form section used (the seller may have built its fields there). */
  sectionId?: string;
  /** The bot trap: must stay empty. */
  website?: string;
}

export interface LinkReviewResult { thankYouTitle: string; thankYouText: string; redirectUrl: string | null }

export interface PublicReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  media: string[];
  verified: boolean;
  createdAt: string;
  productName: string | null;
  reply: string | null;
}

export interface PublicReviewsQuery { mode?: 'selected' | 'all'; kind?: 'all' | 'store' | 'product'; minRating?: number; limit?: number }

/** GET /api/public/store-reviews/:storeId/form[?o=token] */
export const apiGetPublicReviewForm = (storeId: string, orderToken?: string, about?: boolean) =>
  client.get<never, ApiResponse<PublicReviewForm>>(`/api/public/store-reviews/${storeId}/form`, { params: orderToken || about ? { o: orderToken, about: about ? '1' : undefined } : undefined });

/** POST /api/public/store-reviews/:storeId/photo — one photo (image only, 5 MB); returns the address to send back with the review. */
export const apiUploadReviewPhoto = (storeId: string, file: File, sectionId?: string) => {
  const fd = new FormData();
  fd.append('file', file);
  return client.post<never, ApiResponse<{ url: string }>>(`/api/public/store-reviews/${storeId}/photo`, fd, { timeout: 60_000, params: sectionId ? { s: sectionId } : undefined });
};

/** POST /api/public/store-reviews/:storeId */
export const apiSubmitLinkReview = (storeId: string, body: SubmitLinkReviewBody) =>
  client.post<never, ApiResponse<LinkReviewResult>>(`/api/public/store-reviews/${storeId}`, body);

/** GET /api/public/store-reviews/:storeId/list */
export const apiGetPublicReviews = (storeId: string, q: PublicReviewsQuery = {}) =>
  client.get<never, ApiResponse<{ stats: { count: number; average: number }; reviews: PublicReview[] }>>(`/api/public/store-reviews/${storeId}/list`, {
    params: { mode: q.mode, kind: q.kind, minRating: q.minRating, limit: q.limit },
  });
