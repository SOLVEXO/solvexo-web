import { Suspense, createElement, lazy, type ComponentType, type ReactNode } from 'react';
import type { PublicStoreData } from '@/api/services/store';
import type { CookieBannerProps } from '@/features/storefront/CookieConsentBanner';

// Maison (theme-03-fashion) is the single base theme. A theme is: a manifest, a layout, one page per StorefrontRouteKey, a gate page and the three preview registrations below.
import { FashionBootSkeleton } from './theme-03-fashion/layout/FashionBootSkeleton';
import { TechBootSkeleton } from './theme-04-tech/layout/TechBootSkeleton';
import { SvcBootSkeleton } from './theme-08-service/layout/SvcBootSkeleton';
import { LedupBootSkeleton } from './theme-05-ledup/layout/LedupBootSkeleton';
import { FreshcartBootSkeleton } from './theme-06-freshcart/layout/FreshcartBootSkeleton';
import { GravityBootSkeleton } from './theme-07-gravity/layout/GravityBootSkeleton';
import type { BootSkeletonProps } from './core/bootPalette';
// Every Maison page is loaded on demand like the other themes, so a store on another theme never downloads Maison's code.
const FashionLayout = lazy(() => import('./theme-03-fashion/layout/FashionLayout').then(m => ({ default: m.FashionLayout })));
const FashionHomePage = lazy(() => import('./theme-03-fashion/pages/FashionHomePage').then(m => ({ default: m.FashionHomePage })));
const FashionProductPage = lazy(() => import('./theme-03-fashion/pages/FashionProductPage').then(m => ({ default: m.FashionProductPage })));
const FashionCartPage = lazy(() => import('./theme-03-fashion/pages/FashionCartPage').then(m => ({ default: m.FashionCartPage })));
const FashionCollectionPage = lazy(() => import('./theme-03-fashion/pages/FashionCollectionPage').then(m => ({ default: m.FashionCollectionPage })));
const FashionCollectionsPage = lazy(() => import('./theme-03-fashion/pages/FashionCollectionsPage').then(m => ({ default: m.FashionCollectionsPage })));
const FashionCategoryPage = lazy(() => import('./theme-03-fashion/pages/FashionCategoryPage').then(m => ({ default: m.FashionCategoryPage })));
const FashionSearchPage = lazy(() => import('./theme-03-fashion/pages/FashionSearchPage').then(m => ({ default: m.FashionSearchPage })));
const FashionNotFoundPage = lazy(() => import('./theme-03-fashion/pages/FashionNotFoundPage').then(m => ({ default: m.FashionNotFoundPage })));
const LazyFashionGate = lazy(() => import('./theme-03-fashion/pages/FashionStorefrontGate').then(m => ({ default: m.FashionStorefrontGate })));
const LazyFashionCookie = lazy(() => import('./theme-03-fashion/components/FashionCookieBanner').then(m => ({ default: m.FashionCookieBanner })));
const LazyFashionAuthGate = lazy(() => import('./theme-03-fashion/components/FashionAuthGateModal').then(m => ({ default: m.FashionAuthGateModal })));
const FashionCookieBanner: ComponentType<CookieBannerProps> = props => createElement(Suspense, { fallback: null }, createElement(LazyFashionCookie, props));
const FashionAuthGateModal: ComponentType = () => createElement(Suspense, { fallback: null }, createElement(LazyFashionAuthGate));
const FashionStorefrontGate: NewThemeImpl['GatePage'] = props => createElement(Suspense, { fallback: null }, createElement(LazyFashionGate, props));
const FashionCheckoutPage = lazy(() => import('./theme-03-fashion/pages/FashionCheckoutPage').then(m => ({ default: m.FashionCheckoutPage })));
const FashionCheckoutReturnPage = lazy(() => import('./theme-03-fashion/pages/FashionCheckoutReturnPage').then(m => ({ default: m.FashionCheckoutReturnPage })));
const FashionLoginPage = lazy(() => import('./theme-03-fashion/pages/FashionLoginPage').then(m => ({ default: m.FashionLoginPage })));
const FashionRegisterPage = lazy(() => import('./theme-03-fashion/pages/FashionRegisterPage').then(m => ({ default: m.FashionRegisterPage })));
const FashionVerifyOtpPage = lazy(() => import('./theme-03-fashion/pages/FashionVerifyOtpPage').then(m => ({ default: m.FashionVerifyOtpPage })));
const FashionForgotPasswordPage = lazy(() => import('./theme-03-fashion/pages/FashionForgotPasswordPage').then(m => ({ default: m.FashionForgotPasswordPage })));
const FashionNewPasswordPage = lazy(() => import('./theme-03-fashion/pages/FashionNewPasswordPage').then(m => ({ default: m.FashionNewPasswordPage })));
const FashionAccountPage = lazy(() => import('./theme-03-fashion/pages/FashionAccountPage').then(m => ({ default: m.FashionAccountPage })));
const FashionAddressesPage = lazy(() => import('./theme-03-fashion/pages/FashionAddressesPage').then(m => ({ default: m.FashionAddressesPage })));
const FashionMyReviewsPage = lazy(() => import('./theme-03-fashion/pages/FashionMyReviewsPage').then(m => ({ default: m.FashionMyReviewsPage })));
const FashionOrdersPage = lazy(() => import('./theme-03-fashion/pages/FashionOrdersPage').then(m => ({ default: m.FashionOrdersPage })));
const FashionOrderDetailPage = lazy(() => import('./theme-03-fashion/pages/FashionOrderDetailPage').then(m => ({ default: m.FashionOrderDetailPage })));
const FashionOrderStatusPage = lazy(() => import('./theme-03-fashion/pages/FashionOrderStatusPage').then(m => ({ default: m.FashionOrderStatusPage })));
const FashionReturnsPage = lazy(() => import('./theme-03-fashion/pages/FashionReturnsPage').then(m => ({ default: m.FashionReturnsPage })));
const FashionStoreCreditPage = lazy(() => import('./theme-03-fashion/pages/FashionStoreCreditPage').then(m => ({ default: m.FashionStoreCreditPage })));
const FashionGiftCardsPage = lazy(() => import('./theme-03-fashion/pages/FashionGiftCardsPage').then(m => ({ default: m.FashionGiftCardsPage })));
const FashionGiftCardViewPage = lazy(() => import('./theme-03-fashion/pages/FashionGiftCardViewPage').then(m => ({ default: m.FashionGiftCardViewPage })));
const FashionLoyaltyPage = lazy(() => import('./theme-03-fashion/pages/FashionLoyaltyPage').then(m => ({ default: m.FashionLoyaltyPage })));
const FashionWishlistPage = lazy(() => import('./theme-03-fashion/pages/FashionWishlistPage').then(m => ({ default: m.FashionWishlistPage })));
const FashionNotificationsPage = lazy(() => import('./theme-03-fashion/pages/FashionNotificationsPage').then(m => ({ default: m.FashionNotificationsPage })));
const FashionMessagesPage = lazy(() => import('./theme-03-fashion/pages/FashionMessagesPage').then(m => ({ default: m.FashionMessagesPage })));
const FashionFaqsPage = lazy(() => import('./theme-03-fashion/pages/FashionFaqsPage').then(m => ({ default: m.FashionFaqsPage })));
const FashionBookingsPage = lazy(() => import('./theme-03-fashion/pages/FashionBookingsPage').then(m => ({ default: m.FashionBookingsPage })));
const FashionLibraryPage = lazy(() => import('./theme-03-fashion/pages/FashionDigitalPages').then(m => ({ default: m.FashionLibraryPage })));
const FashionTicketsPage = lazy(() => import('./theme-03-fashion/pages/FashionTicketsPage').then(m => ({ default: m.FashionTicketsPage })));
const FashionMembershipsPage = lazy(() => import('./theme-03-fashion/pages/FashionDigitalPages').then(m => ({ default: m.FashionMembershipsPage })));
const FashionLicensesPage = lazy(() => import('./theme-03-fashion/pages/FashionDigitalPages').then(m => ({ default: m.FashionLicensesPage })));
const FashionLearnPage = lazy(() => import('./theme-03-fashion/pages/FashionDigitalPages').then(m => ({ default: m.FashionLearnPage })));
const FashionBlogIndexPage = lazy(() => import('./theme-03-fashion/pages/FashionBlogIndexPage').then(m => ({ default: m.FashionBlogIndexPage })));
const FashionBlogPostPage = lazy(() => import('./theme-03-fashion/pages/FashionBlogPostPage').then(m => ({ default: m.FashionBlogPostPage })));
const FashionCustomPage = lazy(() => import('./theme-03-fashion/pages/FashionCustomPage').then(m => ({ default: m.FashionCustomPage })));
import './theme-03-fashion/theme.manifest';

