import client from '../client';
import { countryFromPathname } from '@/utils/countryPrefix';
import { ENDPOINTS } from '../endpoints';
import { setAuthCookie, getAuthCookie, deleteAuthCookie, clearAuthCookie } from '@/utils/authCookie';
import { getStoreSlugFromHost, isCustomDomainCandidate } from '@/utils/storefrontUrl';

// ─────────────────────────────────────────────────────────────────────────────
// TOKEN STORAGE — cookie-backed (domain-wide: `.solvexo.store`/`localhost`),
// NOT localStorage. A seller storefront lives on its own subdomain
// (`hello.solvexo.store`), and localStorage is locked to one exact origin —
// a token saved on the main domain would be invisible there, logging every
// buyer out the moment they land on a store. A cookie scoped to the shared
// root domain fixes that; the public API here is unchanged so every existing
// call site (`TokenStorage.isLoggedIn()` etc., all over the app) keeps
// working synchronously with zero changes. See `utils/authCookie.ts`.
// ─────────────────────────────────────────────────────────────────────────────
// The real, previously-missing fix: cookie scope must be decided by WHICH
// HOSTNAME a login is actually happening on, never by what a payload
// happens to contain. Every real login path used to compute its own ad-hoc
// `storeId ? 'host' : 'shared'` guess (or, for `useSocialLogin`, no scope
// logic at all — always 'shared') — correct for the one flow each was
// written for, but genuinely wrong the moment a SELLER (or admin) logs in
// on the apex domain: that session always got the domain-wide 'shared'
// cookie, which — being domain-wide — is JS-readable on the seller's OWN
// store's subdomain too. The real, reported symptom: a seller opening their
// own storefront appeared already logged in there as if they were a
// buyer (reading their own seller session cookie), and logging out from
// THAT storefront cleared the shared cookie their apex seller session also
// depended on, silently logging them out of Solvexo entirely. Basing scope
// on the current hostname instead fixes every call site at once — an apex
// (seller/admin) login now genuinely never sets a cookie subdomains can
// read, and a storefront (buyer) login stays exactly as isolated as before.
// Every session cookie is now HOST-ONLY (`setAuthCookie` never writes a
// domain-wide cookie any more), so apex seller/admin sessions are never
// readable on a store subdomain. Legacy `.solvexo.store` cookies from older
// builds are removed on the apex only (`deleteAuthCookie(..., 'shared')` is a
// no-op on storefront hosts, so a buyer login/logout can never delete the
// seller's apex session).
/** Reads the `permissions` claim of a staff JWT (display/nav only — the server verifies the signature). */
function permissionsFromToken(token: string | null | undefined): string[] | null {
  try {
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Array.isArray(payload.permissions) ? payload.permissions : null;
  } catch { return null; }
}
/** Admin-team claims of an admin JWT (display/nav only). A token without `teamAdmin` is the owner / a Super Admin. */
function adminClaimsFromToken(token: string | null | undefined): { teamAdmin: boolean; permissions: string[]; readOnly: boolean } | null {
  try {
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return { teamAdmin: payload.teamAdmin === true, permissions: Array.isArray(payload.permissions) ? payload.permissions : [], readOnly: payload.readOnly === true };
  } catch { return null; }
}

