import {
  createContext, useContext, useEffect, useState, useCallback, useMemo, useRef, type ReactNode,
} from 'react';
import {
  apiGetWishlist, apiAddToWishlist, apiRemoveFromWishlist, apiGetWishlistItem, apiClearWishlist,
  type WishlistListItem,
} from '@/api/services/wishlist';
import { TokenStorage } from '@/api/services/auth';
import { useAuthGate } from '@/contexts/AuthGateContext';
import { useToast } from '@/contexts/ToastContext';
import { ts } from '@/utils/tStatic';

export interface WishlistContextValue {
  wishlistItems:      WishlistListItem[];
  wishlistCount:      number;
  loading:            boolean;
  wishlisting:        string | null;   // variantId currently being toggled
  isWishlisted:       (productId: string, variantId: string) => boolean;
  addToWishlist:      (productId: string, variantId: string) => Promise<void>;
  removeFromWishlist: (productId: string, variantId: string) => Promise<void>;
  toggleWishlist:     (productId: string, variantId: string) => Promise<void>;
  clearWishlist:      () => Promise<void>;
  clearing:           boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function useWishlistContext() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlistContext must be used inside WishlistProvider');
  return ctx;
}

function wKey(productId: string, variantId: string) {
  return `${productId}::${variantId}`;
}