// Tech Store (theme-04-tech) is loaded on demand: a Maison store never downloads its code. Its Layout and every page are lazy chunks; its editor registrations (manifest, preview, demo) live in `editorThemes.ts`, imported only by seller pages.
// Native routes: home, product, cart, collection, category, search, customPage, checkout, checkoutReturn, login, register, verifyOtp, forgotPassword, newPassword, account, orders, addresses. Every route has a native Tech page.
const TechLayout = lazy(() => import('./theme-04-tech/layout/TechLayout').then(m => ({ default: m.TechLayout })));
const TechHomePage = lazy(() => import('./theme-04-tech/pages/TechContentPages').then(m => ({ default: m.TechHomePage })));
const TechCustomPage = lazy(() => import('./theme-04-tech/pages/TechContentPages').then(m => ({ default: m.TechCustomPage })));
const TechCollectionPage = lazy(() => import('./theme-04-tech/pages/TechListingPages').then(m => ({ default: m.TechCollectionPage })));
const TechCategoryPage = lazy(() => import('./theme-04-tech/pages/TechListingPages').then(m => ({ default: m.TechCategoryPage })));
const TechSearchPage = lazy(() => import('./theme-04-tech/pages/TechListingPages').then(m => ({ default: m.TechSearchPage })));
const TechProductPage = lazy(() => import('./theme-04-tech/pages/TechProductPage').then(m => ({ default: m.TechProductPage })));
const TechCartPage = lazy(() => import('./theme-04-tech/pages/TechCartPage').then(m => ({ default: m.TechCartPage })));
const TechCheckoutPage = lazy(() => import('./theme-04-tech/pages/TechCheckoutPage').then(m => ({ default: m.TechCheckoutPage })));
const TechCheckoutReturnPage = lazy(() => import('./theme-04-tech/pages/TechCheckoutReturnPage').then(m => ({ default: m.TechCheckoutReturnPage })));
const TechLoginPage = lazy(() => import('./theme-04-tech/pages/TechAuthPages').then(m => ({ default: m.TechLoginPage })));
const TechRegisterPage = lazy(() => import('./theme-04-tech/pages/TechAuthPages').then(m => ({ default: m.TechRegisterPage })));
const TechVerifyOtpPage = lazy(() => import('./theme-04-tech/pages/TechAuthPages').then(m => ({ default: m.TechVerifyOtpPage })));
const TechForgotPasswordPage = lazy(() => import('./theme-04-tech/pages/TechAuthPages').then(m => ({ default: m.TechForgotPasswordPage })));
const TechNewPasswordPage = lazy(() => import('./theme-04-tech/pages/TechAuthPages').then(m => ({ default: m.TechNewPasswordPage })));
const TechAccountPage = lazy(() => import('./theme-04-tech/pages/TechAccountPages').then(m => ({ default: m.TechAccountPage })));
const TechOrdersPage = lazy(() => import('./theme-04-tech/pages/TechAccountPages').then(m => ({ default: m.TechOrdersPage })));
const TechAddressesPage = lazy(() => import('./theme-04-tech/pages/TechAccountPages').then(m => ({ default: m.TechAddressesPage })));
const TechOrderDetailPage = lazy(() => import('./theme-04-tech/pages/TechOrderDetailPage').then(m => ({ default: m.TechOrderDetailPage })));
const TechOrderStatusPage = lazy(() => import('./theme-04-tech/pages/TechOrderStatusPage').then(m => ({ default: m.TechOrderStatusPage })));
const TechReturnsPage = lazy(() => import('./theme-04-tech/pages/TechReturnsPage').then(m => ({ default: m.TechReturnsPage })));
const TechWishlistPage = lazy(() => import('./theme-04-tech/pages/TechWishlistPage').then(m => ({ default: m.TechWishlistPage })));
const TechMyReviewsPage = lazy(() => import('./theme-04-tech/pages/TechMyReviewsPage').then(m => ({ default: m.TechMyReviewsPage })));
const TechGiftCardsPage = lazy(() => import('./theme-04-tech/pages/TechGiftCardsPage').then(m => ({ default: m.TechGiftCardsPage })));
const TechGiftCardViewPage = lazy(() => import('./theme-04-tech/pages/TechGiftCardViewPage').then(m => ({ default: m.TechGiftCardViewPage })));
const TechStoreCreditPage = lazy(() => import('./theme-04-tech/pages/TechStoreCreditPage').then(m => ({ default: m.TechStoreCreditPage })));
const TechLoyaltyPage = lazy(() => import('./theme-04-tech/pages/TechLoyaltyPage').then(m => ({ default: m.TechLoyaltyPage })));
const TechMessagesPage = lazy(() => import('./theme-04-tech/pages/TechMessagesPage').then(m => ({ default: m.TechMessagesPage })));
const TechNotificationsPage = lazy(() => import('./theme-04-tech/pages/TechNotificationsPage').then(m => ({ default: m.TechNotificationsPage })));
const TechBlogIndexPage = lazy(() => import('./theme-04-tech/pages/TechBlogIndexPage').then(m => ({ default: m.TechBlogIndexPage })));
const TechBlogPostPage = lazy(() => import('./theme-04-tech/pages/TechBlogPostPage').then(m => ({ default: m.TechBlogPostPage })));
const TechFaqsPage = lazy(() => import('./theme-04-tech/pages/TechFaqsPage').then(m => ({ default: m.TechFaqsPage })));
const TechCollectionsPage = lazy(() => import('./theme-04-tech/pages/TechCollectionsPage').then(m => ({ default: m.TechCollectionsPage })));
const TechNotFoundPage = lazy(() => import('./theme-04-tech/pages/TechNotFoundPage').then(m => ({ default: m.TechNotFoundPage })));
const TechBookingsPage = lazy(() => import('./theme-04-tech/pages/TechBookingsPage').then(m => ({ default: m.TechBookingsPage })));
const TechLibraryPage = lazy(() => import('./theme-04-tech/pages/TechDigitalPages').then(m => ({ default: m.TechLibraryPage })));
const TechTicketsPage = lazy(() => import('./theme-04-tech/pages/TechTicketsPage').then(m => ({ default: m.TechTicketsPage })));
const TechMembershipsPage = lazy(() => import('./theme-04-tech/pages/TechDigitalPages').then(m => ({ default: m.TechMembershipsPage })));
const TechLicensesPage = lazy(() => import('./theme-04-tech/pages/TechDigitalPages').then(m => ({ default: m.TechLicensesPage })));
const TechLearnPage = lazy(() => import('./theme-04-tech/pages/TechDigitalPages').then(m => ({ default: m.TechLearnPage })));
const LazyTechGate = lazy(() => import('./theme-04-tech/pages/TechStorefrontGate').then(m => ({ default: m.TechStorefrontGate })));
const LazyTechCookie = lazy(() => import('./theme-04-tech/components/TechCookieBanner').then(m => ({ default: m.TechCookieBanner })));
const LazyTechAuthGate = lazy(() => import('./theme-04-tech/components/TechAuthGateModal').then(m => ({ default: m.TechAuthGateModal })));
const TechCookie: ComponentType<CookieBannerProps> = props => createElement(Suspense, { fallback: null }, createElement(LazyTechCookie, props));
const TechAuthGate: ComponentType = () => createElement(Suspense, { fallback: null }, createElement(LazyTechAuthGate));
/** The password / coming-soon page is outside the pages' Suspense boundary, so it brings its own. */
const TechGate: NewThemeImpl['GatePage'] = props => createElement(Suspense, { fallback: null }, createElement(LazyTechGate, props));

