import type { GiftRecipientDraft } from '@/utils/giftRecipientDraft';
import client from '../client';
import { ENDPOINTS } from '../endpoints';
import { analyticsSessionFields } from '@/utils/storefrontAnalytics';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CartItem {
  productId:        string;
  productVariantId: string;
  name:             string;
  image?:           string[];
  images?:          string[];
  unitPrice?:       number;
  price?:           number;
  /** Display-only snapshot of the owning store's currency at add-to-cart
   *  time — the authoritative conversion only happens at checkout creation. */
  currency?:        string | null;
  quantity:         number;
  /** Chosen variant options (e.g. Size: M); empty for single-variant products. */
  options?:         { name: string; value: string }[];
  itemTotal?:       number;
  type?:            'physical' | 'digital';
  /** The product's seller-set order quantity rules (missing = none). */
  orderMinQuantity?:  number | null;
  orderMaxQuantity?:  number | null;
  orderQuantityStep?: number | null;
  /** The product was archived, set to draft or deleted after it was added. */
  unavailable?: boolean;
  /** Wholesale buyers: the price is their company price. `b2bError` = why this line breaks a wholesale rule (not available to the company, quantity rule). */
  b2bPriced?: boolean;
  b2bError?: string | null;
  isBundle?: boolean;
  /** "Name your price" product: the seller's minimum (store currency). The line's unitPrice is the buyer's chosen amount. */
  payWhatYouWant?: { enabled: boolean; minPrice: number } | null;
  /** Set when a quantity offer priced this line (server-side). */
  quantityOffer?: { label: string; qty: number; listUnitPrice: number } | null;
  /** Pre-order notice (only while the variant is out of stock and pre-order is on). */
  preorder?: { label: string; expectedDate: string | null; message: string | null; remaining: number | null; soldOut: boolean } | null;
}

export interface Cart {
  _id?:       string;
  userId:     string;
  storeId?:   string;
  items:      CartItem[];
  totalItems: number;
  totalPrice: number;
  status?:    string;
  /** The store's automatic discount, estimated by the server with the checkout's own rules (amount in `currency`). Absent for guest carts. */
  autoDiscount?: { amount: number; name: string; currency: string | null } | null;
}

interface CartResponse   { message: string; data: Cart }
interface ItemResponse   { message: string; data: CartItem | CartItem[] }
interface ClearResponse  { message: string; data: [] }

// ── API ───────────────────────────────────────────────────────────────────────

// A logged-in buyer's cart is scoped per store (each store's subdomain is
// its own isolated shopping session) — every call now carries the storeId
// of the store currently being shopped on.

export function apiAddToCart(productId: string, productVariantId: string, storeId: string, quantity = 1, customAmount?: number, giftRecipient?: GiftRecipientDraft) {
  // analyticsSessionId: lets the server mark this visit 'added to cart' in the store's conversion funnel.
  return client.post<never, CartResponse>(ENDPOINTS.CART.ADD, { productId, productVariantId, storeId, quantity, ...(customAmount !== undefined ? { customAmount } : {}), ...(giftRecipient ? { giftRecipient } : {}), ...analyticsSessionFields(storeId) });
}

export function apiGetCart(storeId: string) {
  return client.get<never, CartResponse>(ENDPOINTS.CART.GET, { params: { storeId, ...analyticsSessionFields(storeId) } });
}

export function apiUpdateCartQuantity(
  productId: string,
  productVariantId: string,
  action: 'increase' | 'decrease',
  storeId: string,
) {
  return client.post<never, ItemResponse>(ENDPOINTS.CART.UPDATE_QUANTITY, {
    productId, productVariantId, action, storeId,
  });
}

export function apiSetCartQuantity(productId: string, productVariantId: string, quantity: number, storeId: string) {
  return client.post<never, ItemResponse>(ENDPOINTS.CART.UPDATE_QUANTITY, {
    productId, productVariantId, quantity, storeId,
  });
}

export function apiRemoveCartItem(productId: string, productVariantId: string, storeId: string) {
  return client.post<never, ItemResponse>(ENDPOINTS.CART.REMOVE_ITEM, {
    productId, productVariantId, storeId,
  });
}

export function apiClearCart(cartId: string, storeId: string) {
  return client.post<never, ClearResponse>(ENDPOINTS.CART.CLEAR, { cartId, storeId });
}
