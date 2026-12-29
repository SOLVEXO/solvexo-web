import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { getGiftRecipientDraft, validRecipientEmail } from '@/utils/giftRecipientDraft';
import {
  apiGetCart, apiAddToCart, apiUpdateCartQuantity, apiSetCartQuantity, apiRemoveCartItem, apiClearCart,
  type Cart, type CartItem,
} from '@/api/services/cart';
import { apiGetProductById, type MarketplaceProduct, type ProductVariant } from '@/api/services/marketplace';
import { TokenStorage } from '@/api/services/auth';
import { trackStorefrontCartActive } from '@/utils/storefrontAnalytics';
import {
  getGuestCartItems, addGuestCartItem, updateGuestCartQty, setGuestCartItemQuantity, removeGuestCartItem, clearGuestCart,
} from '@/utils/guestCart';
import { useToast } from '@/contexts/ToastContext';
import { trackPixelEvent, type PixelEventParams } from '@/utils/trackingPixels';

/** The AddToCart event for one line: what was added, what it cost and in which currency (so ad platforms can value the event). */
function addToCartPixelParams(productId: string, quantity: number, line?: { name?: string; unitPrice?: number | null; currency?: string | null }, variantId?: string): PixelEventParams {
  const price = typeof line?.unitPrice === 'number' ? line.unitPrice : undefined;
  return {
    value: price !== undefined ? Math.round(price * quantity * 100) / 100 : undefined,
    currency: line?.currency ?? undefined,
    contentIds: [productId],
    items: [{ id: productId, variantId, name: line?.name, price, quantity }],
    numItems: quantity,
  };
}
import { ts } from '@/utils/tStatic';

// ── localStorage: variantId → type map ────────────────────────────────────────
const TYPES_KEY = 'solvexo_cart_types';

function getStoredTypes(): Record<string, 'physical' | 'digital'> {
  try { return JSON.parse(localStorage.getItem(TYPES_KEY) ?? '{}'); }
  catch { return {}; }
}

function storeType(variantId: string, type: 'physical' | 'digital') {
  const map = getStoredTypes();
  map[variantId] = type;
  localStorage.setItem(TYPES_KEY, JSON.stringify(map));
}

function removeType(variantId: string) {
  const map = getStoredTypes();
  delete map[variantId];
  localStorage.setItem(TYPES_KEY, JSON.stringify(map));
}

function clearTypes() {
  localStorage.removeItem(TYPES_KEY);
}

function mergeTypes(cart: Cart): Cart {
  const stored = getStoredTypes();
  return {
    ...cart,
    items: (cart.items ?? []).map(item => ({
      ...item,
      type: item.type ?? stored[item.productVariantId],
    })),
  };
}

// ── Guest cart: product details kept on this device ──────────────────────────
// Without this every page load re-fetched each product (an API round trip, 0.5-1.5 s on a slow network) before the cart
// could show anything. The copy is shown at once and refreshed in the background, so prices never stay stale for long
// (the server recomputes every price at checkout anyway).
const GCP_KEY = 'sx:gcp:v1';
const GCP_MAX_AGE = 60 * 60_000;
const GCP_FRESH = 2 * 60_000;
const GCP_MAX_ITEMS = 40;
type CachedProduct = { product: MarketplaceProduct; variants: ProductVariant[]; at: number };

function readPersistedProducts(): Map<string, CachedProduct> {
  const out = new Map<string, CachedProduct>();
  try {
    const raw = JSON.parse(localStorage.getItem(GCP_KEY) || '{}') as Record<string, CachedProduct>;
    const now = Date.now();
    for (const [id, v] of Object.entries(raw)) {
      if (v && typeof v.at === 'number' && now - v.at < GCP_MAX_AGE && v.product && Array.isArray(v.variants)) out.set(id, v);
    }
  } catch { /* unreadable: start empty */ }
  return out;
}

function persistProducts(map: Map<string, CachedProduct>) {
  try {
    const newest = [...map.entries()].sort((a, b) => b[1].at - a[1].at).slice(0, GCP_MAX_ITEMS);
    const slim: Record<string, CachedProduct> = {};
    for (const [id, v] of newest) {
      const p = v.product as unknown as Record<string, unknown>;
      slim[id] = {
        at: v.at,
        product: {
          _id: p._id, name: p.name, images: p.images,
          orderMinQuantity: p.orderMinQuantity, orderMaxQuantity: p.orderMaxQuantity, orderQuantityStep: p.orderQuantityStep,
          payWhatYouWant: p.payWhatYouWant,
        } as unknown as MarketplaceProduct,
        variants: v.variants.map(x => ({ _id: x._id, price: x.price, currency: x.currency, options: x.options }) as unknown as ProductVariant),
      };
    }
    localStorage.setItem(GCP_KEY, JSON.stringify(slim));
  } catch { /* storage full or blocked: the cart still works, it just refetches */ }
}