// Service (theme-08-service): any service business (cleaning, coaching, agency, clinic...). Loaded on demand like Tech.
const SvcLayout = lazy(() => import('./theme-08-service/layout/SvcLayout').then(m => ({ default: m.SvcLayout })));
const SvcHomePage = lazy(() => import('./theme-08-service/pages/SvcContentPages').then(m => ({ default: m.SvcHomePage })));
const SvcCustomPage = lazy(() => import('./theme-08-service/pages/SvcContentPages').then(m => ({ default: m.SvcCustomPage })));
const SvcCollectionPage = lazy(() => import('./theme-08-service/pages/SvcListingPages').then(m => ({ default: m.SvcCollectionPage })));
const SvcCategoryPage = lazy(() => import('./theme-08-service/pages/SvcListingPages').then(m => ({ default: m.SvcCategoryPage })));
const SvcSearchPage = lazy(() => import('./theme-08-service/pages/SvcListingPages').then(m => ({ default: m.SvcSearchPage })));
const SvcProductPage = lazy(() => import('./theme-08-service/pages/SvcProductPage').then(m => ({ default: m.SvcProductPage })));
const SvcCartPage = lazy(() => import('./theme-08-service/pages/SvcCartPage').then(m => ({ default: m.SvcCartPage })));
const SvcCheckoutPage = lazy(() => import('./theme-08-service/pages/SvcCheckoutPage').then(m => ({ default: m.SvcCheckoutPage })));
const SvcCheckoutReturnPage = lazy(() => import('./theme-08-service/pages/SvcCheckoutReturnPage').then(m => ({ default: m.SvcCheckoutReturnPage })));
const SvcLoginPage = lazy(() => import('./theme-08-service/pages/SvcAuthPages').then(m => ({ default: m.SvcLoginPage })));
const SvcRegisterPage = lazy(() => import('./theme-08-service/pages/SvcAuthPages').then(m => ({ default: m.SvcRegisterPage })));
const SvcVerifyOtpPage = lazy(() => import('./theme-08-service/pages/SvcAuthPages').then(m => ({ default: m.SvcVerifyOtpPage })));
const SvcForgotPasswordPage = lazy(() => import('./theme-08-service/pages/SvcAuthPages').then(m => ({ default: m.SvcForgotPasswordPage })));
const SvcNewPasswordPage = lazy(() => import('./theme-08-service/pages/SvcAuthPages').then(m => ({ default: m.SvcNewPasswordPage })));
const SvcAccountPage = lazy(() => import('./theme-08-service/pages/SvcAccountPages').then(m => ({ default: m.SvcAccountPage })));
const SvcOrdersPage = lazy(() => import('./theme-08-service/pages/SvcAccountPages').then(m => ({ default: m.SvcOrdersPage })));
const SvcAddressesPage = lazy(() => import('./theme-08-service/pages/SvcAccountPages').then(m => ({ default: m.SvcAddressesPage })));
const SvcOrderDetailPage = lazy(() => import('./theme-08-service/pages/SvcOrderDetailPage').then(m => ({ default: m.SvcOrderDetailPage })));
const SvcOrderStatusPage = lazy(() => import('./theme-08-service/pages/SvcOrderStatusPage').then(m => ({ default: m.SvcOrderStatusPage })));
const SvcReturnsPage = lazy(() => import('./theme-08-service/pages/SvcReturnsPage').then(m => ({ default: m.SvcReturnsPage })));
const SvcWishlistPage = lazy(() => import('./theme-08-service/pages/SvcWishlistPage').then(m => ({ default: m.SvcWishlistPage })));
const SvcMyReviewsPage = lazy(() => import('./theme-08-service/pages/SvcMyReviewsPage').then(m => ({ default: m.SvcMyReviewsPage })));
const SvcGiftCardsPage = lazy(() => import('./theme-08-service/pages/SvcGiftCardsPage').then(m => ({ default: m.SvcGiftCardsPage })));
const SvcGiftCardViewPage = lazy(() => import('./theme-08-service/pages/SvcGiftCardViewPage').then(m => ({ default: m.SvcGiftCardViewPage })));
const SvcStoreCreditPage = lazy(() => import('./theme-08-service/pages/SvcStoreCreditPage').then(m => ({ default: m.SvcStoreCreditPage })));
const SvcLoyaltyPage = lazy(() => import('./theme-08-service/pages/SvcLoyaltyPage').then(m => ({ default: m.SvcLoyaltyPage })));
const SvcMessagesPage = lazy(() => import('./theme-08-service/pages/SvcMessagesPage').then(m => ({ default: m.SvcMessagesPage })));
const SvcNotificationsPage = lazy(() => import('./theme-08-service/pages/SvcNotificationsPage').then(m => ({ default: m.SvcNotificationsPage })));
const SvcBlogIndexPage = lazy(() => import('./theme-08-service/pages/SvcBlogIndexPage').then(m => ({ default: m.SvcBlogIndexPage })));
const SvcBlogPostPage = lazy(() => import('./theme-08-service/pages/SvcBlogPostPage').then(m => ({ default: m.SvcBlogPostPage })));
const SvcFaqsPage = lazy(() => import('./theme-08-service/pages/SvcFaqsPage').then(m => ({ default: m.SvcFaqsPage })));
const SvcCollectionsPage = lazy(() => import('./theme-08-service/pages/SvcCollectionsPage').then(m => ({ default: m.SvcCollectionsPage })));
const SvcNotFoundPage = lazy(() => import('./theme-08-service/pages/SvcNotFoundPage').then(m => ({ default: m.SvcNotFoundPage })));
const SvcBookingsPage = lazy(() => import('./theme-08-service/pages/SvcBookingsPage').then(m => ({ default: m.SvcBookingsPage })));
const SvcLibraryPage = lazy(() => import('./theme-08-service/pages/SvcDigitalPages').then(m => ({ default: m.SvcLibraryPage })));
const SvcTicketsPage = lazy(() => import('./theme-08-service/pages/SvcTicketsPage').then(m => ({ default: m.SvcTicketsPage })));
const SvcMembershipsPage = lazy(() => import('./theme-08-service/pages/SvcDigitalPages').then(m => ({ default: m.SvcMembershipsPage })));
const SvcLicensesPage = lazy(() => import('./theme-08-service/pages/SvcDigitalPages').then(m => ({ default: m.SvcLicensesPage })));
const SvcLearnPage = lazy(() => import('./theme-08-service/pages/SvcDigitalPages').then(m => ({ default: m.SvcLearnPage })));
const LazySvcGate = lazy(() => import('./theme-08-service/pages/SvcStorefrontGate').then(m => ({ default: m.SvcStorefrontGate })));
const LazySvcCookie = lazy(() => import('./theme-08-service/components/SvcCookieBanner').then(m => ({ default: m.SvcCookieBanner })));
const LazySvcAuthGate = lazy(() => import('./theme-08-service/components/SvcAuthGateModal').then(m => ({ default: m.SvcAuthGateModal })));
const SvcCookie: ComponentType<CookieBannerProps> = props => createElement(Suspense, { fallback: null }, createElement(LazySvcCookie, props));
const SvcAuthGate: ComponentType = () => createElement(Suspense, { fallback: null }, createElement(LazySvcAuthGate));
/** The password / coming-soon page is outside the pages' Suspense boundary, so it brings its own. */
const SvcGate: NewThemeImpl['GatePage'] = props => createElement(Suspense, { fallback: null }, createElement(LazySvcGate, props));

