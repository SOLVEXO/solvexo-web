import client from '../client';

/** Mirrors solvexo-api `product-feeds`: which sales channels a product is published to. */
export const FEED_CHANNELS = ['google', 'meta', 'tiktok'] as const;
export type FeedChannel = (typeof FEED_CHANNELS)[number];
export const CHANNEL_LABELS: Record<FeedChannel, string> = { google: 'Google', meta: 'Facebook & Instagram', tiktok: 'TikTok' };

export interface ProductPublishing {
  physical: boolean;
  active?: boolean;
  channels: Record<FeedChannel, boolean>;
  /** Variants the feeds leave out, with what is missing; absent on old API builds. */
  issues?: { variantId: string; sku: string; missing: string[] }[];
}

export const apiGetProductPublishing = (storeId: string, productId: string) =>
  client.get<never, ProductPublishing>(`/api/feeds/${storeId}/publishing/${productId}`);
export const apiSetProductPublishing = (storeId: string, productIds: string[], channels: readonly FeedChannel[], published: boolean) =>
  client.patch<never, { matched: number }>(`/api/feeds/${storeId}/publishing`, { productIds, channels, published });
