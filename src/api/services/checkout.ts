import client from '../client';
import { ENDPOINTS } from '../endpoints';
import { getCheckoutAttributionFields } from '@/utils/promotionAttribution';
import { getAffiliateRef } from '@/utils/affiliateAttribution';
import type { VariantOption } from './product';
import { analyticsSessionFields } from '@/utils/storefrontAnalytics';
import { getCurrentStorefrontStoreId, getStorefrontLocaleInfo } from '@/utils/currentStorefront';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CheckoutItem {
  productId:    string;
  variantId:    string;
  sellerId:     string;
  sellerName?:  string | null;
  sellerVerified?: boolean;
  storeId:      string;
  type:         string;
  name:         string;
  image:        string | null;
  sku:          string;
  options:      VariantOption[];
  licenseType:  string | null;
  quantity:     number;
  /** Denominated in this field, NOT `Checkout.currency` — this item's owning
   *  seller's Store.baseCurrency at the moment it was added (see the
   *  backend schema's own doc comment on CheckoutItem.currency). A page
   *  showing `price`/`totalPrice` must convert via this, same as a cart item. */
  currency?:    string | null;
  price:        number;
  totalPrice:   number;
  originalPrice?:          number | null;
  subscriberDiscountUSD?:  number;
  couponDiscountUSD?:      number;
  campaignId?:             string | null;
  campaignDiscountUSD?:    number;
  /** Automatic (no-code) discount taken off this line, same unit as `totalPrice`. */
  autoDiscountUSD?:        number;
}

export interface Checkout {
  _id:               string;
  /** The buyer's note to the seller (Shopify cart note). */
  customerNote?:     string;
  billingAddress?:   BillingAddress | null;
  /** Part of totalAmount; percent is set when one of the store's options was picked. */
  tipAmount?:        number;
  tipPercent?:       number | null;
  customFields?:     Record<string, string>;
  userId:            string;
  addressId:         string;
  currency:          string;
  items:             CheckoutItem[];
  shippingZoneId:    string | null;
  paymentType:       string | null;
  paymentMethodId:   string | null;
  subtotal:          number;
  shippingFee:       number;
  taxAmount:         number;
  couponCode?:       string | null;
  /** Every applied discount code (`couponCode` is their joined label). */
  couponCodes?:      string[];
  couponDiscountUSD?: number;
  giftCardCode?:       string | null;
  giftCardDiscountUSD?: number;
  storeCreditApplied?: boolean;
  storeCreditDiscountTotalUSD?: number;
  campaignDiscountTotalUSD?: number;
  /** Sum of the automatic (no-code) discounts already taken off `subtotal`, in the checkout currency. */
  autoDiscountTotalUSD?: number;
  totalAmount:       number;
  status:            string;
  expiredAt:         string;
  isDelete:          boolean;
  createdAt:         string;
  updatedAt:         string;
  /** Set for approved wholesale (B2B) buyers: company, PO number and payment terms. Null/absent = retail. */
  b2b?:              { companyName: string; poNumber: string | null; paymentTerms: { type: 'due_on_order' | 'net' | 'due_on_fulfilment'; netDays?: number | null } | null } | null;
}

export interface CheckoutSummary {
  subtotal:    number;
  shippingFee: number;
  taxAmount:   number;
  /** Tax already inside the prices (tax-inclusive store) — shown as "Including $X in taxes", never added. */
  includedTaxAmount?: number;
  totalAmount: number;
  campaignDiscountUSD?: number;
  autoDiscountUSD?: number;
  /** International physical cart: show "duties and import taxes may be charged on delivery". */
  internationalDutiesNotice?: boolean;
  /** Only meaningful for a mixed physical+digital cart — see `allowedPaymentMethods`'s 'split' option. */
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
}

export interface AppliedCampaign {
  campaignId: string;
  name:       string;
  storeId:    string;
  discountUSD: number;
}

export interface ApplyCouponPayload { checkoutId: string; code: string }

export interface ApplyCouponData {
  /** Sent when the change also re-priced delivery (a free-shipping code added or removed). */
  shippingFee?: number;
  taxAmount?: number;
  freeShipping?: boolean;
  checkoutId: string;
  couponCode: string;
  couponCodes?: string[];
  /** Codes that were taken off because they can't be combined with the new one. */
  replaced?: string[];
  couponDiscountUSD: number;
  totalAmount: number;
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
}

interface ApplyCouponResponse { success: boolean; message: string; data: ApplyCouponData }