// Ledup (theme-05-ledup) - Architectural & Commercial LED Lighting
const LedupLayout = lazy(() => import('./theme-05-ledup/layout/LedupLayout').then(m => ({ default: m.LedupLayout })));
const LedupHomePage = lazy(() => import('./theme-05-ledup/pages/LedupContentPages').then(m => ({ default: m.LedupHomePage })));
const LedupCustomPage = lazy(() => import('./theme-05-ledup/pages/LedupContentPages').then(m => ({ default: m.LedupCustomPage })));
const LedupCollectionPage = lazy(() => import('./theme-05-ledup/pages/LedupListingPages').then(m => ({ default: m.LedupCollectionPage })));
const LedupCategoryPage = lazy(() => import('./theme-05-ledup/pages/LedupListingPages').then(m => ({ default: m.LedupCategoryPage })));
const LedupSearchPage = lazy(() => import('./theme-05-ledup/pages/LedupListingPages').then(m => ({ default: m.LedupSearchPage })));
const LedupProductPage = lazy(() => import('./theme-05-ledup/pages/LedupProductPage').then(m => ({ default: m.LedupProductPage })));
const LedupCartPage = lazy(() => import('./theme-05-ledup/pages/LedupCartPage').then(m => ({ default: m.LedupCartPage })));
const LedupCheckoutPage = lazy(() => import('./theme-05-ledup/pages/LedupCheckoutPage').then(m => ({ default: m.LedupCheckoutPage })));
const LedupCheckoutReturnPage = lazy(() => import('./theme-05-ledup/pages/LedupCheckoutReturnPage').then(m => ({ default: m.LedupCheckoutReturnPage })));
const LedupLoginPage = lazy(() => import('./theme-05-ledup/pages/LedupAuthPages').then(m => ({ default: m.LedupLoginPage })));
const LedupRegisterPage = lazy(() => import('./theme-05-ledup/pages/LedupAuthPages').then(m => ({ default: m.LedupRegisterPage })));
const LedupVerifyOtpPage = lazy(() => import('./theme-05-ledup/pages/LedupAuthPages').then(m => ({ default: m.LedupVerifyOtpPage })));
const LedupForgotPasswordPage = lazy(() => import('./theme-05-ledup/pages/LedupAuthPages').then(m => ({ default: m.LedupForgotPasswordPage })));
const LedupNewPasswordPage = lazy(() => import('./theme-05-ledup/pages/LedupAuthPages').then(m => ({ default: m.LedupNewPasswordPage })));
const LedupAccountPage = lazy(() => import('./theme-05-ledup/pages/LedupAccountPages').then(m => ({ default: m.LedupAccountPage })));
const LedupOrdersPage = lazy(() => import('./theme-05-ledup/pages/LedupAccountPages').then(m => ({ default: m.LedupOrdersPage })));
const LedupAddressesPage = lazy(() => import('./theme-05-ledup/pages/LedupAccountPages').then(m => ({ default: m.LedupAddressesPage })));
const LedupOrderDetailPage = lazy(() => import('./theme-05-ledup/pages/LedupOrderDetailPage').then(m => ({ default: m.LedupOrderDetailPage })));
const LedupOrderStatusPage = lazy(() => import('./theme-05-ledup/pages/LedupOrderStatusPage').then(m => ({ default: m.LedupOrderStatusPage })));
const LedupReturnsPage = lazy(() => import('./theme-05-ledup/pages/LedupReturnsPage').then(m => ({ default: m.LedupReturnsPage })));
const LedupWishlistPage = lazy(() => import('./theme-05-ledup/pages/LedupWishlistPage').then(m => ({ default: m.LedupWishlistPage })));
const LedupMyReviewsPage = lazy(() => import('./theme-05-ledup/pages/LedupMyReviewsPage').then(m => ({ default: m.LedupMyReviewsPage })));
const LedupGiftCardsPage = lazy(() => import('./theme-05-ledup/pages/LedupGiftCardsPage').then(m => ({ default: m.LedupGiftCardsPage })));
const LedupGiftCardViewPage = lazy(() => import('./theme-05-ledup/pages/LedupGiftCardViewPage').then(m => ({ default: m.LedupGiftCardViewPage })));
const LedupStoreCreditPage = lazy(() => import('./theme-05-ledup/pages/LedupStoreCreditPage').then(m => ({ default: m.LedupStoreCreditPage })));
const LedupLoyaltyPage = lazy(() => import('./theme-05-ledup/pages/LedupLoyaltyPage').then(m => ({ default: m.LedupLoyaltyPage })));
const LedupMessagesPage = lazy(() => import('./theme-05-ledup/pages/LedupMessagesPage').then(m => ({ default: m.LedupMessagesPage })));
const LedupNotificationsPage = lazy(() => import('./theme-05-ledup/pages/LedupNotificationsPage').then(m => ({ default: m.LedupNotificationsPage })));
const LedupBlogIndexPage = lazy(() => import('./theme-05-ledup/pages/LedupBlogFaqPages').then(m => ({ default: m.LedupBlogIndexPage })));
const LedupBlogPostPage = lazy(() => import('./theme-05-ledup/pages/LedupBlogFaqPages').then(m => ({ default: m.LedupBlogPostPage })));
const LedupFaqsPage = lazy(() => import('./theme-05-ledup/pages/LedupBlogFaqPages').then(m => ({ default: m.LedupFaqsPage })));
const LedupCollectionsPage = lazy(() => import('./theme-05-ledup/pages/LedupCollectionsPage').then(m => ({ default: m.LedupCollectionsPage })));
const LedupNotFoundPage = lazy(() => import('./theme-05-ledup/pages/LedupContentPages').then(m => ({ default: m.LedupNotFoundPage })));
const LedupBookingsPage = lazy(() => import('./theme-05-ledup/pages/LedupBookingsPage').then(m => ({ default: m.LedupBookingsPage })));
const LedupLibraryPage = lazy(() => import('./theme-05-ledup/pages/LedupDigitalPages').then(m => ({ default: m.LedupLibraryPage })));
const LedupTicketsPage = lazy(() => import('./theme-05-ledup/pages/LedupTicketsPage').then(m => ({ default: m.LedupTicketsPage })));
const LedupMembershipsPage = lazy(() => import('./theme-05-ledup/pages/LedupDigitalPages').then(m => ({ default: m.LedupMembershipsPage })));
const LedupLicensesPage = lazy(() => import('./theme-05-ledup/pages/LedupDigitalPages').then(m => ({ default: m.LedupLicensesPage })));
const LedupLearnPage = lazy(() => import('./theme-05-ledup/pages/LedupDigitalPages').then(m => ({ default: m.LedupLearnPage })));
const LazyLedupGate = lazy(() => import('./theme-05-ledup/pages/LedupStorefrontGate').then(m => ({ default: m.LedupStorefrontGate })));
const LazyLedupCookie = lazy(() => import('./theme-05-ledup/components/LedupCookieBanner').then(m => ({ default: m.LedupCookieBanner })));
const LazyLedupAuthGate = lazy(() => import('./theme-05-ledup/components/LedupAuthGateModal').then(m => ({ default: m.LedupAuthGateModal })));
const LedupCookie: ComponentType<CookieBannerProps> = props => createElement(Suspense, { fallback: null }, createElement(LazyLedupCookie, props));
const LedupAuthGate: ComponentType = () => createElement(Suspense, { fallback: null }, createElement(LazyLedupAuthGate));
const LedupGate: NewThemeImpl['GatePage'] = props => createElement(Suspense, { fallback: null }, createElement(LazyLedupGate, props));

