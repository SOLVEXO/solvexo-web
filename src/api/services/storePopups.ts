import client from '../client';
import type { CampaignDesign, CampaignKind, CampaignRules, PublicCampaign, SellerCampaign, SellerCampaignSummary } from '@/features/storefront/campaigns/campaignTypes';

// Popups & Banners. Seller side: /api/store-popups/:storeId, storefront side: /api/public/store-popups/:storeId.
interface Api<T> { success: boolean; message?: string; data: T; timeZone?: string }

export interface CampaignInput { name?: string; kind?: CampaignKind; design?: CampaignDesign; rules?: CampaignRules }

export const apiListCampaigns = (storeId: string) => client.get<never, Api<SellerCampaignSummary[]>>(`/api/store-popups/${storeId}`);
export const apiGetCampaign = (storeId: string, id: string) => client.get<never, Api<SellerCampaign>>(`/api/store-popups/${storeId}/${id}`);
export const apiCreateCampaign = (storeId: string, body: Required<Pick<CampaignInput, 'name' | 'kind'>> & CampaignInput) => client.post<never, Api<SellerCampaign>>(`/api/store-popups/${storeId}`, body);
export const apiUpdateCampaign = (storeId: string, id: string, body: CampaignInput) => client.put<never, Api<SellerCampaign>>(`/api/store-popups/${storeId}/${id}`, body);
export const apiSetCampaignStatus = (storeId: string, id: string, status: 'draft' | 'live' | 'paused') => client.patch<never, Api<SellerCampaign>>(`/api/store-popups/${storeId}/${id}/status`, { status });
export const apiDuplicateCampaign = (storeId: string, id: string) => client.post<never, Api<SellerCampaign>>(`/api/store-popups/${storeId}/${id}/duplicate`, {});
export const apiDeleteCampaign = (storeId: string, id: string) => client.delete<never, Api<null>>(`/api/store-popups/${storeId}/${id}`);

export const apiGetPublicCampaigns = (storeId: string) => client.get<never, Api<PublicCampaign[]>>(`/api/public/store-popups/${storeId}`);
/** Signed-in customer: which segment-targeted campaigns of this store the customer qualifies for. */
export const apiGetMyCampaignSegments = (storeId: string) => client.get<never, { segmentIds: string[] }>(`/api/public/store-popups/${storeId}/my-segments`);
/** Sign-up form inside a popup: subscribes the email and returns the discount code to show (only people who signed up ever get it). */
export const apiCampaignSignup = (storeId: string, id: string, email: string) => client.post<never, Api<{ discountCode: string | null; pendingConfirmation: boolean }>>(`/api/public/store-popups/${storeId}/${id}/subscribe`, { email });
export const apiCampaignEvent = (storeId: string, id: string, type: 'view' | 'click' | 'close' | 'convert') => client.post<never, Api<null>>(`/api/public/store-popups/${storeId}/${id}/events`, { type });
export const apiCampaignSubscribe = (storeId: string, email: string) => client.post<never, Api<unknown>>('/api/newsletter/subscribe', { email, storeId, source: 'store_popup' });