export const TokenStorage = {
  save(accessToken: string, refreshToken: string) {
    deleteAuthCookie('accessToken', 'shared');
    deleteAuthCookie('refreshToken', 'shared');
    setAuthCookie('accessToken',  accessToken);
    setAuthCookie('refreshToken', refreshToken);
    // Every real login path (LoginPage, AuthGateModal, social login, OTP
    // verify) funnels through this one function — firing here, rather than
    // duplicating a "just logged in" signal at each call site, is what lets
    // CartContext merge a guest's local cart into the account the instant
    // any of them succeeds.
    window.dispatchEvent(new Event('solvexo:auth-login'));
  },
  saveUser(user: object) {
    deleteAuthCookie('user', 'shared');
    setAuthCookie('user', JSON.stringify(user));
    // Remember which store a staff member signs in to, so an expired/closed session sends them back to THEIR login page (never the owner's).
    try {
      const u = user as { role?: string; storeId?: string };
      if (u.role === 'staff' && u.storeId) window.localStorage.setItem('solvexo:staff-store', u.storeId);
      else window.localStorage.removeItem('solvexo:staff-store');
    } catch { /* storage unavailable */ }
  },
  // Clears this host's cookies; on the apex also any legacy domain-wide copy.
  clear() {
    clearAuthCookie('accessToken');
    clearAuthCookie('refreshToken');
    clearAuthCookie('user');
    sessionStorage.removeItem('authCtx');
  },
  getToken()     { return getAuthCookie('accessToken'); },
  getRefresh()   { return getAuthCookie('refreshToken'); },
  getUser<T = Record<string, unknown>>(): T | null {
    const u = getAuthCookie('user');
    if (!u) return null;
    const parsed = JSON.parse(u) as Record<string, unknown>;
    // A staff session's permissions live in its token (that is what the backend
    // enforces) — mirror them so the nav/UI gates match, even for a session whose
    // cookie was saved without them.
    if (parsed?.role === 'staff' && !Array.isArray(parsed.permissions)) {
      const perms = permissionsFromToken(getAuthCookie('accessToken'));
      if (perms) parsed.permissions = perms;
    }
    if (parsed?.role === 'admin') {
      const c = adminClaimsFromToken(getAuthCookie('accessToken'));
      if (c?.teamAdmin) { parsed.teamAdmin = true; parsed.permissions = c.permissions; parsed.readOnly = c.readOnly; }
    }
    return parsed as T;
  },
  isLoggedIn()   { return !!getAuthCookie('accessToken'); },
};

// One-time migration on the apex: a session created by an older build lives in
// a domain-wide `.solvexo.store` cookie (still readable on every store
// subdomain). Re-save it host-only and drop the domain-wide copy. Storefront
// hosts skip it (they can't delete the shared cookie anyway).
(function migrateLegacySharedCookies() {
  try {
    if (getStoreSlugFromHost() || isCustomDomainCandidate()) return;
    (['accessToken', 'refreshToken', 'user'] as const).forEach(name => {
      const value = getAuthCookie(name);
      if (value === null) return;
      deleteAuthCookie(name, 'shared');
      setAuthCookie(name, value);
    });
  } catch { /* cookies unavailable */ }
})();

// ─────────────────────────────────────────────────────────────────────────────
// ROLE-BASED REDIRECT
// ─────────────────────────────────────────────────────────────────────────────
// 'staff' is a real, store-scoped identity (see StaffMember/PermissionsGuard
// on the backend) — a separate login from the seller's own, always pinned
// to exactly one store, gated on that store's assigned permissions.
export type AppRole = 'user' | 'seller' | 'admin' | 'staff';