// Freshcart (theme-06-freshcart) - Grocery & Supermarket
const FreshcartLayout = lazy(() => import('./theme-06-freshcart/layout/FreshcartLayout').then(m => ({ default: m.FreshcartLayout })));
const FreshcartHomePage = lazy(() => import('./theme-06-freshcart/pages/FreshcartContentPages').then(m => ({ default: m.FreshcartHomePage })));
const FreshcartCustomPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartContentPages').then(m => ({ default: m.FreshcartCustomPage })));
const FreshcartCollectionPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartListingPages').then(m => ({ default: m.FreshcartCollectionPage })));
const FreshcartCategoryPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartListingPages').then(m => ({ default: m.FreshcartCategoryPage })));
const FreshcartSearchPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartListingPages').then(m => ({ default: m.FreshcartSearchPage })));
const FreshcartProductPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartProductPage').then(m => ({ default: m.FreshcartProductPage })));
const FreshcartCartPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartCartPage').then(m => ({ default: m.FreshcartCartPage })));
const FreshcartCheckoutPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartCheckoutPage').then(m => ({ default: m.FreshcartCheckoutPage })));
const FreshcartCheckoutReturnPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartCheckoutReturnPage').then(m => ({ default: m.FreshcartCheckoutReturnPage })));
const FreshcartLoginPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAuthPages').then(m => ({ default: m.FreshcartLoginPage })));
const FreshcartRegisterPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAuthPages').then(m => ({ default: m.FreshcartRegisterPage })));
const FreshcartVerifyOtpPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAuthPages').then(m => ({ default: m.FreshcartVerifyOtpPage })));
const FreshcartForgotPasswordPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAuthPages').then(m => ({ default: m.FreshcartForgotPasswordPage })));
const FreshcartNewPasswordPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAuthPages').then(m => ({ default: m.FreshcartNewPasswordPage })));
const FreshcartAccountPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAccountPages').then(m => ({ default: m.FreshcartAccountPage })));
const FreshcartOrdersPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAccountPages').then(m => ({ default: m.FreshcartOrdersPage })));
const FreshcartAddressesPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartAccountPages').then(m => ({ default: m.FreshcartAddressesPage })));
const FreshcartOrderDetailPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartOrderDetailPage').then(m => ({ default: m.FreshcartOrderDetailPage })));
const FreshcartOrderStatusPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartOrderStatusPage').then(m => ({ default: m.FreshcartOrderStatusPage })));
const FreshcartReturnsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartReturnsPage').then(m => ({ default: m.FreshcartReturnsPage })));
const FreshcartWishlistPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartWishlistPage').then(m => ({ default: m.FreshcartWishlistPage })));
const FreshcartMyReviewsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartMyReviewsPage').then(m => ({ default: m.FreshcartMyReviewsPage })));
const FreshcartGiftCardsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartGiftCardsPage').then(m => ({ default: m.FreshcartGiftCardsPage })));
const FreshcartGiftCardViewPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartGiftCardViewPage').then(m => ({ default: m.FreshcartGiftCardViewPage })));
const FreshcartStoreCreditPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartStoreCreditPage').then(m => ({ default: m.FreshcartStoreCreditPage })));
const FreshcartLoyaltyPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartLoyaltyPage').then(m => ({ default: m.FreshcartLoyaltyPage })));
const FreshcartMessagesPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartMessagesPage').then(m => ({ default: m.FreshcartMessagesPage })));
const FreshcartNotificationsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartNotificationsPage').then(m => ({ default: m.FreshcartNotificationsPage })));
const FreshcartBlogIndexPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartBlogFaqPages').then(m => ({ default: m.FreshcartBlogIndexPage })));
const FreshcartBlogPostPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartBlogFaqPages').then(m => ({ default: m.FreshcartBlogPostPage })));
const FreshcartFaqsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartBlogFaqPages').then(m => ({ default: m.FreshcartFaqsPage })));
const FreshcartCollectionsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartCollectionsPage').then(m => ({ default: m.FreshcartCollectionsPage })));
const FreshcartNotFoundPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartContentPages').then(m => ({ default: m.FreshcartNotFoundPage })));
const FreshcartBookingsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartBookingsPage').then(m => ({ default: m.FreshcartBookingsPage })));
const FreshcartLibraryPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartDigitalPages').then(m => ({ default: m.FreshcartLibraryPage })));
const FreshcartTicketsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartTicketsPage').then(m => ({ default: m.FreshcartTicketsPage })));
const FreshcartMembershipsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartDigitalPages').then(m => ({ default: m.FreshcartMembershipsPage })));
const FreshcartLicensesPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartDigitalPages').then(m => ({ default: m.FreshcartLicensesPage })));
const FreshcartLearnPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartDigitalPages').then(m => ({ default: m.FreshcartLearnPage })));
const FreshcartBrandsPage = lazy(() => import('./theme-06-freshcart/pages/FreshcartBrandsPage').then(m => ({ default: m.FreshcartBrandsPage })));
const LazyFreshcartGate = lazy(() => import('./theme-06-freshcart/pages/FreshcartStorefrontGate').then(m => ({ default: m.FreshcartStorefrontGate })));
const LazyFreshcartCookie = lazy(() => import('./theme-06-freshcart/components/FreshcartCookieBanner').then(m => ({ default: m.FreshcartCookieBanner })));
const LazyFreshcartAuthGate = lazy(() => import('./theme-06-freshcart/components/FreshcartAuthGateModal').then(m => ({ default: m.FreshcartAuthGateModal })));
const FreshcartCookie: ComponentType<CookieBannerProps> = props => createElement(Suspense, { fallback: null }, createElement(LazyFreshcartCookie, props));
const FreshcartAuthGate: ComponentType = () => createElement(Suspense, { fallback: null }, createElement(LazyFreshcartAuthGate));
const FreshcartGate: NewThemeImpl['GatePage'] = props => createElement(Suspense, { fallback: null }, createElement(LazyFreshcartGate, props));

