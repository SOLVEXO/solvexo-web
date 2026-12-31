import { Suspense, lazy } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { NEW_THEME_REGISTRY, DEFAULT_THEME_ID, type StorefrontRouteKey } from './registry';

// Fallback pages for features a theme has no page of its own for: loaded only when that address is opened.
const DefaultMembershipsPage = lazy(() => import('./DefaultMembershipsPage').then(m => ({ default: m.DefaultMembershipsPage })));
const DefaultLicensesPage = lazy(() => import('./DefaultLicensesPage').then(m => ({ default: m.DefaultLicensesPage })));
const DefaultTicketsPage = lazy(() => import('./DefaultTicketsPage').then(m => ({ default: m.DefaultTicketsPage })));
const DefaultLearnPage = lazy(() => import('./DefaultLearnPage').then(m => ({ default: m.DefaultLearnPage })));
const DefaultLibraryPage = lazy(() => import('./DefaultLibraryPage').then(m => ({ default: m.DefaultLibraryPage })));
const DefaultBookingsPage = lazy(() => import('./DefaultBookingsPage').then(m => ({ default: m.DefaultBookingsPage })));
const DefaultWholesalePage = lazy(() => import('./DefaultWholesalePage').then(m => ({ default: m.DefaultWholesalePage })));
const DefaultSubscriptionsPage = lazy(() => import('./DefaultSubscriptionsPage').then(m => ({ default: m.DefaultSubscriptionsPage })));
const DefaultCodConfirmPage = lazy(() => import('./DefaultCodConfirmPage').then(m => ({ default: m.DefaultCodConfirmPage })));
const DefaultMessagingPrefsPage = lazy(() => import('./DefaultMessagingPrefsPage').then(m => ({ default: m.DefaultMessagingPrefsPage })));
const DefaultBrandsPage = lazy(() => import('./DefaultBrandsPage').then(m => ({ default: m.DefaultBrandsPage })));

/** Dispatches a storefront route to whichever independent theme is active
 *  on this store. The legacy 12-theme shared-engine rendering path has been
 *  removed (see `_legacy-theme-backup/` for the archived code) — every
 *  store now renders through a real `NEW_THEME_REGISTRY` entry, falling
 *  back to `DEFAULT_THEME_ID` (Maison) for a store whose `themeDefinitionId`
 *  doesn't match any registered theme (e.g. one still pointed at an old,
 *  now-deleted theme id) rather than crashing. */
export function ThemedRoute({ routeKey }: { routeKey: StorefrontRouteKey }) {
  const { theme } = useStorefront();
  const themeId = theme?.themeDefinitionId;
  const impl = (themeId && NEW_THEME_REGISTRY[themeId]) || NEW_THEME_REGISTRY[DEFAULT_THEME_ID];
  // Every registered theme is expected to implement all 14 keys (see
  // `registry.ts`) — this only guards against a future theme that's
  // mid-build and hasn't reached this route yet, rather than a runtime crash.
  const Page = impl.pages[routeKey] ?? NEW_THEME_REGISTRY[DEFAULT_THEME_ID].pages[routeKey] ?? (routeKey === 'library' ? DefaultLibraryPage : routeKey === 'bookings' ? DefaultBookingsPage : routeKey === 'memberships' ? DefaultMembershipsPage : routeKey === 'licenses' ? DefaultLicensesPage : routeKey === 'tickets' ? DefaultTicketsPage : routeKey === 'learn' ? DefaultLearnPage : routeKey === 'wholesale' ? DefaultWholesalePage : routeKey === 'subscriptions' ? DefaultSubscriptionsPage : routeKey === 'codConfirm' ? DefaultCodConfirmPage : routeKey === 'messagingPrefs' ? DefaultMessagingPrefsPage : routeKey === 'brands' ? DefaultBrandsPage : undefined);
  if (!Page) return null;
  // Pages opened less often are loaded on demand; the theme's own header/footer stay on screen while they arrive.
  return <Suspense fallback={<div style={{ minHeight: '60vh' }} aria-busy="true" />}><Page /></Suspense>;
}