export interface RemoveCouponData {
  /** Present when other codes stay after removing one of them. */
  couponCode?: string | null;
  couponCodes?: string[];
  couponDiscountUSD?: number;
  /** Sent when the change also re-priced delivery (a free-shipping code added or removed). */
  shippingFee?: number;
  taxAmount?: number;
  checkoutId: string;
  totalAmount: number;
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
}
interface RemoveCouponResponse { success: boolean; message: string; data: RemoveCouponData }

export interface ApplyGiftCardPayload { checkoutId: string; code: string }

export interface ApplyGiftCardData {
  checkoutId: string;
  giftCardCode: string;
  giftCardDiscountUSD: number;
  remainingBalance: number;
  totalAmount: number;
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
}

interface ApplyGiftCardResponse { success: boolean; message: string; data: ApplyGiftCardData }

export interface RemoveGiftCardData {
  /** Present when one of several cards was removed and the rest stay. */
  giftCardCode?: string | null;
  giftCardDiscountUSD?: number;
  couponCode?: string | null;
  couponCodes?: string[];
  couponDiscountUSD?: number;
  /** Sent when the change also re-priced delivery (a free-shipping code added or removed). */
  shippingFee?: number;
  taxAmount?: number;
  checkoutId: string;
  totalAmount: number;
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
}
interface RemoveGiftCardResponse { success: boolean; message: string; data: RemoveGiftCardData }

export interface ApplyStoreCreditData {
  checkoutId: string;
  storeCreditApplied: boolean;
  storeCreditDiscountUSD: number;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
}
interface StoreCreditResponse { success: boolean; message: string; data: ApplyStoreCreditData }

export interface ShippingSelectionPayload { profileId: string | null; shippingZoneId: string }

export interface CreateCheckoutPayload {
  addressId?:      string;
  shippingZoneId?: string;
  /** One picked rate per shipping-profile delivery group (only sent when the cart has several groups). */
  selections?:     ShippingSelectionPayload[];
  // Cart is now store-scoped — required so the backend knows which of the
  // buyer's (possibly several, one-per-store) carts to check out from.
  storeId?:        string;
  /** "Buy it now": check out only these cart lines (the rest stay in the cart). */
  items?:          { productId: string; variantId: string }[];
}

// Same key CurrencyPreferenceContext writes to — read directly here rather
// than threading the value through every apiCreateCheckout call site.
// Server-validated regardless (see CheckoutService.resolveCheckoutCurrency);
// omitting/tampering with this just falls back to the buyer's saved account
// preference or the platform default, it's never trusted blindly.
const CURRENCY_STORAGE_KEY = 'solvexo_currency_preference';
function getCurrencyPreference(): string | undefined {
  const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
  return saved && /^[A-Z]{3}$/.test(saved) ? saved : undefined;
}

interface CreateCheckoutResponse {
  success: boolean;
  message: string;
  data: {
    checkout:               Checkout;
    allowedPaymentMethods:  string[];
    summary:                CheckoutSummary;
    appliedCampaigns:       AppliedCampaign[];
  };
}

export interface AddShippingPayload {
  checkoutId:     string;
  /** Exactly one of `shippingZoneId` (the store's own flat per-zone rate)
   *  or `liveRateId` (a real live carrier rate — see the Shippo
   *  integration) must be set, never both. */
  shippingZoneId?: string;
  liveRateId?:     string;
  /** One picked rate per delivery group; use instead of `shippingZoneId` when the cart has several groups. */
  selections?:     ShippingSelectionPayload[];
}

export interface AddShippingData {
  checkoutId:    string;
  shippingZoneId: string | null;
  liveShippingRateId?: string | null;
  shippingFee:   number;
  /** Tax after shipping was added (includes tax on shipping when the store taxes shipping). */
  taxAmount?:    number;
  includedTaxAmount?: number;
  fulfillmentMethod?: 'ship' | 'pickup';
  pickupLocation?: { name: string | null; address: string | null; instructions: string | null } | null;
  subtotal:      number;
  totalAmount:   number;
  digitalSubtotal?:  number;
  physicalSubtotal?: number;
  internationalDutiesNotice?: boolean;
}

interface AddShippingResponse {
  success: boolean;
  message: string;
  data:    AddShippingData;
}

interface DeleteCheckoutResponse {
  success: boolean;
  message: string;
}

// ── API ───────────────────────────────────────────────────────────────────────

