import type { GiftRecipientDraft } from './giftRecipientDraft';
// Client-side cart for a logged-out shopper — lets Add to Cart work without
// requiring login (only Checkout does). Merged into the real server cart the
// moment the guest logs in (see CartContext's 'solvexo:auth-login' listener),
// then cleared — this storage is never the source of truth once a session exists.
const GUEST_CART_KEY = 'solvexo_guest_cart';

export interface GuestCartItem {
  productId:        string;
  productVariantId: string;
  quantity:         number;
  type?:             'physical' | 'digital';
  /** "Name your price" products: the amount the shopper chose (store currency). */
  customAmount?:     number;
  giftRecipient?:    GiftRecipientDraft;
}

export function getGuestCartItems(): GuestCartItem[] {
  try { return JSON.parse(localStorage.getItem(GUEST_CART_KEY) ?? '[]'); }
  catch { return []; }
}

function saveGuestCartItems(items: GuestCartItem[]): void {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function addGuestCartItem(
  productId: string,
  productVariantId: string,
  type?: 'physical' | 'digital',
  quantity = 1,
  customAmount?: number,
  giftRecipient?: GiftRecipientDraft,
): GuestCartItem[] {
  const items = getGuestCartItems();
  const existing = items.find(i => i.productVariantId === productVariantId);
  if (existing && customAmount !== undefined) {
    // A name-your-price product is one unit: adding it again only changes the amount.
    existing.customAmount = customAmount;
  } else if (existing) {
    existing.quantity = Math.min(999, existing.quantity + quantity);
  } else {
    items.push({ productId, productVariantId, quantity: Math.min(999, quantity), type, ...(customAmount !== undefined ? { customAmount } : {}), ...(giftRecipient ? { giftRecipient } : {}) });
  }
  saveGuestCartItems(items);
  return items;
}

export function setGuestCartItemQuantity(productVariantId: string, quantity: number): GuestCartItem[] {
  const items = getGuestCartItems().map(item =>
    item.productVariantId === productVariantId ? { ...item, quantity } : item,
  );
  saveGuestCartItems(items);
  return items;
}

export function updateGuestCartQty(productVariantId: string, action: 'increase' | 'decrease'): GuestCartItem[] {
  const items = getGuestCartItems().map(item => {
    if (item.productVariantId !== productVariantId) return item;
    const quantity = action === 'increase' ? item.quantity + 1 : Math.max(1, item.quantity - 1);
    return { ...item, quantity };
  });
  saveGuestCartItems(items);
  return items;
}

export function removeGuestCartItem(productVariantId: string): GuestCartItem[] {
  const items = getGuestCartItems().filter(i => i.productVariantId !== productVariantId);
  saveGuestCartItems(items);
  return items;
}

export function clearGuestCart(): void {
  localStorage.removeItem(GUEST_CART_KEY);
}