// Gravity (theme-07-gravity) - Fashion (Gravity)
const GravityLayout = lazy(() => import('./theme-07-gravity/layout/GravityLayout').then(m => ({ default: m.GravityLayout })));
const GravityHomePage = lazy(() => import('./theme-07-gravity/pages/GravityContentPages').then(m => ({ default: m.GravityHomePage })));
const GravityCustomPage = lazy(() => import('./theme-07-gravity/pages/GravityContentPages').then(m => ({ default: m.GravityCustomPage })));
const GravityCollectionPage = lazy(() => import('./theme-07-gravity/pages/GravityListingPages').then(m => ({ default: m.GravityCollectionPage })));
const GravityCategoryPage = lazy(() => import('./theme-07-gravity/pages/GravityListingPages').then(m => ({ default: m.GravityCategoryPage })));
const GravitySearchPage = lazy(() => import('./theme-07-gravity/pages/GravityListingPages').then(m => ({ default: m.GravitySearchPage })));
const GravityProductPage = lazy(() => import('./theme-07-gravity/pages/GravityProductPage').then(m => ({ default: m.GravityProductPage })));
const GravityCartPage = lazy(() => import('./theme-07-gravity/pages/GravityCartPage').then(m => ({ default: m.GravityCartPage })));
const GravityCheckoutPage = lazy(() => import('./theme-07-gravity/pages/GravityCheckoutPage').then(m => ({ default: m.GravityCheckoutPage })));
const GravityCheckoutReturnPage = lazy(() => import('./theme-07-gravity/pages/GravityCheckoutReturnPage').then(m => ({ default: m.GravityCheckoutReturnPage })));
const GravityLoginPage = lazy(() => import('./theme-07-gravity/pages/GravityAuthPages').then(m => ({ default: m.GravityLoginPage })));
const GravityRegisterPage = lazy(() => import('./theme-07-gravity/pages/GravityAuthPages').then(m => ({ default: m.GravityRegisterPage })));
const GravityVerifyOtpPage = lazy(() => import('./theme-07-gravity/pages/GravityAuthPages').then(m => ({ default: m.GravityVerifyOtpPage })));
const GravityForgotPasswordPage = lazy(() => import('./theme-07-gravity/pages/GravityAuthPages').then(m => ({ default: m.GravityForgotPasswordPage })));
const GravityNewPasswordPage = lazy(() => import('./theme-07-gravity/pages/GravityAuthPages').then(m => ({ default: m.GravityNewPasswordPage })));
const GravityAccountPage = lazy(() => import('./theme-07-gravity/pages/GravityAccountPages').then(m => ({ default: m.GravityAccountPage })));
const GravityOrdersPage = lazy(() => import('./theme-07-gravity/pages/GravityAccountPages').then(m => ({ default: m.GravityOrdersPage })));
const GravityAddressesPage = lazy(() => import('./theme-07-gravity/pages/GravityAccountPages').then(m => ({ default: m.GravityAddressesPage })));
const GravityOrderDetailPage = lazy(() => import('./theme-07-gravity/pages/GravityOrderDetailPage').then(m => ({ default: m.GravityOrderDetailPage })));
const GravityOrderStatusPage = lazy(() => import('./theme-07-gravity/pages/GravityOrderStatusPage').then(m => ({ default: m.GravityOrderStatusPage })));
const GravityReturnsPage = lazy(() => import('./theme-07-gravity/pages/GravityReturnsPage').then(m => ({ default: m.GravityReturnsPage })));
const GravityWishlistPage = lazy(() => import('./theme-07-gravity/pages/GravityWishlistPage').then(m => ({ default: m.GravityWishlistPage })));
const GravityMyReviewsPage = lazy(() => import('./theme-07-gravity/pages/GravityMyReviewsPage').then(m => ({ default: m.GravityMyReviewsPage })));
const GravityGiftCardsPage = lazy(() => import('./theme-07-gravity/pages/GravityGiftCardsPage').then(m => ({ default: m.GravityGiftCardsPage })));
const GravityGiftCardViewPage = lazy(() => import('./theme-07-gravity/pages/GravityGiftCardViewPage').then(m => ({ default: m.GravityGiftCardViewPage })));
const GravityStoreCreditPage = lazy(() => import('./theme-07-gravity/pages/GravityStoreCreditPage').then(m => ({ default: m.GravityStoreCreditPage })));
const GravityLoyaltyPage = lazy(() => import('./theme-07-gravity/pages/GravityLoyaltyPage').then(m => ({ default: m.GravityLoyaltyPage })));
const GravityMessagesPage = lazy(() => import('./theme-07-gravity/pages/GravityMessagesPage').then(m => ({ default: m.GravityMessagesPage })));
const GravityNotificationsPage = lazy(() => import('./theme-07-gravity/pages/GravityNotificationsPage').then(m => ({ default: m.GravityNotificationsPage })));
const GravityBlogIndexPage = lazy(() => import('./theme-07-gravity/pages/GravityBlogFaqPages').then(m => ({ default: m.GravityBlogIndexPage })));
const GravityBlogPostPage = lazy(() => import('./theme-07-gravity/pages/GravityBlogFaqPages').then(m => ({ default: m.GravityBlogPostPage })));
const GravityFaqsPage = lazy(() => import('./theme-07-gravity/pages/GravityBlogFaqPages').then(m => ({ default: m.GravityFaqsPage })));
const GravityCollectionsPage = lazy(() => import('./theme-07-gravity/pages/GravityCollectionsPage').then(m => ({ default: m.GravityCollectionsPage })));
const GravityNotFoundPage = lazy(() => import('./theme-07-gravity/pages/GravityContentPages').then(m => ({ default: m.GravityNotFoundPage })));
const GravityBookingsPage = lazy(() => import('./theme-07-gravity/pages/GravityBookingsPage').then(m => ({ default: m.GravityBookingsPage })));
const GravityLibraryPage = lazy(() => import('./theme-07-gravity/pages/GravityDigitalPages').then(m => ({ default: m.GravityLibraryPage })));
const GravityTicketsPage = lazy(() => import('./theme-07-gravity/pages/GravityTicketsPage').then(m => ({ default: m.GravityTicketsPage })));
const GravityMembershipsPage = lazy(() => import('./theme-07-gravity/pages/GravityDigitalPages').then(m => ({ default: m.GravityMembershipsPage })));
const GravityLicensesPage = lazy(() => import('./theme-07-gravity/pages/GravityDigitalPages').then(m => ({ default: m.GravityLicensesPage })));
const GravityLearnPage = lazy(() => import('./theme-07-gravity/pages/GravityDigitalPages').then(m => ({ default: m.GravityLearnPage })));
const GravityBrandsPage = lazy(() => import('./theme-07-gravity/pages/GravityBrandsPage').then(m => ({ default: m.GravityBrandsPage })));
const LazyGravityGate = lazy(() => import('./theme-07-gravity/pages/GravityStorefrontGate').then(m => ({ default: m.GravityStorefrontGate })));
const LazyGravityCookie = lazy(() => import('./theme-07-gravity/components/GravityCookieBanner').then(m => ({ default: m.GravityCookieBanner })));
const LazyGravityAuthGate = lazy(() => import('./theme-07-gravity/components/GravityAuthGateModal').then(m => ({ default: m.GravityAuthGateModal })));
const GravityCookie: ComponentType<CookieBannerProps> = props => createElement(Suspense, { fallback: null }, createElement(LazyGravityCookie, props));
const GravityAuthGate: ComponentType = () => createElement(Suspense, { fallback: null }, createElement(LazyGravityAuthGate));
const GravityGate: NewThemeImpl['GatePage'] = props => createElement(Suspense, { fallback: null }, createElement(LazyGravityGate, props));

/** Every storefront route a theme can implement. A route a theme does not cover falls back to the default theme's page, so a theme that is still being built never renders a blank screen. */
export type StorefrontRouteKey =
  | 'home' | 'product' | 'category' | 'collection' | 'collections' | 'faqs' | 'search'
  | 'cart' | 'checkout' | 'checkoutReturn' | 'login' | 'register' | 'verifyOtp' | 'account' | 'wishlist'
  | 'loyalty' | 'messages' | 'notifications' | 'returns' | 'giftCards' | 'giftCardView' | 'storeCredit' | 'orders' | 'orderDetail' | 'library' | 'bookings' | 'memberships' | 'licenses' | 'tickets' | 'learn' | 'wholesale' | 'subscriptions' | 'codConfirm' | 'messagingPrefs' | 'orderStatus' | 'addresses' | 'myReviews'
  | 'blogIndex' | 'blogPost' | 'customPage' | 'brands'
  | 'forgotPassword' | 'newPassword' | 'notFound';

/** The theme-specific colour defaults sent at install time; they match what the theme's own `applyMerchantThemeOverrides` reads. */
export interface ThemeInstallColorDefaults {
  primaryColor: string;
  bgColor: string;
  textColor: string;
  font: string;
  buttonStyle: 'solid' | 'outline' | 'soft';
  buttonRadius: 'none' | 'small' | 'medium' | 'large' | 'full';
}

interface NewThemeImpl {
  Layout: ComponentType<{ children: ReactNode }>;
  pages: Partial<Record<StorefrontRouteKey, ComponentType>>;
  /** Rendered instead of `Layout`/`pages` while the store is password/coming-soon gated and this tab has not unlocked it. */
  GatePage: ComponentType<{ store: PublicStoreData; onUnlocked: () => void }>;
  /** First-paint placeholder in this theme's own look, shown while its layout chunk / the store data arrive. */
  BootSkeleton?: ComponentType<BootSkeletonProps>;
  /** The visitor's cookie-consent banner in this theme's own look. A theme without one gets the platform banner. */
  CookieBanner?: ComponentType<CookieBannerProps>;
  /** The "sign in to continue" pop-up in this theme's own look. A theme without one gets the platform pop-up. */
  AuthGateModal?: ComponentType;
  /** Theme Library card metadata; `builtRouteCount` is the honest build progress shown on the card. */
  display: {
    name: string; description: string; builtRouteCount: number; totalRouteCount: number;
    /** Theme-catalog categories this theme is designed for (the ids in `THEME_CATALOG_CATEGORIES`). Drives "Recommended for you". */
    categories: string[];
  };
  /** Sent as `theme` in `apiInstallTheme(...)` so a fresh install starts with this theme's own look, not the backend schema defaults. */
  installDefaults: ThemeInstallColorDefaults;
}