// ── Context ───────────────────────────────────────────────────────────────────

interface CartContextValue {
  cart:          Cart | null;
  cartCount:     number;
  loading:       boolean;
  adding:        string | null;
  error:         string | null;
  clearError:    () => void;
  addToCart:     (productId: string, productVariantId: string, type?: 'physical' | 'digital', quantity?: number, customAmount?: number) => Promise<boolean>;
  updateQty:     (productId: string, productVariantId: string, action: 'increase' | 'decrease') => Promise<boolean>;
  setQty:        (productId: string, productVariantId: string, quantity: number) => Promise<boolean>;
  removeItem:    (productId: string, productVariantId: string) => Promise<boolean>;
  /** `silent: true` skips the success/error toast — for an automatic clear
   *  (checkout success, gateway return) rather than the buyer explicitly
   *  clicking "Clear cart". */
  clearCart:     (opts?: { silent?: boolean }) => Promise<void>;
  refetch:       () => void;
}

const CartCtx = createContext<CartContextValue | null>(null);

function syncCart(storeId: string, setCart: (c: Cart) => void) {
  apiGetCart(storeId).then(res => setCart(mergeTypes(res.data))).catch(() => {});
}

// `storeId` scopes the server-side cart to one store — pass the current
// storefront's `store.storeId` (via `useStorefront()`) when mounting this
// provider inside a store's subdomain. Nesting a second `<CartProvider
// storeId={...}>` inside `StorefrontLayout` (below where the store is
// resolved) shadows the app-wide instance mounted in `main.tsx` for every
// consumer under it — see `StorefrontLayout.tsx`.
export function CartProvider({ storeId, sample, children }: { storeId?: string; sample?: Cart; children: ReactNode }) {
  const toast = useToast();
  const [cart,    setCart]    = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [adding,  setAdding]  = useState<string | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const clearError = useCallback(() => setError(null), []);

  // Guest-only: caches each product's fetched detail (name/image/variants)
  // by id, so re-rendering the guest cart after a quantity bump doesn't
  // re-fetch products already fetched this session.
  const productCacheRef = useRef<Map<string, CachedProduct>>(new Map());
  const cacheHydrated = useRef(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  // Builds the same `Cart` shape the server returns, from the guest's
  // localStorage items — the rest of the app (BuyerNavbar's badge, CartPage,
  // CheckoutPage) reads `cart`/`cartCount` the same way regardless of which
  // source it came from.
  const refreshGuestCartDisplay = useCallback(async () => {
    const guestItems = getGuestCartItems();
    if (guestItems.length === 0) { if (!TokenStorage.isLoggedIn()) setCart(null); return; }
    if (storeId) trackStorefrontCartActive(storeId);
    if (!cacheHydrated.current) {
      cacheHydrated.current = true;
      for (const [id, v] of readPersistedProducts()) if (!productCacheRef.current.has(id)) productCacheRef.current.set(id, v);
    }

    const uniqueProductIds = Array.from(new Set(guestItems.map(i => i.productId)));
    const now = Date.now();
    const missing = uniqueProductIds.filter(pid => !productCacheRef.current.has(pid));
    const stale = uniqueProductIds.filter(pid => { const c = productCacheRef.current.get(pid); return !!c && now - c.at > GCP_FRESH; });
    const fetchOne = async (pid: string) => {
      try {
        const res = await apiGetProductById(pid);
        productCacheRef.current.set(pid, { product: res.data.product, variants: res.data.variants, at: Date.now() });
      } catch {
        // Left uncached (or keeps its older copy) — an item with no copy is dropped from the display below
        // (e.g. the product was removed/unpublished since it was added).
      }
    };

    // Something is already known about every item: paint it now, refresh the stale ones afterwards.
    if (missing.length === 0) {
      if (stale.length) {
        void Promise.all(stale.map(fetchOne)).then(() => { persistProducts(productCacheRef.current); void refreshRef.current(); });
      }
    } else {
      setLoading(true);
      await Promise.all(missing.map(fetchOne));
      persistProducts(productCacheRef.current);
    }

    const items: CartItem[] = [];
    for (const gi of guestItems) {
      const cached = productCacheRef.current.get(gi.productId);
      const variant = cached?.variants.find(v => v._id === gi.productVariantId);
      if (!cached || !variant) continue;
      // "Name your price": the shopper's own amount, never under the seller's minimum (the server checks it again at checkout)
      const pw = (cached.product as { payWhatYouWant?: { enabled?: boolean; minPrice?: number } }).payWhatYouWant;
      const unitPrice = pw?.enabled && gi.customAmount !== undefined ? Math.max(gi.customAmount, pw.minPrice ?? 0) : variant.price;
      items.push({
        productId:        gi.productId,
        productVariantId: gi.productVariantId,
        name:             cached.product.name,
        image:            cached.product.images,
        images:           cached.product.images,
        unitPrice,
        price:            unitPrice,
        currency:         variant.currency,
        quantity:         gi.quantity,
        options:          gi.giftRecipient ? [...(variant.options ?? []), { name: 'Gift for', value: gi.giftRecipient.recipientEmail }] : variant.options ?? [],
        itemTotal:        unitPrice * gi.quantity,
        type:             gi.type,
        orderMinQuantity:  cached.product.orderMinQuantity,
        orderMaxQuantity:  cached.product.orderMaxQuantity,
        orderQuantityStep: cached.product.orderQuantityStep,
      });
    }
    // A session started while the product lookups above were in flight (guest checkout / login): the real
    // server cart is the truth now, so a stale local snapshot must not overwrite it.
    if (TokenStorage.isLoggedIn()) { setLoading(false); return; }
    const totalItems = items.reduce((s, i) => s + i.quantity, 0);
    const totalPrice = items.reduce((s, i) => s + (i.itemTotal ?? 0), 0);
    setCart({ userId: 'guest', items, totalItems, totalPrice });
    setLoading(false);
  }, [storeId]);
  useEffect(() => { refreshRef.current = refreshGuestCartDisplay; }, [refreshGuestCartDisplay]);

  const fetchCart = useCallback(() => {
    if (!TokenStorage.isLoggedIn()) { refreshGuestCartDisplay(); return; }
    // No `storeId` means this provider isn't mounted on a store's subdomain
    // (the legacy, now-disconnected apex marketplace cart/checkout pages) —
    // there's no server-side cart to scope to, so just show nothing rather
    // than firing a request the backend will reject.
    if (!storeId) { setCart(null); return; }
    setLoading(true);
    apiGetCart(storeId)
      .then(res => setCart(mergeTypes(res.data)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshGuestCartDisplay, storeId]);

  // Loading the cart when the store/login state changes is a sync with the server (the loading flag is set inside).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchCart(); }, [fetchCart]);

  // Merges a guest's local cart into their real server cart the instant they
  // log in (any surface — full-page LoginPage, the inline AuthGateModal,
  // social login, OTP verify — all dispatch this same event from
  // TokenStorage.save()). Runs sequentially per item, not in parallel,
  // so concurrent add/increase calls never race on the same server cart doc.
  useEffect(() => {
    const onLogin = async () => {
      if (!storeId) { fetchCart(); return; }
      const guestItems = getGuestCartItems();
      if (guestItems.length > 0) {
        setLoading(true);
        for (const item of guestItems) {
          try {
            await apiAddToCart(item.productId, item.productVariantId, storeId, item.quantity, item.customAmount, item.giftRecipient);
          } catch {
            // The whole quantity was refused (e.g. not enough stock): keep as many as the store accepts.
            try {
              await apiAddToCart(item.productId, item.productVariantId, storeId, 1, item.customAmount, item.giftRecipient);
              for (let i = 1; i < item.quantity; i++) {
                await apiUpdateCartQuantity(item.productId, item.productVariantId, 'increase', storeId);
              }
            } catch {
              // No longer available — skip it rather than blocking the rest of the merge.
            }
          }
        }
        clearGuestCart();
      }
      fetchCart();
    };
    window.addEventListener('solvexo:auth-login', onLogin);
    return () => window.removeEventListener('solvexo:auth-login', onLogin);
  }, [fetchCart, storeId]);

  const cartCount = cart?.items?.reduce((s, i) => s + i.quantity, 0) ?? 0;

  const addToCart = useCallback(async (
    productId: string,
    productVariantId: string,
    type?: 'physical' | 'digital',
    quantity = 1,
    customAmount?: number,
  ) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) return false;
    if (customAmount !== undefined && (!Number.isFinite(customAmount) || customAmount <= 0)) return false;
    // "Send as a gift" typed on the product page.
    const gift = getGiftRecipientDraft(productId);
    if (gift && !validRecipientEmail(gift.recipientEmail)) {
      toast.error(gift.recipientEmail ? ts('pg.enter_a_valid_email_address', 'Enter a valid email address.') : ts('pg.enter_the_recipient_s_email', "Enter the recipient's email."));
      return false;
    }
    if (type) storeType(productVariantId, type);
    setError(null);
    setAdding(productVariantId);

    if (!TokenStorage.isLoggedIn()) {
      addGuestCartItem(productId, productVariantId, type, quantity, customAmount, gift);
      // The product is almost always cached already (the shopper just looked at it), so this is instant; when it is not,
      // the button and the toast no longer wait for the lookup — the cart badge fills in as soon as it arrives.
      const known = productCacheRef.current.has(productId);
      if (known) await refreshGuestCartDisplay(); else void refreshGuestCartDisplay();
      setAdding(null);
      toast.success(ts('pg.added_to_cart', 'Added to cart'));
      const cached = productCacheRef.current.get(productId);
      const variant = cached?.variants.find(v => v._id === productVariantId);
      trackPixelEvent('AddToCart', addToCartPixelParams(productId, quantity, cached && variant ? { name: cached.product.name, unitPrice: variant.price, currency: variant.currency } : undefined, productVariantId));
      return true;
    }

    if (!storeId) { setAdding(null); return false; }

    try {
      const res = await apiAddToCart(productId, productVariantId, storeId, quantity, customAmount, gift);
      setCart(mergeTypes(res.data));
      toast.success(ts('pg.added_to_cart', 'Added to cart'));
      const line = res.data.items?.find(i => i.productVariantId === productVariantId);
      trackPixelEvent('AddToCart', addToCartPixelParams(productId, quantity, line ? { name: line.name, unitPrice: line.unitPrice ?? line.price, currency: line.currency } : undefined, productVariantId));
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add item to cart.';
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setAdding(null);
    }
  }, [refreshGuestCartDisplay, toast, storeId]);

  // Signed-in quantity/remove changes are shown at once (optimistic) and sent to the server one after another per item;
  // the buttons never wait for the round trip. The cart is re-read from the server only when the whole queue is done.
  const queueRef = useRef(new Map<string, Promise<unknown>>());
  const enqueue = useCallback((key: string, job: () => Promise<void>) => {
    const prev = queueRef.current.get(key) ?? Promise.resolve();
    const next: Promise<unknown> = prev.then(job, job).finally(() => {
      if (queueRef.current.get(key) === next) queueRef.current.delete(key);
      if (queueRef.current.size === 0 && storeId) syncCart(storeId, c => setCart(c));
    });
    queueRef.current.set(key, next);
  }, [storeId]);

  const updateQty = useCallback(async (
    productId: string, productVariantId: string, action: 'increase' | 'decrease',
  ) => {
    if (!TokenStorage.isLoggedIn()) {
      updateGuestCartQty(productVariantId, action);
      await refreshGuestCartDisplay();
      return true;
    }

    if (!storeId) return false;

    setCart(prev => {
      if (!prev) return prev;
      const items = (prev.items ?? []).map(item => {
        if (item.productVariantId !== productVariantId) return item;
        const newQty    = action === 'increase' ? item.quantity + 1 : Math.max(1, item.quantity - 1);
        const unitPrice = item.unitPrice ?? item.price ?? 0;
        return { ...item, quantity: newQty, itemTotal: unitPrice * newQty };
      });
      const totalItems = items.reduce((s, i) => s + i.quantity, 0);
      const totalPrice = items.reduce((s, i) => s + (i.itemTotal ?? 0), 0);
      return { ...prev, items, totalItems, totalPrice };
    });

    setError(null);
    enqueue(productVariantId, async () => {
      try {
        await apiUpdateCartQuantity(productId, productVariantId, action, storeId);
      } catch (err) {
        const message = err instanceof Error ? err.message : ts('pg.failed_to_update_quantity', 'Failed to update quantity.');
        setError(message);
        toast.error(message);
      }
    });
    return true;
  }, [refreshGuestCartDisplay, toast, storeId, enqueue]);

  const setQty = useCallback(async (productId: string, productVariantId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) return false;
    if (!TokenStorage.isLoggedIn()) {
      setGuestCartItemQuantity(productVariantId, quantity);
      await refreshGuestCartDisplay();
      return true;
    }
    if (!storeId) return false;
    setCart(prev => {
      if (!prev) return prev;
      const items = (prev.items ?? []).map(item => item.productVariantId === productVariantId
        ? { ...item, quantity, itemTotal: (item.unitPrice ?? item.price ?? 0) * quantity }
        : item);
      return {
        ...prev, items,
        totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
        totalPrice: items.reduce((sum, item) => sum + (item.itemTotal ?? 0), 0),
      };
    });
    enqueue(productVariantId, async () => {
      try {
        await apiSetCartQuantity(productId, productVariantId, quantity, storeId);
      } catch (err) {
        const message = err instanceof Error ? err.message : ts('pg.failed_to_set_cart_quantity', 'Failed to set cart quantity.');
        setError(message);
        toast.error(message);
      }
    });
    return true;
  }, [refreshGuestCartDisplay, storeId, toast, enqueue]);

  const removeItem = useCallback(async (productId: string, productVariantId: string) => {
    removeType(productVariantId);

    if (!TokenStorage.isLoggedIn()) {
      removeGuestCartItem(productVariantId);
      await refreshGuestCartDisplay();
      toast.success(ts('pg.removed_from_cart', 'Removed from cart'));
      return true;
    }

    if (!storeId) return false;

    setCart(prev => {
      if (!prev) return prev;
      const items      = (prev.items ?? []).filter(i => i.productVariantId !== productVariantId);
      const totalItems = items.reduce((s, i) => s + i.quantity, 0);
      const totalPrice = items.reduce((s, i) => s + (i.itemTotal ?? (i.unitPrice ?? i.price ?? 0) * i.quantity), 0);
      return { ...prev, items, totalItems, totalPrice };
    });

    setError(null);
    toast.success(ts('pg.removed_from_cart', 'Removed from cart'));
    enqueue(productVariantId, async () => {
      try {
        await apiRemoveCartItem(productId, productVariantId, storeId);
      } catch (err) {
        const message = err instanceof Error ? err.message : ts('pg.failed_to_remove_item', 'Failed to remove item.');
        setError(message);
        toast.error(message);
      }
    });
    return true;
  }, [refreshGuestCartDisplay, toast, storeId, enqueue]);

  const clearCart = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent ?? false;
    if (!TokenStorage.isLoggedIn()) {
      clearGuestCart();
      clearTypes();
      setCart(null);
      if (!silent) toast.success(ts('pg.cart_cleared', 'Cart cleared'));
      return;
    }
    // Was `!cart?._id` — the backend's getCart response never included `_id`
    // (fixed separately), so this guard always fired on a real account: every
    // page mount re-fetches the cart, silently overwriting any `_id` a
    // previous addToCart response had set, before this ever ran. That made
    // every post-order `clearCart()` call (checkout success, gateway return)
    // a no-op — the header badge stayed stale until something else
    // refetched the cart. `storeId` alone is enough to clear; the backend
    // route doesn't even read the cart id (see cart.controller.ts clear-cart).
    if (!storeId) return;
    clearTypes();
    setCart(null);
    setError(null);
    try {
      await apiClearCart(cart?._id ?? '', storeId);
      if (!silent) toast.success(ts('pg.cart_cleared', 'Cart cleared'));
    } catch (err) {
      const message = err instanceof Error ? err.message : ts('pg.failed_to_clear_cart', 'Failed to clear cart.');
      setError(message);
      if (!silent) toast.error(message);
      syncCart(storeId, c => setCart(c));
    }
  }, [cart, toast, storeId]);

  const noop = useCallback(async () => true, []);
  const value = useMemo<CartContextValue>(() => sample ? ({
    // Customize editor: a sample cart so the cart/checkout pages show real lines. Nothing is read or written.
    cart: sample, cartCount: sample.totalItems, loading: false, adding: null, error: null, clearError: () => {}, addToCart: noop, updateQty: noop, setQty: noop, removeItem: noop, clearCart: async () => {}, refetch: () => {},
  }) : ({
    cart, cartCount, loading, adding, error, clearError, addToCart, updateQty, setQty, removeItem, clearCart, refetch: fetchCart,
  }), [sample, noop, cart, cartCount, loading, adding, error, clearError, addToCart, updateQty, setQty, removeItem, clearCart, fetchCart]);

  return (
    <CartCtx.Provider value={value}>
      {children}
    </CartCtx.Provider>
  );
}

// The provider and its hook live together by design (one import for consumers).
// eslint-disable-next-line react-refresh/only-export-components
export function useCartContext() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error('useCartContext must be used inside CartProvider');
  return ctx;
}

export type { CartItem, Cart };