// `storeId` scopes the server-side wishlist to one store — same pattern as
// `CartProvider`. The app-wide instance mounted in `main.tsx` has no
// `storeId` (seller/admin dashboards, and the apex marketplace, have no
// single store in scope) and simply never fetches — a second
// `<WishlistProvider storeId={...}>` nested inside `StorefrontLayout` shadows
// it for every consumer under a store's storefront. Without this, every
// logged-in page load anywhere in the app called `GET /cart/get-wishlist`
// with no `storeId`, which the backend now hard-requires — a real,
// previously-silent 400 on every page (swallowed by the `.catch(() => {})`
// below, so it never surfaced as a visible error, just a wasted request and
// a wishlist that could never actually populate).
export function WishlistProvider({ storeId, children }: { storeId?: string; children: ReactNode }) {
  const { requireAuth } = useAuthGate();
  const toast = useToast();
  const [wishlistItems, setWishlistItems] = useState<WishlistListItem[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [wishlisting,   setWishlisting]   = useState<string | null>(null);
  const [clearing,      setClearing]      = useState(false);
  const [wishlistedKeys, setWishlistedKeys] = useState(() => new Set<string>());

  // Maps "productId::variantId" → wishlistId (needed for removal)
  const idMap = useRef(new Map<string, string>());
  // Keys with an add/remove request in flight. A second tap or a click that reaches the heart AND its parent card would
  // otherwise run the call twice (two requests, two toasts).
  const inFlight = useRef(new Set<string>());

  // Signing in on the same page (pop-up) does not remount this provider, so ask for the list again.
  const [authTick, setAuthTick] = useState(0);
  useEffect(() => {
    const onLogin = () => setAuthTick(n => n + 1);
    window.addEventListener('solvexo:auth-login', onLogin);
    return () => window.removeEventListener('solvexo:auth-login', onLogin);
  }, []);

  // Initial fetch — silently skip if not authenticated, or if this provider
  // isn't scoped to a store (the app-wide instance in `main.tsx`).
  useEffect(() => {
    if (!TokenStorage.isLoggedIn() || !storeId) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    apiGetWishlist(storeId)
      .then(res => {
        if (cancelled) return;
        const items = res.data ?? [];
        setWishlistItems(items);
        const keys = new Set<string>();
        items.forEach(item => {
          (item.variants ?? []).forEach(v => keys.add(wKey(item.product._id, v._id)));
        });
        setWishlistedKeys(keys);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId, authTick]);

  const isWishlisted = useCallback(
    (productId: string, variantId: string) => wishlistedKeys.has(wKey(productId, variantId)),
    [wishlistedKeys],
  );

  const addToWishlist = useCallback(async (productId: string, variantId: string) => {
    // Same guard as CartContext.addToCart — a guest tapping the wishlist
    // heart never reaches apiAddToWishlist, so the 401 that would otherwise
    // hard-redirect to /login never fires; requireAuth re-runs this call
    // once they sign in via the prompt.
    requireAuth(async () => {
      if (!storeId) return;
      const k = wKey(productId, variantId);
      if (inFlight.current.has(k)) return;
      inFlight.current.add(k);
      setWishlisting(variantId);
      // Optimistic
      setWishlistedKeys(prev => new Set(prev).add(k));
      try {
        const res = await apiAddToWishlist(productId, variantId, storeId);
        idMap.current.set(k, res.data.wishlist._id);
        // The "already in wishlist" branch of this endpoint re-fetches the
        // product/variant by id and can come back null if either was since
        // deleted/unlisted — unlike the initial GET /wishlist list, which
        // already filters those out server-side. Skip pushing a broken item
        // into state rather than crash every consumer that reads
        // item.product.* downstream.
        if (res.data.product && res.data.variant) {
          setWishlistItems(prev => {
            if (prev.some(i => i.product._id === productId)) return prev;
            return [...prev, { product: res.data.product, variants: [res.data.variant] }];
          });
        }
        toast.success(ts('pg.added_to_wishlist', 'Added to wishlist'));
      } catch (err) {
        setWishlistedKeys(prev => { const s = new Set(prev); s.delete(k); return s; });
        toast.error(err instanceof Error ? err.message : ts('pg.failed_to_add_to_wishlist', 'Failed to add to wishlist.'));
      } finally {
        inFlight.current.delete(k);
        setWishlisting(null);
      }
    }, ts('pg.sign_in_to_save_items_to_your_wishlist', 'Sign in to save items to your wishlist.'));
  }, [requireAuth, toast, storeId]);

  const removeFromWishlist = useCallback(async (productId: string, variantId: string) => {
    if (!storeId) return;
    const k = wKey(productId, variantId);
    if (inFlight.current.has(k)) return;
    inFlight.current.add(k);
    setWishlisting(variantId);

    // Snapshot the removed item (and its position) from inside the updater
    // itself, rather than reading the `wishlistItems` state variable in this
    // closure — this callback's deps are `[]`, so that variable can be stale.
    // On failure below, this is what lets rollback restore the *item*, not
    // just the key — a partial rollback (heart shows wishlisted again, but
    // the Wishlist page still doesn't list it) is exactly the desync bug
    // this replaces.
    let removedItem: WishlistListItem | undefined;
    let removedIndex = -1;

    // Optimistic
    setWishlistedKeys(prev => { const s = new Set(prev); s.delete(k); return s; });
    setWishlistItems(prev => {
      const idx = prev.findIndex(i => i.product._id === productId);
      if (idx !== -1) { removedItem = prev[idx]; removedIndex = idx; }
      return prev.filter(i => i.product._id !== productId);
    });

    try {
      let wishlistId = idMap.current.get(k);
      if (!wishlistId) {
        const r = await apiGetWishlistItem(productId, variantId, storeId);
        wishlistId = r.data?.wishlist?._id;
        // Backend found no matching wishlist entry — it's already not
        // wishlisted server-side, so the optimistic removal above was
        // correct; nothing left to do (and nothing to roll back).
        if (!wishlistId) return;
        idMap.current.set(k, wishlistId);
      }
      await apiRemoveFromWishlist(wishlistId, storeId);
      toast.success(ts('pg.removed_from_wishlist', 'Removed from wishlist'));
    } catch (err) {
      // Roll back both pieces of state together, restoring the item as
      // close to its original position as possible.
      setWishlistedKeys(prev => new Set(prev).add(k));
      if (removedItem) {
        const restored = removedItem;
        setWishlistItems(prev => {
          if (prev.some(i => i.product._id === productId)) return prev;
          const next = [...prev];
          next.splice(Math.min(removedIndex, next.length), 0, restored);
          return next;
        });
      }
      toast.error(err instanceof Error ? err.message : ts('pg.failed_to_remove_from_wishlist', 'Failed to remove from wishlist.'));
    } finally {
      inFlight.current.delete(k);
      setWishlisting(null);
    }
  }, [toast, storeId]);

  const toggleWishlist = useCallback(async (productId: string, variantId: string) => {
    if (wishlistedKeys.has(wKey(productId, variantId))) {
      await removeFromWishlist(productId, variantId);
    } else {
      await addToWishlist(productId, variantId);
    }
  }, [wishlistedKeys, addToWishlist, removeFromWishlist]);

  const clearWishlist = useCallback(async () => {
    if (!storeId) return;
    const prevItems = wishlistItems;
    const prevKeys  = wishlistedKeys;
    setClearing(true);
    // Optimistic
    setWishlistItems([]);
    setWishlistedKeys(new Set());
    idMap.current.clear();
    try {
      await apiClearWishlist(storeId);
      toast.success(ts('pg.wishlist_cleared', 'Wishlist cleared'));
    } catch (err) {
      // Rollback
      setWishlistItems(prevItems);
      setWishlistedKeys(prevKeys);
      toast.error(err instanceof Error ? err.message : ts('pg.failed_to_clear_wishlist', 'Failed to clear wishlist.'));
      throw err;
    } finally {
      setClearing(false);
    }
  }, [wishlistItems, wishlistedKeys, toast, storeId]);

  const value = useMemo<WishlistContextValue>(() => ({
    wishlistItems,
    wishlistCount: wishlistItems.length,
    loading,
    wishlisting,
    clearing,
    isWishlisted,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    clearWishlist,
  }), [wishlistItems, loading, wishlisting, clearing, isWishlisted, addToWishlist, removeFromWishlist, toggleWishlist, clearWishlist]);

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}