/** Every store's `themeDefinitionId` is checked against this registry; an unknown id (e.g. a removed theme) renders `DEFAULT_THEME_ID` instead - see `ThemedRoute`. */
export const DEFAULT_THEME_ID = 'theme-03-fashion';

export const NEW_THEME_REGISTRY: Record<string, NewThemeImpl> = {
  'theme-03-fashion': {
    Layout: FashionLayout,
    GatePage: FashionStorefrontGate,
    BootSkeleton: FashionBootSkeleton,
    CookieBanner: FashionCookieBanner,
    AuthGateModal: FashionAuthGateModal,
    pages: {
      home: FashionHomePage,
      product: FashionProductPage,
      cart: FashionCartPage,
      collection: FashionCollectionPage,
      collections: FashionCollectionsPage,
      category: FashionCategoryPage,
      search: FashionSearchPage,
      checkout: FashionCheckoutPage,
      checkoutReturn: FashionCheckoutReturnPage,
      login: FashionLoginPage,
      register: FashionRegisterPage,
      verifyOtp: FashionVerifyOtpPage,
      forgotPassword: FashionForgotPasswordPage,
      newPassword: FashionNewPasswordPage,
      account: FashionAccountPage,
      addresses: FashionAddressesPage,
      myReviews: FashionMyReviewsPage,
      orders: FashionOrdersPage,
      orderDetail: FashionOrderDetailPage,
      library: FashionLibraryPage,
      tickets: FashionTicketsPage,
      bookings: FashionBookingsPage,
      memberships: FashionMembershipsPage,
      licenses: FashionLicensesPage,
      learn: FashionLearnPage,
      orderStatus: FashionOrderStatusPage,
      returns: FashionReturnsPage,
      storeCredit: FashionStoreCreditPage,
      giftCards: FashionGiftCardsPage,
      giftCardView: FashionGiftCardViewPage,
      loyalty: FashionLoyaltyPage,
      wishlist: FashionWishlistPage,
      notifications: FashionNotificationsPage,
      messages: FashionMessagesPage,
      faqs: FashionFaqsPage,
      blogIndex: FashionBlogIndexPage,
      blogPost: FashionBlogPostPage,
      customPage: FashionCustomPage,
      notFound: FashionNotFoundPage,
    },
    display: {
      name: 'Maison',
      description: 'Fashion and apparel - modern, image-led and rounded, with a big headline, pill buttons, clean product cards and a polished buy box.',
      builtRouteCount: 33,
      totalRouteCount: 33,
      categories: ['fashion', 'beauty', 'jewelry'],
    },
    installDefaults: {
      primaryColor: '#09090B',
      bgColor: '#FAFAFA',
      textColor: '#09090B',
      font: 'Inter',
      buttonStyle: 'solid',
      buttonRadius: 'full',
    },
  },
  'theme-04-tech': {
    Layout: TechLayout,
    GatePage: TechGate,
    BootSkeleton: TechBootSkeleton,
    CookieBanner: TechCookie,
    AuthGateModal: TechAuthGate,
    pages: {
      home: TechHomePage,
      product: TechProductPage,
      cart: TechCartPage,
      collection: TechCollectionPage,
      category: TechCategoryPage,
      search: TechSearchPage,
      customPage: TechCustomPage,
      checkout: TechCheckoutPage,
      checkoutReturn: TechCheckoutReturnPage,
      login: TechLoginPage,
      register: TechRegisterPage,
      verifyOtp: TechVerifyOtpPage,
      forgotPassword: TechForgotPasswordPage,
      newPassword: TechNewPasswordPage,
      account: TechAccountPage,
      orders: TechOrdersPage,
      addresses: TechAddressesPage,
      orderDetail: TechOrderDetailPage,
      orderStatus: TechOrderStatusPage,
      returns: TechReturnsPage,
      wishlist: TechWishlistPage,
      myReviews: TechMyReviewsPage,
      giftCards: TechGiftCardsPage,
      giftCardView: TechGiftCardViewPage,
      storeCredit: TechStoreCreditPage,
      loyalty: TechLoyaltyPage,
      messages: TechMessagesPage,
      notifications: TechNotificationsPage,
      blogIndex: TechBlogIndexPage,
      blogPost: TechBlogPostPage,
      faqs: TechFaqsPage,
      collections: TechCollectionsPage,
      notFound: TechNotFoundPage,
      library: TechLibraryPage,
      tickets: TechTicketsPage,
      bookings: TechBookingsPage,
      memberships: TechMembershipsPage,
      licenses: TechLicensesPage,
      learn: TechLearnPage,
    },
    display: {
      name: 'Tech Store',
      description: 'Electronics and computers: bright blue accents, dark feature bands, a filter sidebar and compact product cards.',
      builtRouteCount: 39,
      totalRouteCount: 39,
      categories: ['electronics'],
    },
    installDefaults: { primaryColor: '#0156FF', bgColor: '#FFFFFF', textColor: '#020203', font: 'Poppins', buttonStyle: 'solid', buttonRadius: 'full' },
  },
  'theme-08-service': {
    Layout: SvcLayout,
    GatePage: SvcGate,
    BootSkeleton: SvcBootSkeleton,
    CookieBanner: SvcCookie,
    AuthGateModal: SvcAuthGate,
    pages: {
      home: SvcHomePage,
      product: SvcProductPage,
      cart: SvcCartPage,
      collection: SvcCollectionPage,
      category: SvcCategoryPage,
      search: SvcSearchPage,
      customPage: SvcCustomPage,
      checkout: SvcCheckoutPage,
      checkoutReturn: SvcCheckoutReturnPage,
      login: SvcLoginPage,
      register: SvcRegisterPage,
      verifyOtp: SvcVerifyOtpPage,
      forgotPassword: SvcForgotPasswordPage,
      newPassword: SvcNewPasswordPage,
      account: SvcAccountPage,
      orders: SvcOrdersPage,
      addresses: SvcAddressesPage,
      orderDetail: SvcOrderDetailPage,
      orderStatus: SvcOrderStatusPage,
      returns: SvcReturnsPage,
      wishlist: SvcWishlistPage,
      myReviews: SvcMyReviewsPage,
      giftCards: SvcGiftCardsPage,
      giftCardView: SvcGiftCardViewPage,
      storeCredit: SvcStoreCreditPage,
      loyalty: SvcLoyaltyPage,
      messages: SvcMessagesPage,
      notifications: SvcNotificationsPage,
      blogIndex: SvcBlogIndexPage,
      blogPost: SvcBlogPostPage,
      faqs: SvcFaqsPage,
      collections: SvcCollectionsPage,
      notFound: SvcNotFoundPage,
      library: SvcLibraryPage,
      tickets: SvcTicketsPage,
      bookings: SvcBookingsPage,
      memberships: SvcMembershipsPage,
      licenses: SvcLicensesPage,
      learn: SvcLearnPage,
    },
    display: {
      name: 'Service',
      description: 'For service businesses: cleaning, coaching, agencies, clinics, salons. Services, booking, pricing, team and reviews, with a neutral look your brand colours make your own.',
      builtRouteCount: 37,
      totalRouteCount: 37,
      categories: ['services'],
    },
    installDefaults: { primaryColor: '#0B7A5A', bgColor: '#FBFAF6', textColor: '#0B1B3A', font: 'Plus Jakarta Sans', buttonStyle: 'solid', buttonRadius: 'full' },
  },
  'theme-05-ledup': {
    Layout: LedupLayout,
    GatePage: LedupGate,
    BootSkeleton: LedupBootSkeleton,
    CookieBanner: LedupCookie,
    AuthGateModal: LedupAuthGate,
    pages: {
      home: LedupHomePage,
      product: LedupProductPage,
      cart: LedupCartPage,
      collection: LedupCollectionPage,
      category: LedupCategoryPage,
      search: LedupSearchPage,
      customPage: LedupCustomPage,
      checkout: LedupCheckoutPage,
      checkoutReturn: LedupCheckoutReturnPage,
      login: LedupLoginPage,
      register: LedupRegisterPage,
      verifyOtp: LedupVerifyOtpPage,
      forgotPassword: LedupForgotPasswordPage,
      newPassword: LedupNewPasswordPage,
      account: LedupAccountPage,
      orders: LedupOrdersPage,
      addresses: LedupAddressesPage,
      orderDetail: LedupOrderDetailPage,
      orderStatus: LedupOrderStatusPage,
      returns: LedupReturnsPage,
      wishlist: LedupWishlistPage,
      myReviews: LedupMyReviewsPage,
      giftCards: LedupGiftCardsPage,
      giftCardView: LedupGiftCardViewPage,
      storeCredit: LedupStoreCreditPage,
      loyalty: LedupLoyaltyPage,
      messages: LedupMessagesPage,
      notifications: LedupNotificationsPage,
      blogIndex: LedupBlogIndexPage,
      blogPost: LedupBlogPostPage,
      faqs: LedupFaqsPage,
      collections: LedupCollectionsPage,
      notFound: LedupNotFoundPage,
      library: LedupLibraryPage,
      tickets: LedupTicketsPage,
      bookings: LedupBookingsPage,
      memberships: LedupMembershipsPage,
      licenses: LedupLicensesPage,
      learn: LedupLearnPage,
    },
    display: {
      name: 'Ledup',
      description: 'Architectural and commercial LED lighting: warm metallic bronze header, curved tab navigation, technical spec pills, and curved espresso footer.',
      builtRouteCount: 37,
      totalRouteCount: 37,
      categories: ['furniture', 'electronics'],
    },
    installDefaults: {
      primaryColor: '#4b423b',
      bgColor: '#FFFFFF',
      textColor: '#1C1917',
      font: 'Poppins',
      buttonStyle: 'solid',
      buttonRadius: 'full',
    },
  },
  'theme-06-freshcart': {
    Layout: FreshcartLayout,
    GatePage: FreshcartGate,
    BootSkeleton: FreshcartBootSkeleton,
    CookieBanner: FreshcartCookie,
    AuthGateModal: FreshcartAuthGate,
    pages: {
      home: FreshcartHomePage,
      product: FreshcartProductPage,
      cart: FreshcartCartPage,
      collection: FreshcartCollectionPage,
      category: FreshcartCategoryPage,
      search: FreshcartSearchPage,
      customPage: FreshcartCustomPage,
      checkout: FreshcartCheckoutPage,
      checkoutReturn: FreshcartCheckoutReturnPage,
      login: FreshcartLoginPage,
      register: FreshcartRegisterPage,
      verifyOtp: FreshcartVerifyOtpPage,
      forgotPassword: FreshcartForgotPasswordPage,
      newPassword: FreshcartNewPasswordPage,
      account: FreshcartAccountPage,
      orders: FreshcartOrdersPage,
      addresses: FreshcartAddressesPage,
      orderDetail: FreshcartOrderDetailPage,
      orderStatus: FreshcartOrderStatusPage,
      returns: FreshcartReturnsPage,
      wishlist: FreshcartWishlistPage,
      myReviews: FreshcartMyReviewsPage,
      giftCards: FreshcartGiftCardsPage,
      giftCardView: FreshcartGiftCardViewPage,
      storeCredit: FreshcartStoreCreditPage,
      loyalty: FreshcartLoyaltyPage,
      messages: FreshcartMessagesPage,
      notifications: FreshcartNotificationsPage,
      blogIndex: FreshcartBlogIndexPage,
      blogPost: FreshcartBlogPostPage,
      faqs: FreshcartFaqsPage,
      brands: FreshcartBrandsPage,
      collections: FreshcartCollectionsPage,
      notFound: FreshcartNotFoundPage,
      library: FreshcartLibraryPage,
      tickets: FreshcartTicketsPage,
      bookings: FreshcartBookingsPage,
      memberships: FreshcartMembershipsPage,
      licenses: FreshcartLicensesPage,
      learn: FreshcartLearnPage,
    },
    display: {
      name: 'Freshcart',
      description: 'Grocery and supermarket storefront: fresh green accents, white product cards with category labels, ratings and quick add-to-cart, plus a deep green footer.',
      builtRouteCount: 38,
      totalRouteCount: 38,
      categories: ['food', 'general'],
    },
    installDefaults: {
      primaryColor: '#16A34A',
      bgColor: '#FFFFFF',
      textColor: '#1F2937',
      font: 'Poppins',
      buttonStyle: 'solid',
      buttonRadius: 'medium',
    },
  },
  'theme-07-gravity': {
    Layout: GravityLayout,
    GatePage: GravityGate,
    BootSkeleton: GravityBootSkeleton,
    CookieBanner: GravityCookie,
    AuthGateModal: GravityAuthGate,
    pages: {
      home: GravityHomePage,
      product: GravityProductPage,
      cart: GravityCartPage,
      collection: GravityCollectionPage,
      category: GravityCategoryPage,
      search: GravitySearchPage,
      customPage: GravityCustomPage,
      checkout: GravityCheckoutPage,
      checkoutReturn: GravityCheckoutReturnPage,
      login: GravityLoginPage,
      register: GravityRegisterPage,
      verifyOtp: GravityVerifyOtpPage,
      forgotPassword: GravityForgotPasswordPage,
      newPassword: GravityNewPasswordPage,
      account: GravityAccountPage,
      orders: GravityOrdersPage,
      addresses: GravityAddressesPage,
      orderDetail: GravityOrderDetailPage,
      orderStatus: GravityOrderStatusPage,
      returns: GravityReturnsPage,
      wishlist: GravityWishlistPage,
      myReviews: GravityMyReviewsPage,
      giftCards: GravityGiftCardsPage,
      giftCardView: GravityGiftCardViewPage,
      storeCredit: GravityStoreCreditPage,
      loyalty: GravityLoyaltyPage,
      messages: GravityMessagesPage,
      notifications: GravityNotificationsPage,
      blogIndex: GravityBlogIndexPage,
      blogPost: GravityBlogPostPage,
      faqs: GravityFaqsPage,
      brands: GravityBrandsPage,
      collections: GravityCollectionsPage,
      notFound: GravityNotFoundPage,
      library: GravityLibraryPage,
      tickets: GravityTicketsPage,
      bookings: GravityBookingsPage,
      memberships: GravityMembershipsPage,
      licenses: GravityLicensesPage,
      learn: GravityLearnPage,
    },
    display: {
      name: 'Gravity',
      description: 'Bold fashion storefront: sharp corners, a floating pill header, glass product cards, outline marquee headlines, editorial sections and a charcoal footer. Built for clothing brands with large catalogs.',
      builtRouteCount: 38,
      totalRouteCount: 38,
      categories: ['fashion', 'general'],
    },
    installDefaults: {
      primaryColor: '#252525',
      bgColor: '#FFFFFF',
      textColor: '#252525',
      font: 'Figtree',
      buttonStyle: 'solid',
      buttonRadius: 'none',
    },
  },
};

export function listNewThemeEntries() {
  return Object.entries(NEW_THEME_REGISTRY).map(([id, impl]) => ({ id, ...impl.display, installDefaults: impl.installDefaults }));
}

/** After the first page is on screen, fetch the chunks a shopper opens next (login, checkout, account) while the browser is idle. */
export function prefetchLikelyStorefrontPages(themeId?: string): void {
  // Only for Maison stores (also the fallback for an unknown theme id): another theme's shopper never needs these.
  if (themeId && themeId !== DEFAULT_THEME_ID && NEW_THEME_REGISTRY[themeId]) return;
  const run = () => {
    for (const load of [
      () => import('./theme-03-fashion/pages/FashionCheckoutPage'),
      () => import('./theme-03-fashion/pages/FashionLoginPage'),
      () => import('./theme-03-fashion/pages/FashionAccountPage'),
    ]) void load().catch(() => {});
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 6000 }); else setTimeout(run, 3000);
}
