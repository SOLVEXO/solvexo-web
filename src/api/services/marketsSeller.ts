import client from '../client';
import { ENDPOINTS } from '../endpoints';
import type { MarketPricingType, MarketRoundingRule } from '@/utils/marketPricing';

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export interface SellerMarket {
  _id: string;
  name: string;
  countries: string[];
  currency: string;
  languages: string[];
  domainType: 'primary' | 'subdomain' | 'subfolder';
  domain: string | null;
  subfolder: string | null;
  isActive: boolean;
  isPrimary: boolean;
  pricingRule: {
    type: MarketPricingType;
    percentageAdjustment?: number | null;
    useRounding?: boolean;
    roundingRule?: MarketRoundingRule;
    conversionFee?: number | null;
  };
  shippingSettings?: { currencyMode: 'store' | 'local' };
}

/** Body of POST/PUT — mirrors CreateMarketDto / UpdateMarketDto in solvexo-api/src/markets/dto. */
export interface SellerMarketPayload {
  name: string;
  countries: string[];
  currency: string;
  languages?: string[];
  domainType?: 'primary' | 'subdomain' | 'subfolder';
  domain?: string;
  subfolder?: string;
  isActive?: boolean;
  isPrimary?: boolean;
  pricingRule?: {
    type?: MarketPricingType;
    percentageAdjustment?: number;
    useRounding?: boolean;
    roundingRule?: MarketRoundingRule;
    conversionFee?: number;
  };
  shippingSettings?: { currencyMode?: 'store' | 'local' };
}

export function apiListSellerMarkets(storeId: string) {
  return client.get<never, ApiResponse<SellerMarket[]>>(ENDPOINTS.MARKETS_SELLER.LIST(storeId));
}
export function apiCreateSellerMarket(storeId: string, payload: SellerMarketPayload) {
  return client.post<never, ApiResponse<SellerMarket>>(ENDPOINTS.MARKETS_SELLER.LIST(storeId), payload);
}
export function apiUpdateSellerMarket(storeId: string, marketId: string, payload: Partial<SellerMarketPayload>) {
  return client.put<never, ApiResponse<SellerMarket>>(ENDPOINTS.MARKETS_SELLER.ONE(storeId, marketId), payload);
}
export function apiDeleteSellerMarket(storeId: string, marketId: string) {
  return client.delete<never, { success: boolean; message?: string }>(ENDPOINTS.MARKETS_SELLER.ONE(storeId, marketId));
}

/** One fixed price of a product (or one of its variants) in a market, in the MARKET's currency. */
export interface SellerMarketPrice {
  id: string;
  productId: string;
  variantId: string | null;
  productName: string;
  image: string | null;
  variantLabel: string | null;
  fixedPrice: number;
  compareAtPrice: number | null;
  currency: string;
}
export function apiListMarketPrices(storeId: string, marketId: string) {
  return client.get<never, ApiResponse<SellerMarketPrice[]>>(ENDPOINTS.MARKET_PRICING_SELLER.FOR_MARKET(storeId, marketId));
}
export function apiSetMarketPrice(storeId: string, marketId: string, body: { productId: string; variantId?: string | null; fixedPrice: number; compareAtPrice?: number | null }) {
  return client.put<never, ApiResponse<unknown>>(ENDPOINTS.MARKET_PRICING_SELLER.SET(storeId, marketId), body);
}
export function apiRemoveMarketPrice(storeId: string, marketId: string, priceId: string) {
  return client.delete<never, { success: boolean; message?: string }>(ENDPOINTS.MARKET_PRICING_SELLER.REMOVE(storeId, marketId, priceId));
}

/** Languages with no bundled UI text get their buttons/labels translated the first time they are asked for; asking right
 *  after a market is saved means buyers find them ready. Best effort: a failure here changes nothing for the seller. */
export function apiWarmUiLocales(languages: string[]): void {
  const bundled = new Set(['en', 'ur', 'ar', 'fr', 'de', 'es', 'it', 'pt', 'nl', 'tr', 'hi', 'fa', 'id', 'ru', 'zh', 'ja', 'ko', 'ms', 'pl', 'sv', 'th', 'vi']);
  languages.filter(l => l && !bundled.has(l)).forEach(l => { void client.get(`/api/public/ui-locale/${l}`).catch(() => undefined); });
}
