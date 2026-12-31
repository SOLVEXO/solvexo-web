import client from '@/api/client';

/** Automatic review requests (the API's review-auto.util.ts). */
export interface AutoReviewSettings {
  enabled: boolean;
  delayDays: number;
  shippedDays: number;
  reminder: boolean;
  reminderDays: number;
  email: boolean;
  whatsapp: boolean;
  sms: boolean;
  autoPublishVerified: boolean;
}

export interface AutoReviewState {
  settings: AutoReviewSettings;
  channels: { whatsappConnected: boolean; whatsappReady: boolean; smsReady: boolean };
  link: { linkOn: boolean; pagePublished: boolean };
}

export interface ReviewRequestRow {
  _id: string;
  source: 'order' | 'booking' | 'sale';
  label: string;
  customerName: string;
  status: 'scheduled' | 'sending' | 'sent' | 'reviewed' | 'skipped' | 'failed';
  reason: string | null;
  dueAt: string;
  sentAt: string | null;
  deliveries: { channel: string; kind: string; ok: boolean }[];
}

export interface ReviewRequestList {
  items: ReviewRequestRow[];
  total: number;
  page: number;
  limit: number;
  stats: { sent: number; reviewed: number; waiting: number; failed: number };
}

interface ApiResponse<T> { success: boolean; message?: string; data: T }

const base = (storeId: string) => `/api/store-reviews/${storeId}`;

export const apiGetAutoReviews = (storeId: string) => client.get<never, ApiResponse<AutoReviewState>>(`${base(storeId)}/auto`);

export const apiSaveAutoReviews = (storeId: string, patch: Partial<AutoReviewSettings>) =>
  client.put<never, ApiResponse<AutoReviewState>>(`${base(storeId)}/auto`, patch);

export const apiListReviewRequests = (storeId: string, page = 1) =>
  client.get<never, ApiResponse<ReviewRequestList>>(`${base(storeId)}/requests`, { params: { page } });

export const apiSendReviewRequest = (storeId: string, orderId: string) =>
  client.post<never, ApiResponse<{ channels: string[] }>>(`${base(storeId)}/requests/order/${orderId}`);
