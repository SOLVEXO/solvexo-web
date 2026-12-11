import { isGuestUser, startAndSaveGuestSession, TokenStorage } from '@/api/services/auth';
import { getCurrentStorefrontStoreId, getStorefrontGuestCheckout } from '@/utils/currentStorefront';

let inFlight: Promise<boolean> | null = null;

/** True when the visitor has no session and the current store allows guest checkout. */
export function canStartGuestSession(): boolean {
  return !TokenStorage.isLoggedIn() && getStorefrontGuestCheckout() && !!getCurrentStorefrontStoreId();
}

/** A REAL account session (not a guest-checkout one). */
export function hasRealAccount(): boolean {
  return TokenStorage.isLoggedIn() && !isGuestUser();
}

/**
 * Makes sure there is some session for cart/checkout actions: resolves true when one exists (or was just started
 * as a guest session), false when the store requires accounts / the call failed (caller falls back to login).
 */
export function ensureGuestSession(): Promise<boolean> {
  return ensureGuestSessionResult().then(r => r === 'ok');
}

/** Like `ensureGuestSession` but tells WHY there is no session: 'required' = the store needs a real account
 *  (login is the right answer), 'failed' = guest checkout is allowed but starting it failed (network/server:
 *  retry, do not send the buyer to login). */
export function ensureGuestSessionResult(): Promise<'ok' | 'required' | 'failed'> {
  if (TokenStorage.isLoggedIn()) return Promise.resolve('ok');
  if (!canStartGuestSession()) return Promise.resolve('required');
  if (!inFlight) {
    inFlight = startAndSaveGuestSession(getCurrentStorefrontStoreId()!)
      .then(() => true)
      .catch(() => false)
      .finally(() => { inFlight = null; });
  }
  return inFlight.then(ok => (ok ? 'ok' : 'failed'));
}