export function apiCreateCheckout(payload: CreateCheckoutPayload) {
  // Forwards a click-attribution token (if the buyer arrived via a promoted
  // banner within the last 48h) so promotion analytics can attribute the
  // resulting order — every checkout-creation call site benefits automatically.
  // Also forwards the buyer's currency preference the same way, so every
  // call site gets multi-currency checkout without individually wiring it.
  return client.post<never, CreateCheckoutResponse>(ENDPOINTS.CHECKOUT.CREATE, {
    ...payload,
    ...getCheckoutAttributionFields(),
    // The visit this checkout starts in (store conversion funnel) — the server marks it converted on order.
    ...analyticsSessionFields(getCurrentStorefrontStoreId()),
    attributedAffiliateCode: getAffiliateRef(),
    currencyPreference: getCurrencyPreference(),
    // Resolved market country (ISO2) + active language, stamped on the checkout/order by the server.
    ...getStorefrontLocaleInfo(),
  });
}

export function apiAddShippingToCheckout(payload: AddShippingPayload) {
  return client.post<never, AddShippingResponse>(
    ENDPOINTS.CHECKOUT.ADD_SHIPPING_ZONE_IN_CHECKOUT,
    payload,
  );
}

export function apiDeleteCheckout(checkoutId: string) {
  return client.delete<never, DeleteCheckoutResponse>(
    `${ENDPOINTS.CHECKOUT.DELETE_CHECKOUT}/${checkoutId}`,
  );
}

export function apiApplyCoupon(payload: ApplyCouponPayload) {
  return client.post<never, ApplyCouponResponse>(ENDPOINTS.CHECKOUT.APPLY_COUPON, payload);
}

export function apiRemoveCoupon(checkoutId: string, code?: string) {
  return client.delete<never, RemoveCouponResponse>(ENDPOINTS.CHECKOUT.REMOVE_COUPON(checkoutId), code ? { params: { code } } : undefined);
}

export function apiApplyGiftCard(payload: ApplyGiftCardPayload) {
  return client.post<never, ApplyGiftCardResponse>(ENDPOINTS.CHECKOUT.APPLY_GIFT_CARD, payload);
}

export function apiRemoveGiftCard(checkoutId: string, code?: string) {
  return client.delete<never, RemoveGiftCardResponse>(ENDPOINTS.CHECKOUT.REMOVE_GIFT_CARD(checkoutId), code ? { params: { code } } : undefined);
}

/** Saves the buyer's note to the seller on the open checkout (copied onto the order when it is placed). */
export interface WhatsAppUpdatesChoice { available: boolean; enabled: boolean }

export function apiGetWhatsAppUpdates(checkoutId: string) {
  return client.get<never, { success: boolean; data: WhatsAppUpdatesChoice }>(`${ENDPOINTS.CHECKOUT.WHATSAPP_UPDATES}/${checkoutId}`);
}

export function apiSetWhatsAppUpdates(checkoutId: string, enabled: boolean) {
  return client.post<never, { success: boolean; data: WhatsAppUpdatesChoice }>(ENDPOINTS.CHECKOUT.WHATSAPP_UPDATES, { checkoutId, enabled });
}

export function apiSetCheckoutNote(checkoutId: string, note: string) {
  return client.post<never, { success: boolean; data: { customerNote: string } }>(ENDPOINTS.CHECKOUT.CUSTOMER_NOTE, { checkoutId, note });
}

export interface BillingAddress {
  recipientName: string; phoneNumber: string; addressLine1: string; addressLine2: string | null;
  city: string; state: string; zipCode: string; country: string;
}

export function apiSetCheckoutTip(checkoutId: string, tip: { percent: number } | { amount: number }) {
  return client.post<never, { success: boolean; data: { tipAmount: number; tipPercent: number | null; totalAmount: number } }>(ENDPOINTS.CHECKOUT.TIP, { checkoutId, ...tip });
}

/** A billing address that differs from the delivery one; `null` = same as delivery. */
export function apiSetBillingAddress(checkoutId: string, billingAddress: BillingAddress | null) {
  return client.post<never, { success: boolean; data: { billingAddress: BillingAddress | null } }>(ENDPOINTS.CHECKOUT.BILLING_ADDRESS, { checkoutId, billingAddress });
}

/** Saves the buyer's answers to the seller's extra checkout questions. */
export function apiSetCheckoutCustomFields(checkoutId: string, values: Record<string, string>) {
  return client.post<never, { success: boolean; data: { customFields: Record<string, string> } }>(ENDPOINTS.CHECKOUT.CUSTOM_FIELDS, { checkoutId, values });
}

export function apiApplyStoreCredit(checkoutId: string) {
  return client.post<never, StoreCreditResponse>(ENDPOINTS.CHECKOUT.APPLY_STORE_CREDIT, { checkoutId });
}

export function apiRemoveStoreCredit(checkoutId: string) {
  return client.delete<never, StoreCreditResponse>(ENDPOINTS.CHECKOUT.REMOVE_STORE_CREDIT(checkoutId));
}