export function getRoleRedirect(role: AppRole): string {
  switch (role) {
    case 'admin':  return '/admin';
    // Every real seller call site branches to resolveSellerDestinationRemote()
    // instead of this (there's no single fixed seller landing page any more —
    // it depends on which store, if any, the seller owns) — this is just the
    // last-resort fallback if one ever doesn't.
    case 'seller': return '/seller/stores';
    default:
      // A buyer on a store's own subdomain/custom domain belongs on that
      // store's own account page — `/marketplace` doesn't even exist in the
      // storefront route tree (see `router/index.tsx`'s `storefrontRouter`).
      if (getStoreSlugFromHost() || isCustomDomainCandidate()) return '/account';
      // Apex domain, "user"/buyer: `/marketplace` (and the whole apex-domain
      // Account/Cart/Checkout flow it belonged to) was removed outright from
      // `router/index.tsx` — every real buyer shops a store's own themed
      // subdomain now (the branch above), which already has its own real
      // account/cart/checkout. This default is a last-resort safety net for
      // a pre-existing buyer account logging in from the apex domain (new
      // buyer signup there is already hidden by LoginPage's own
      // `SELLER_ONLY_LOGIN = true`), not a real product flow any more, so it
      // falls back to the public homepage rather than a deleted route.
      return '/';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LAST-ROLE PREFERENCE — persisted role toggle default (localStorage, so it
// survives across sessions on the same device). Not an identity check —
// backend account lookup is still scoped per-role regardless — this only
// saves a returning seller/buyer from having to re-select their role on
// LoginPage every time (it used to always default to "Buyer", so a seller
// forgetting to flip it got a misleading "Invalid email or password").
// ─────────────────────────────────────────────────────────────────────────────
const LAST_ROLE_KEY = 'solvexo_last_role';
export const LastRolePreference = {
  get(): AppRole {
    const stored = localStorage.getItem(LAST_ROLE_KEY);
    return stored === 'seller' || stored === 'admin' ? stored : 'user';
  },
  set(role: AppRole) {
    try { localStorage.setItem(LAST_ROLE_KEY, role); } catch { /* storage unavailable */ }
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// REMEMBERED ACCOUNT — Shopify/Google-style "Continue as X" chooser data.
// Deliberately localStorage, NOT the cookie-backed TokenStorage above: this
// must survive `TokenStorage.clear()` on logout (useLogout never touches
// localStorage), since the whole point is recognizing "you've used this
// account on this device before" even after signing out — it is never read
// as proof of identity, only as a UX shortcut that pre-fills LoginPage /
// offers a one-click "that's me" card on RegisterPage before falling back to
// a normal fresh sign-up.
// ─────────────────────────────────────────────────────────────────────────────
const REMEMBERED_ACCOUNT_KEY = 'solvexo_remembered_account';
export interface RememberedAccountData {
  name:  string;
  email: string;
  role:  AppRole;
  image: string | null;
  /** How this device last actually signed in — a Google-only account has no
   *  password set at all, so LoginPage's account-picker must offer "Continue
   *  with Google" instead of a password field for it. Optional so an
   *  already-stored value from before this field existed still renders (just
   *  falls back to the password-field path, the previous universal behavior). */
  authMethod?: 'password' | 'google';
}
export const RememberedAccount = {
  get(): RememberedAccountData | null {
    try {
      const raw = localStorage.getItem(REMEMBERED_ACCOUNT_KEY);
      return raw ? (JSON.parse(raw) as RememberedAccountData) : null;
    } catch {
      return null;
    }
  },
  set(account: RememberedAccountData) {
    try { localStorage.setItem(REMEMBERED_ACCOUNT_KEY, JSON.stringify(account)); } catch { /* storage unavailable */ }
  },
  clear() {
    try { localStorage.removeItem(REMEMBERED_ACCOUNT_KEY); } catch { /* storage unavailable */ }
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// AUTH CONTEXT  (sessionStorage — survives between pages, clears on tab close)
// ─────────────────────────────────────────────────────────────────────────────
export interface AuthCtx {
  email:   string;
  role:    AppRole;
  userId?: string;
  flow?:   'register' | 'forgot';
  /** Carried from register through to verify-otp so the OTP check resolves
   *  against the SAME store-scoped account that was just created — see
   *  User.storeId. Omitted = the legacy apex-wide account. */
  storeId?: string;
  /** Set once the forgot-password OTP step passes its own client-side format
   *  check, so NewPasswordPage can submit it together with the new password
   *  without asking the user to re-type it — the backend's reset-password
   *  endpoint only accepts otp+newPassword in one call, there is no separate
   *  "just verify the code" endpoint for this flow (unlike registration). */
  otp?:    string;
}

export const AuthContext = {
  set(data: AuthCtx) {
    sessionStorage.setItem('authCtx', JSON.stringify(data));
  },
  get(): AuthCtx | null {
    const s = sessionStorage.getItem('authCtx');
    return s ? (JSON.parse(s) as AuthCtx) : null;
  },
  clear() { sessionStorage.removeItem('authCtx'); },
};

// ─────────────────────────────────────────────────────────────────────────────
// API TYPES
// ─────────────────────────────────────────────────────────────────────────────
interface ApiResponse<T> {
  success: boolean;
  message: string;
  data:    T;
}

export interface RegisterPayload {
  name:     string;
  email:    string;
  password: string;
  phone:    string;
  address:  string;
  role:     AppRole;
  /** Set only when registering through a specific store's own storefront —
   *  see User.storeId. Omitted = the legacy apex-wide buyer account. */
  storeId?: string;
  // Phase 9 — Merchant Acquisition Tracking. Only meaningful for a seller
  // signup — see getSellerAcquisitionFields() (sellerAcquisitionAttribution.ts),
  // read back from the UTM/referrer snapshot captured at app load and sent
  // here so the backend can persist it once on the new Seller document.
  acquisitionSource?: string;
  acquisitionMedium?: string;
  acquisitionCampaign?: string;
  acquisitionLandingPage?: string;
  /** Sales Ops partner referral code (?partner=CODE on the link they arrived through). */
  partnerCode?: string;
}
interface RegisterData { userId: string; otp?: string }

export interface LoginPayload {
  email:    string;
  password: string;
  role:     AppRole;
  /** Must match the storeId the account was actually registered under. */
  storeId?: string;
}
interface LoginUser   { id: string; name: string; email: string; role: AppRole; image: string | null; isGuest?: boolean }
interface AuthTokens  { accessToken: string; refreshToken: string }
interface LoginData   { user: LoginUser; token: AuthTokens; twoFactor?: { usedRecoveryCode: boolean; recoveryCodesLeft: number } }
/** An admin with two-factor on gets this from the password step instead of a session. */
export interface TwoFactorChallenge { twoFactorRequired: true; challengeToken: string }
export const isTwoFactorChallenge = (d: unknown): d is TwoFactorChallenge => !!d && (d as TwoFactorChallenge).twoFactorRequired === true;
interface GuestSessionData { user: Omit<LoginUser, 'email'> & { email: string | null }; token: AuthTokens }

export interface VerifyOtpPayload { email: string; role: AppRole; otp: string; storeId?: string }
interface VerifyOtpUser { id: string; name: string; email: string; phone: string; address: string }
interface VerifyOtpData { user: VerifyOtpUser; token: AuthTokens }

export interface ForgotPayload  { email: string; role: AppRole; storeId?: string }
interface ForgotData            { userId: string; otp?: string }

export interface ResetPayload   { email: string; role: AppRole; otp: string; newPassword: string; storeId?: string }

export interface VerifyResetOtpPayload { email: string; role: AppRole; otp: string; storeId?: string }

// ─────────────────────────────────────────────────────────────────────────────
// AUTH API FUNCTIONS  (all use Axios client → base URL from .env)
// ─────────────────────────────────────────────────────────────────────────────

/** POST /auth/register — sends OTP to email */
export function apiRegister(payload: RegisterPayload) {
  return client.post<never, ApiResponse<RegisterData>>(ENDPOINTS.AUTH.REGISTER, payload);
}

/** POST /auth/login — returns user + tokens */
export function apiLogin(payload: LoginPayload) {
  return client.post<never, ApiResponse<LoginData>>(ENDPOINTS.AUTH.LOGIN, payload);
}

/** POST /auth/admin/2fa/verify — second admin sign-in step: authenticator or recovery code */
export function apiVerifyAdminTwoFactor(challengeToken: string, code: string) {
  return client.post<never, ApiResponse<LoginData>>(ENDPOINTS.ADMIN_TWO_FACTOR.VERIFY_LOGIN, { challengeToken, code });
}

/** POST /auth/seller/2fa/verify — second seller sign-in step */
export function apiVerifySellerTwoFactor(challengeToken: string, code: string) {
  return client.post<never, ApiResponse<LoginData>>(ENDPOINTS.MEMBER_TWO_FACTOR.SELLER_VERIFY_LOGIN, { challengeToken, code });
}

/** True when the stored session is a password-less guest-checkout session. */
export function isGuestUser(): boolean {
  try {
    return TokenStorage.isLoggedIn() && TokenStorage.getUser<{ isGuest?: boolean }>()?.isGuest === true;
  } catch { return false; }
}

/** POST /auth/guest — password-less guest session for one store (403 when the store requires accounts). */
export function apiStartGuestSession(storeId: string) {
  return client.post<never, ApiResponse<GuestSessionData>>(ENDPOINTS.AUTH.GUEST, { storeId });
}

export interface GuestContactPayload { email: string; name?: string }

/** PATCH /auth/guest/contact — the email a guest checks out with (guest token only). */
export function apiSetGuestContact(payload: GuestContactPayload) {
  return client.patch<never, ApiResponse<unknown>>(ENDPOINTS.AUTH.GUEST_CONTACT, payload);
}

/** Starts a guest session and saves it exactly like a normal login (host-scoped
 *  cookies on a storefront; fires `solvexo:auth-login` so the local cart merges). */
export async function startAndSaveGuestSession(storeId: string): Promise<void> {
  const res = await apiStartGuestSession(storeId);
  const { token, user } = res.data;
  TokenStorage.saveUser({ ...user, isGuest: true });
  TokenStorage.save(token.accessToken, token.refreshToken);
}

/** POST /auth/verifyOtp — verifies OTP after register, returns tokens */
export function apiVerifyOtp(payload: VerifyOtpPayload) {
  return client.post<never, ApiResponse<VerifyOtpData>>(ENDPOINTS.AUTH.VERIFY_OTP, payload);
}

/** POST /auth/forgot-password — sends OTP for password reset */
export function apiForgotPassword(payload: ForgotPayload) {
  return client.post<never, ApiResponse<ForgotData>>(ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
}

/** POST /auth/reset-password — verifies OTP + changes password in ONE call */
export function apiResetPassword(payload: ResetPayload) {
  return client.post<never, ApiResponse<Record<string, never>>>(ENDPOINTS.AUTH.RESET_PASSWORD, payload);
}

/** POST /auth/verify-reset-otp — read-only check of a forgot-password OTP, so the
 *  OTP-entry screen can reject a wrong/expired code immediately instead of only
 *  finding out after the user has typed a new password on the next screen. Never
 *  marks the code used — the eventual apiResetPassword call still validates it. */
export function apiVerifyResetOtp(payload: VerifyResetOtpPayload) {
  return client.post<never, ApiResponse<Record<string, never>>>(ENDPOINTS.AUTH.VERIFY_RESET_OTP, payload);
}

/** POST /auth/logout — invalidates the current access token's Redis session server-side */
export function apiLogout() {
  // The refresh token goes along so the server can refuse it from now on.
  return client.post<never, ApiResponse<Record<string, never>>>(ENDPOINTS.AUTH.LOGOUT, { refreshToken: getAuthCookie('refreshToken') ?? undefined });
}

/** POST /auth/logout-all — ends every session of this account, on every device (this one too) */
export function apiLogoutAll() {
  return client.post<never, ApiResponse<Record<string, never>>>(ENDPOINTS.AUTH.LOGOUT_ALL, {});
}

/** GET /auth/detect-country — real IP-based country guess (ISO-3166 alpha-2), used to auto-select the Register form's phone dial code. Also returns `imageUrl` — a real, LIVE, country-specific background photo for the shared auth-screen panel (`AuthSplitLayout`), resolved server-side per request via the Unsplash Random Photo API keyed off the visitor's actual country name + the current screen (see `AuthVisualService` on the backend) — not a lookup into a small pre-curated region list. The optional `context` param (`register`/`login`/`onboarding`/`forgot_password`/`otp`/`new_password`) is folded into that search query, so the same visitor sees a different, country-appropriate photo depending on which auth screen they're on. `country` is null when it can't be resolved (local dev, unrecognized IP); `imageUrl` still resolves to a real, loadable photo in that case (a curated fallback) — callers must fail open on `country` but can always trust `imageUrl`. `region` is a legacy field, kept only for backward compatibility with the earlier curated-region-only version of this endpoint — don't build new logic on it. `attribution` (photographer name + Unsplash profile link) is only present when `imageUrl` came from a live Unsplash lookup — render it small/dismissable when present, per Unsplash's API attribution requirement; it's `null` for a curated fallback photo. */
export type AuthPageContext =
  | 'register' | 'login' | 'onboarding' | 'forgot_password' | 'otp' | 'new_password'
  | 'onboarding_store' | 'onboarding_seller_type' | 'onboarding_products';
/** Seller kind picked in onboarding — steers the photo on the "What will you sell?" step. */
export type AuthVisualTopic = 'creator' | 'educator' | 'retailer' | 'brand_business' | 'freelancer' | 'mix';
export interface DetectCountryData {
  country: string | null;
  region: string;
  imageUrl: string;
  attribution: { name: string; profileUrl: string } | null;
}
export function apiDetectCountry(context?: AuthPageContext, topic?: AuthVisualTopic) {
  const params = new URLSearchParams();
  // A country in the URL (`/pk/register`) wins over the IP guess.
  const urlCountry = countryFromPathname(window.location.pathname);
  if (urlCountry) params.set('country', urlCountry.toUpperCase());
  if (context) params.set('context', context);
  if (topic) params.set('topic', topic);
  const q = params.toString();
  const qs = q ? `?${q}` : '';
  return client.get<never, ApiResponse<DetectCountryData>>(`${ENDPOINTS.AUTH.DETECT_COUNTRY}${qs}`);
}

/** GET /auth/getprofile — returns logged-in user's profile */
export interface ProfileData {
  _id:          string;
  name:         string;
  email:        string;
  phone:        string;
  address:      string;
  isVerified:   boolean;
  profileImage: string | null;
  status:       string;
  role:         AppRole;
  /** Staff sessions only — their one store, role name and current permissions. */
  storeId?:        string;
  storeName?:      string | null;
  staffRoleName?:  string | null;
  permissions?:    string[];
  /** Explicit buyer currency choice — null until the buyer picks one, in
   *  which case it's the cross-device source of truth for checkout/display
   *  currency (see CurrencyPreferenceContext). Real, dynamic currency code —
   *  not a fixed literal union (see the Markets architecture). */
  currencyPreference: string | null;
  createdAt:    string;
  updatedAt:    string;
  /** Seller only — set the moment ANY of this seller's stores has ever
   *  started a platform-plan trial (see SellerPlatformSubscriptionsService.
   *  ensureDefaultSubscription: one trial per seller, not per store). Not
   *  present on the buyer/admin profile shape, so always optional here.
   *  null/undefined = trial still available for a new store; a timestamp =
   *  already used, so a NEW store will start locked on a paid plan instead
   *  of trialing — the onboarding screens read this to avoid promising a
   *  free trial that store won't actually get. */
  platformTrialUsedAt?: string | null;
}

export function apiGetProfile() {
  return client.get<never, ApiResponse<ProfileData>>(ENDPOINTS.AUTH.GET_PROFILE);
}

/** POST /auth/edit-profile — updates the logged-in user's profile */
export interface EditProfilePayload {
  name?:    string;
  phone?:  string;
  address?: string;
  profileImage?: string;
  currencyPreference?: string;
}

export function apiEditProfile(payload: EditProfilePayload) {
  return client.patch<never, ApiResponse<ProfileData>>(ENDPOINTS.AUTH.EDIT_PROFILE, payload);
}

/** POST /auth/resend-otp — resends OTP to email during signup/forgot-password flow */
export interface ResendOtpPayload { email: string; role: AppRole; storeId?: string }
interface ResendOtpData { userId: string; otp?: string }

export function apiResendOtp(payload: ResendOtpPayload) {
  return client.post<never, ApiResponse<ResendOtpData>>(ENDPOINTS.AUTH.RESEND_OTP, payload);
}

/** POST /auth/social-login — signs in user using social credentials */
export interface SocialLoginPayload {
  authProvider: 'google' | 'facebook' | 'apple';
  socialId:     string;
  userName?:    string;
  name?:        string;
  email:        string;
  image?:       string;
  fcmToken?:    string;
  token?:       string;
  /** Which collection this should resolve against — defaults to 'user' on the backend if omitted. */
  role?:        AppRole;
  /** Same store-scoping as RegisterPayload/LoginPayload.storeId — backend-
   *  contract-complete; no storefront social-login UI exists yet to send it. */
  storeId?:     string;
}

export function apiSocialLogin(payload: SocialLoginPayload) {
  return client.post<never, ApiResponse<LoginData>>(ENDPOINTS.AUTH.SOCIAL_LOGIN, payload);
}

/** POST /auth/social/exchange — swaps the one-time `social_code` a store's own Google/Facebook sign-in
 *  redirects back with for the real tokens (so tokens never travel in a URL). */
export function apiExchangeSocialCode(code: string) {
  return client.post<never, ApiResponse<LoginData>>(ENDPOINTS.CUSTOMER_SOCIAL_LOGIN.EXCHANGE, { code });
}

