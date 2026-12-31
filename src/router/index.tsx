import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { getStoreSlugFromHost, isCustomDomainCandidate } from '@/utils/storefrontUrl';
import { hostMode, StripAdminPrefix } from '@/utils/platformHost';
import { readBootSnapshot } from '@/utils/storefrontBootCache';
import { consumeViewAsHandoff } from '@/utils/viewAsStore';

// Seller host only: pick up the read-only "view as store" token an admin handed over (before any auth read).
if (hostMode() === 'seller') consumeViewAsHandoff();
import { basenameFromPathname } from '@/i18n/localeConfig';
import { countryBasename, countryFromPathname, rememberCountry } from '@/utils/countryPrefix';

// Root wrapper (reference nav + outlet)
import { RootLayout }   from '@/components/layouts/RootLayout';

// Public layouts stay EAGER: they are what a visitor sees first. The dashboard layouts (store workspace, theme
// editor, super admin) load on demand: they pull in the charts and payment libraries and much more, which used to
// download with the public home page and made it slow on phones. Their first open shows RootLayout's spinner briefly.
// (Marketing-site chrome only: a store's own host never renders these, so they are loaded on demand and, on the Solvexo marketing
// host itself, started right after boot - see the bottom of this file. Keeping them out of the entry bundle takes ~250 KB of
// navbar / footer / mockup code off every storefront's first load.)
const loadBuyerLayout  = () => import('@/components/layouts/BuyerLayout').then(m => ({ default: m.BuyerLayout }));
const loadPublicLayout = () => import('@/components/layouts/PublicLayout').then(m => ({ default: m.PublicLayout }));
const BuyerLayout  = lazy(loadBuyerLayout);
const PublicLayout = lazy(loadPublicLayout);
const AdminLayout       = lazy(() => import('@/components/layouts/AdminLayout').then(m => ({ default: m.AdminLayout })));
const StoreLayout       = lazy(() => import('@/components/layouts/StoreLayout').then(m => ({ default: m.StoreLayout })));
const ThemeEditorLayout = lazy(() => import('@/components/layouts/ThemeEditorLayout').then(m => ({ default: m.ThemeEditorLayout })));
import { FEATURES } from '@/constants/features';
import { RequireRole }  from './RequireRole';

// ── Every route below is code-split via React.lazy() — this used to be ~100
// EAGER imports, meaning literally every seller/admin/buyer/storefront page
// (analytics charts, the theme builder, POS, every admin screen)
// shipped in ONE ~3.2MB JS bundle that had to fully download+parse before
// the very first pixel could paint, regardless of which single page was
// actually being visited — the real cause of a long white-screen on load.
// `RootLayout` already wraps its one top-level `<Outlet/>` in a single
// `<Suspense fallback={<PageSpinner/>}>` (see RootLayout.tsx), so every
// lazy component below suspends into that ONE boundary — no per-route
// `<Suspense>` wrapping needed here, and the route-tree JSX below is
// completely unchanged from before; only how each name is IMPORTED changed. ──

// Critical conversion-path pages
const LoginPage    = lazy(() => import('@/features/auth/pages/LoginPage').then(m => ({ default: m.LoginPage })));
const StoreAccessDenied = lazy(() => import('@/components/layouts/StoreAccessDenied'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage').then(m => ({ default: m.RegisterPage })));
const OnboardingPage  = lazy(() => import('@/features/auth/pages/onboard/OnboardingPage').then(m => ({ default: m.OnboardingPage })));
const OnboardingEntry = lazy(() => import('@/features/auth/pages/onboard/OnboardingPage').then(m => ({ default: m.OnboardingEntry })));

// Remaining auth pages
const AdminLoginPage     = lazy(() => import('@/features/auth/pages/admin/AdminLoginPage').then(m => ({ default: m.AdminLoginPage })));
const StaffLoginPage     = lazy(() => import('@/features/auth/pages/StaffLoginPage').then(m => ({ default: m.StaffLoginPage })));
const StaffAcceptInvitePage = lazy(() => import('@/features/auth/pages/StaffAcceptInvitePage'));
const StaffForgotPasswordPage = lazy(() => import('@/features/auth/pages/StaffForgotPasswordPage'));
const AdminAcceptInvitePage = lazy(() => import('@/features/auth/pages/admin/AdminTeamAuthPages').then(m => ({ default: m.AdminAcceptInvitePage })));
const AdminForgotPasswordPage = lazy(() => import('@/features/auth/pages/admin/AdminTeamAuthPages').then(m => ({ default: m.AdminForgotPasswordPage })));
const AdminResetPasswordPage = lazy(() => import('@/features/auth/pages/admin/AdminTeamAuthPages').then(m => ({ default: m.AdminResetPasswordPage })));
const StaffResetPasswordPage = lazy(() => import('@/features/auth/pages/StaffResetPasswordPage'));
const StoreAccountRoute = lazy(() => import('@/features/seller/store/Dashboard/Manage/StaffAccount'));
const PayInvoicePage     = lazy(() => import('@/features/buyer/pages/PayInvoicePage'));
const PublicInvoicePage  = lazy(() => import('@/features/buyer/pages/PublicInvoicePage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const VerifyOTPPage      = lazy(() => import('@/features/auth/pages/VerifyOTPPage').then(m => ({ default: m.VerifyOTPPage })));
const NewPasswordPage    = lazy(() => import('@/features/auth/pages/NewPasswordPage').then(m => ({ default: m.NewPasswordPage })));

// Public marketing pages
const Homepage             = lazy(() => import('@/features/buyer/pages/Homepage').then(m => ({ default: m.Homepage })));
const BookDemoPage         = lazy(() => import('@/features/buyer/pages/BookDemoPage').then(m => ({ default: m.BookDemoPage })));
const ThemesPage           = lazy(() => import('@/features/buyer/pages/ThemesPage').then(m => ({ default: m.ThemesPage })));
const PricingPage          = lazy(() => import('@/features/buyer/pages/PricingPage').then(m => ({ default: m.PricingPage })));
const ForSellersPage       = lazy(() => import('@/features/buyer/pages/ForSellersPage').then(m => ({ default: m.ForSellersPage })));
const FaqPage              = lazy(() => import('@/features/buyer/pages/FaqPage').then(m => ({ default: m.FaqPage })));
const PrivacyPolicyPage    = lazy(() => import('@/features/buyer/pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage   = lazy(() => import('@/features/buyer/pages/TermsOfServicePage').then(m => ({ default: m.TermsOfServicePage })));
const RefundPolicyPage     = lazy(() => import('@/features/buyer/pages/RefundPolicyPage').then(m => ({ default: m.RefundPolicyPage })));
const ReturnPolicyPage     = lazy(() => import('@/features/buyer/pages/ReturnPolicyPage').then(m => ({ default: m.ReturnPolicyPage })));
const ShippingPolicyPage   = lazy(() => import('@/features/buyer/pages/ShippingPolicyPage').then(m => ({ default: m.ShippingPolicyPage })));
const CookiePolicyPage     = lazy(() => import('@/features/buyer/pages/CookiePolicyPage').then(m => ({ default: m.CookiePolicyPage })));
const ContactUsPage        = lazy(() => import('@/features/buyer/pages/ContactUsPage').then(m => ({ default: m.ContactUsPage })));
const EmailPreferencesConfirmedPage = lazy(() => import('@/features/buyer/pages/EmailPreferencesConfirmedPage').then(m => ({ default: m.EmailPreferencesConfirmedPage })));
const AboutPage            = lazy(() => import('@/features/buyer/pages/AboutPage').then(m => ({ default: m.AboutPage })));
const SecurityPage         = lazy(() => import('@/features/buyer/pages/SecurityPage').then(m => ({ default: m.SecurityPage })));
const ProductsOverviewPage = lazy(() => import('@/features/buyer/pages/products/ProductsOverviewPage').then(m => ({ default: m.ProductsOverviewPage })));
const PlatformProductPage  = lazy(() => import('@/features/buyer/pages/products/PlatformProductPage').then(m => ({ default: m.PlatformProductPage })));
const SolutionsOverviewPage = lazy(() => import('@/features/buyer/pages/solutions/SolutionsOverviewPage').then(m => ({ default: m.SolutionsOverviewPage })));
const SolutionPage         = lazy(() => import('@/features/buyer/pages/solutions/SolutionPage').then(m => ({ default: m.SolutionPage })));
const NotFoundPage   = lazy(() => import('@/features/buyer/pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const BlogIndexPage  = lazy(() => import('@/features/buyer/pages/blog/BlogIndexPage').then(m => ({ default: m.BlogIndexPage })));
const BlogPostPage   = lazy(() => import('@/features/buyer/pages/blog/BlogPostPage').then(m => ({ default: m.BlogPostPage })));
const ManualsPage    = lazy(() => import('@/features/buyer/pages/ManualsPage').then(m => ({ default: m.ManualsPage })));
const DevelopersPage = lazy(() => import('@/features/buyer/pages/DevelopersPage').then(m => ({ default: m.DevelopersPage })));
const StartPage      = lazy(() => import('@/features/buyer/pages/StartPage').then(m => ({ default: m.StartPage })));
const SeoLandingPage = lazy(() => import('@/features/buyer/pages/SeoLandingPage').then(m => ({ default: m.SeoLandingPage })));
const CompareIndexPage = lazy(() => import('@/features/buyer/pages/SeoLandingPage').then(m => ({ default: m.CompareIndexPage })));
const PartnersPage   = lazy(() => import('@/features/buyer/pages/PartnersPage').then(m => ({ default: m.PartnersPage })));

// ── Public / Buyer ────────────────────────────────────────────────────────────
const OfflineCatalogPage = lazy(() => import('@/features/storefront/OfflineCatalogPage').then(m => ({ default: m.OfflineCatalogPage })));
const StorefrontLayout = lazy(() => import('@/features/storefront/StorefrontLayout').then(m => ({ default: m.StorefrontLayout })));
const ThemedRoute = lazy(() => import('@/features/storefront-themes/ThemedRoute').then(m => ({ default: m.ThemedRoute })));
// On a store host, start both chunks at boot, in parallel, instead of only when the router first renders them
// (render → StorefrontLayout chunk → ThemedRoute chunk was a serial chain). Kept lazy so the marketplace/seller/admin
// bundle never pays for storefront + all themes.
if (getStoreSlugFromHost() || isCustomDomainCandidate()) {
  void import('@/features/storefront/StorefrontLayout');
  void import('@/features/storefront-themes/ThemedRoute');
  // A repeat visitor's theme is known from the cached snapshot: fetch its layout + home chunks now too.
  const cachedThemeId = readBootSnapshot()?.theme?.themeDefinitionId;
  if (cachedThemeId) void import('@/features/storefront-themes/preloadThemeShell').then(m => m.preloadThemeShell(cachedThemeId, window.location.pathname));
}
const DiscountLinkPage = lazy(() => import('@/features/storefront/DiscountLinkPage'));
const MaintenancePage = lazy(() => import('@/features/buyer/pages/MaintenancePage').then(m => ({ default: m.MaintenancePage })));

// ── Seller ────────────────────────────────────────────────────────────────────
// No more cross-store "seller dashboard" — every old /seller/* URL (My
// Stores grid, cross-store Analytics, cross-store Settings) now redirects
// through SellerAreaRedirect straight to the seller's real active store's
// own dashboard instead (see that component's doc comment). SellerAnalytics
// and SellerStoreList (the old cross-store pages) and StoreBuilderRedirect
// (only ever used by the now-removed `/seller/store` route) are no longer
// reachable from anywhere and so aren't imported here any more — left on
// disk, not deleted, in case anything else still needs them.
const SeoIntegrationCallbackPage = lazy(() => import('@/features/seller/store/Dashboard/Analytic/seo/SeoIntegrationCallbackPage').then(m => ({ default: m.SeoIntegrationCallbackPage })));
const SellerAreaRedirect = lazy(() => import('@/features/seller/SellerAreaRedirect').then(m => ({ default: m.SellerAreaRedirect })));
const OAuthAuthorizePage = lazy(() => import('@/features/seller/OAuthAuthorizePage'));
const PagesPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/pages/PagesPage').then(m => ({ default: m.PagesPage })));
const SectionBuilderPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/sectionBuilder/SectionBuilderPage').then(m => ({ default: m.SectionBuilderPage })));
const MenuManagerPage = lazy(() => import('@/features/seller/store/Dashboard/Manage/MenuManagerPage').then(m => ({ default: m.MenuManagerPage })));
const TranslationsPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/translations/TranslationsPage').then(m => ({ default: m.TranslationsPage })));
const BlogPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/blog/BlogPage').then(m => ({ default: m.BlogPage })));
const AppsPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/apps/AppsPage').then(m => ({ default: m.AppsPage })));
const OfflineCatalogManager = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/offline/OfflineCatalogManager').then(m => ({ default: m.OfflineCatalogManager })));
const BrandKitPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/brand/BrandKitPage').then(m => ({ default: m.BrandKitPage })));
const PopupsListPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/popups/PopupsListPage').then(m => ({ default: m.PopupsListPage })));
const PopupEditorPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/popups/PopupEditorPage').then(m => ({ default: m.PopupEditorPage })));
const ThemeLibraryPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/themes/ThemeLibraryPage').then(m => ({ default: m.ThemeLibraryPage })));
const ThemeCustomizePage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/themes/ThemeCustomizePage').then(m => ({ default: m.ThemeCustomizePage })));
const ThemeHeaderFooterPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/themes/ThemeHeaderFooterPage').then(m => ({ default: m.ThemeHeaderFooterPage })));
const ThemeDemoPreview = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/themes/ThemeDemoPreview').then(m => ({ default: m.ThemeDemoPreview })));
const ThemeSharePreviewPage = lazy(() => import('@/features/seller/store/Dashboard/OnlineStore/themes/ThemeSharePreviewPage').then(m => ({ default: m.ThemeSharePreviewPage })));
const CustomerAuthenticationPage = lazy(() => import('@/features/seller/store/Dashboard/Manage/customer-accounts/CustomerAuthenticationPage').then(m => ({ default: m.CustomerAuthenticationPage })));
const CustomerSocialProviderPage = lazy(() => import('@/features/seller/store/Dashboard/Manage/customer-accounts/CustomerSocialProviderPage').then(m => ({ default: m.CustomerSocialProviderPage })));
const SellerMessages = lazy(() => import('@/features/seller/dashboard/SellerMessages').then(m => ({ default: m.SellerMessages })));

// ── Store Workspace ───────────────────────────────────────────────────────────
const StoreDashboard = lazy(() => import('@/features/seller/store/Dashboard/StoreDashboard'));
const StoreNotFound = lazy(() => import('@/features/seller/store/Dashboard/StoreNotFound'));
const StoreProductList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/products/StoreProductList'));
const StoreQuantityOffers = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/products/StoreQuantityOffers'));
const StoreAddProduct = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/products/StoreAddProduct'));
const StoreBulkEditor = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/products/bulk-editor/BulkEditorPage'));
const StoreEditProduct = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/products/StoreEditProduct'));
const StoreProductDetail = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/products/StoreProductDetail'));
const StoreCustomerList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/customer/CustomerList'));
const SettingsHub = lazy(() => import('@/features/seller/store/Dashboard/Manage/SettingsHub'));
const MarketsPage = lazy(() => import('@/features/seller/store/Dashboard/Operations/MarketsPage'));
const StoreStaff = lazy(() => import('@/features/seller/store/Dashboard/Manage/Staff'));
const StoreCategories = lazy(() => import('@/features/seller/store/Dashboard/Manage/StoreCategories'));
const StoreCollections = lazy(() => import('@/features/seller/store/Dashboard/Manage/StoreCollections'));
const FilesLibrary = lazy(() => import('@/features/seller/store/Dashboard/Manage/FilesLibrary'));
const StorePlanBilling = lazy(() => import('@/features/seller/store/Dashboard/Manage/StorePlanBilling'));
const StoreBillingActivity = lazy(() => import('@/features/seller/store/Dashboard/Manage/StoreBillingActivity'));
const DigitalHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/digital/DigitalHub'));
const AppointmentsHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/appointments/AppointmentsHub'));
const PosHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/pos/PosHub'));
const MemberSecurityPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/security/SecurityPage'));
const ProductQuestionsPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/productQuestions/ProductQuestionsPage'));
const SearchSettingsPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/searchSettings/SearchSettingsPage'));
const SalesChannelsPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/channels/SalesChannelsPage'));
const ChannelSetupPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/channels/ChannelSetupPage'));
const CustomersHubLayout = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/customer/CustomersHubLayout'));
const KhataHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/khata/KhataHub'));
const AccountingHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/accounting/AccountingHub'));
const MessagingHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/messaging/MessagingHub'));
const WholesaleHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/wholesale/WholesaleHub'));
const SubscriptionsHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/subscriptions/SubscriptionsHub'));
const SocialCreatives = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/creatives/SocialCreatives'));
const ExperimentsHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/experiments/ExperimentsHub'));
const AppsHub = lazy(() => import('@/features/seller/store/Dashboard/Manage/AppsHub'));
const AppAuthorizePage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/appPlatform/AppAuthorizePage'));
const AppEmbedPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/appPlatform/AppEmbedPage'));
const BuildAppsPage = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/developers/BuildAppsPage'));
const AdminAppPlatform = lazy(() => import('@/features/admin/pages/AdminAppPlatform').then(m => ({ default: m.AdminAppPlatform })));
const StoreOrderList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/orders/OrderList').then(m => ({ default: m.StoreOrderList })));
const StoreOrderDetail = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/orders/OrderDetail').then(m => ({ default: m.StoreOrderDetail })));
const StorePaymentProofs = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/orders/PaymentProofs').then(m => ({ default: m.StorePaymentProofs })));
const DraftOrdersList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/orders/DraftOrdersList'));
const DraftOrderForm = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/orders/DraftOrderForm'));
const PurchaseOrdersList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/purchaseOrders/PurchaseOrdersList'));
const PurchaseOrderForm = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/purchaseOrders/PurchaseOrderForm'));
const ReorderSuggestions = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/purchaseOrders/ReorderSuggestions'));
const StoreReturnList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/returns/ReturnList').then(m => ({ default: m.StoreReturnList })));
const DisputesList = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/orders/DisputesList'));
const StoreAnalytics = lazy(() => import('@/features/seller/store/Dashboard/Analytic/analytics/Analytics').then(m => ({ default: m.StoreAnalytics })));
const StoreFaqs = lazy(() => import('@/features/seller/store/Dashboard/Manage/StoreFaqs'));
const AdminPlatformCoupons = lazy(() => import('@/features/admin/pages/AdminPlatformCoupons'));
const StoreSEO = lazy(() => import('@/features/seller/store/Dashboard/Analytic/seo/StoreSEO').then(m => ({ default: m.StoreSEO })));
const StoreFinance = lazy(() => import('@/features/seller/store/Dashboard/Operations/finance/Finance').then(m => ({ default: m.StoreFinance })));
const StoreReviews = lazy(() => import('@/features/seller/store/Dashboard/Operations/reviews/reviews').then(m => ({ default: m.StoreReviews })));
const InventoryHub = lazy(() => import('@/features/seller/store/Dashboard/Operations/inventory/InventoryHub').then(m => ({ default: m.InventoryHub })));
const SupplierDetailPage = lazy(() => import('@/features/seller/store/Dashboard/Operations/inventory/SupplierDetailPage'));
const StockCountSession = lazy(() => import('@/features/seller/store/Dashboard/Operations/inventory/StockCountSession'));
const StoreGrowth = lazy(() => import('@/features/seller/store/Dashboard/Growth/GrowthHub').then(m => ({ default: m.StoreGrowth })));
const StoreMarketing = lazy(() => import('@/features/seller/store/Dashboard/Operations/marketing/Marketing').then(m => ({ default: m.StoreMarketing })));
const StoreLoyalty = lazy(() => import('@/features/seller/store/Dashboard/Operations/loyalty/Loyalty').then(m => ({ default: m.StoreLoyalty })));
const StoreIntegrations = lazy(() => import('@/features/seller/store/Dashboard/Operations/integrations/Integrations').then(m => ({ default: m.StoreIntegrations })));
// Seller-facing surfaces for two features whose backend + frontend API
// clients already existed (automatic discounts, gift cards — both already
// wired into checkout pricing) but had no dashboard page anywhere to reach
// them from — the same "built but unreachable" gap as ThemeLivePreview's
// hardcoded-theme bug, just in a different corner of the app.
const StoreDiscounts = lazy(() => import('@/features/seller/store/Dashboard/Manage/StoreDiscounts'));
const StoreGiftCards = lazy(() => import('@/features/seller/store/Dashboard/Manage/StoreGiftCards'));
const ContactMessages = lazy(() => import('@/features/seller/store/Dashboard/Manage/ContactMessages'));
const StoreHelp = lazy(() => import('@/features/seller/store/Dashboard/Manage/Help'));
const StoreDocuments = lazy(() => import('@/features/seller/store/Dashboard/Manage/Documents'));
const MetafieldDefinitionsPage = lazy(() => import('@/features/seller/store/Dashboard/Manage/MetafieldDefinitionsPage').then(m => ({ default: m.MetafieldDefinitionsPage })));
const MetaobjectTypesPage = lazy(() => import('@/features/seller/store/Dashboard/Manage/Metaobjects/MetaobjectTypesPage').then(m => ({ default: m.MetaobjectTypesPage })));
const MetaobjectEntriesPage = lazy(() => import('@/features/seller/store/Dashboard/Manage/Metaobjects/MetaobjectEntriesPage').then(m => ({ default: m.MetaobjectEntriesPage })));

// ── Admin ─────────────────────────────────────────────────────────────────────
const AdminOverview = lazy(() => import('@/features/admin/pages/AdminOverview').then(m => ({ default: m.AdminOverview })));
const AdminVisitors = lazy(() => import('@/features/admin/pages/AdminVisitors').then(m => ({ default: m.AdminVisitors })));
const AdminAnalytics = lazy(() => import('@/features/admin/pages/AdminAnalytics').then(m => ({ default: m.AdminAnalytics })));
const AdminSalesOps = lazy(() => import('@/features/admin/pages/sales/AdminSalesOps').then(m => ({ default: m.AdminSalesOps })));
const AdminPayroll = lazy(() => import('@/features/admin/pages/payroll/AdminPayroll').then(m => ({ default: m.AdminPayroll })));
const AdminBooks = lazy(() => import('@/features/admin/pages/books/AdminBooks').then(m => ({ default: m.AdminBooks })));
const AdminInvoices = lazy(() => import('@/features/admin/pages/invoices/AdminInvoices').then(m => ({ default: m.AdminInvoices })));
const InvoiceDetail = lazy(() => import('@/features/admin/pages/invoices/InvoiceDetail').then(m => ({ default: m.InvoiceDetail })));
const AdminShopifyMove = lazy(() => import('@/features/admin/pages/shopifyMove/AdminShopifyMove').then(m => ({ default: m.AdminShopifyMove })));
const AdminWordPressMove = lazy(() => import('@/features/admin/pages/wordpressMove/AdminWordPressMove').then(m => ({ default: m.AdminWordPressMove })));
const MyEarnings = lazy(() => import('@/features/admin/pages/sales/MyEarnings').then(m => ({ default: m.MyEarnings })));
const SalesLeadDetail = lazy(() => import('@/features/admin/pages/sales/SalesLeadDetail').then(m => ({ default: m.SalesLeadDetail })));
const VisitFormPage = lazy(() => import('@/features/admin/pages/sales/visits/VisitFormPage').then(m => ({ default: m.VisitFormPage })));
const AdminSaasMetrics = lazy(() => import('@/features/admin/pages/AdminSaasMetrics').then(m => ({ default: m.AdminSaasMetrics })));
const AdminClients = lazy(() => import('@/features/admin/pages/AdminClients').then(m => ({ default: m.AdminClients })));
const AdminClientDetail = lazy(() => import('@/features/admin/pages/AdminClientDetail').then(m => ({ default: m.AdminClientDetail })));
const AdminKyb = lazy(() => import('@/features/admin/pages/kyb/AdminKyb').then(m => ({ default: m.AdminKyb })));
const AdminSellerTrust = lazy(() => import('@/features/admin/pages/AdminSellerTrust').then(m => ({ default: m.AdminSellerTrust })));
const SellerTrustReview = lazy(() => import('@/features/admin/pages/sellerTrust/SellerTrustReview').then(m => ({ default: m.SellerTrustReview })));
const AdminActivityLog = lazy(() => import('@/features/admin/pages/AdminActivityLog').then(m => ({ default: m.AdminActivityLog })));
// AdminPlatformPlans is no longer its own route — it renders inside AdminBilling.
const AdminBilling = lazy(() => import('@/features/admin/pages/AdminBilling').then(m => ({ default: m.AdminBilling })));
const AdminNewsletter = lazy(() => import('@/features/admin/pages/AdminNewsletter').then(m => ({ default: m.AdminNewsletter })));
const AdminFinance = lazy(() => import('@/features/admin/pages/AdminFinance').then(m => ({ default: m.AdminFinance })));
const AdminThemeCatalog = lazy(() => import('@/features/admin/pages/AdminThemeCatalog').then(m => ({ default: m.AdminThemeCatalog })));
// Announcements/FAQs/Testimonials/Contact Messages consolidated into one
// tabbed page (AdminSiteContent) — all 4 manage Solvexo's own public site
// content, not seller-facing tooling, so they never needed 4 separate
// sidebar entries. Each original page component is unchanged and imported
// directly by AdminSiteContent itself (not lazy from here) — see its own
// doc comment.
const AdminSiteContent = lazy(() => import('@/features/admin/pages/AdminSiteContent').then(m => ({ default: m.AdminSiteContent })));
const AdminCommissionRules = lazy(() => import('@/features/admin/pages/AdminCommissionRules').then(m => ({ default: m.AdminCommissionRules })));
const AdminConfig = lazy(() => import('@/features/admin/pages/AdminConfig').then(m => ({ default: m.AdminConfig })));
const AdminFxSettings = lazy(() => import('@/features/admin/pages/AdminFxSettings').then(m => ({ default: m.AdminFxSettings })));
const AdminSettingsHub = lazy(() => import('@/features/admin/pages/settings/AdminSettingsHub'));
const AdminSEO = lazy(() => import('@/features/admin/pages/AdminSEO').then(m => ({ default: m.AdminSEO })));
const AdminStoreAppRequests = lazy(() => import('@/features/admin/pages/AdminStoreAppRequests').then(m => ({ default: m.AdminStoreAppRequests })));

// ── Storefront subdomain router ────────────────────────────────────────────────
// A store's own subdomain (`hello.solvexo.store`) serves ONLY its storefront
// — home/blog/custom-pages — never the marketplace/seller/admin app. Kept as
// a wholly separate route tree (not a branch of the main tree) since a
// `:pageSlug` catch-all would otherwise have to coexist with dozens of
// unrelated top-level paths (`/marketplace`, `/cart`, `/admin`, ...) on the
// same origin — instead the two trees never overlap, selected once at boot
// by `getStoreSlugFromHost()` below.
// Locale subfolders (`/ur/...`): the language prefix is detected ONCE at boot (this tree is already chosen
// once) and handed to the router as its basename, so every route below stays prefix-free and a custom page
// slug can never be mistaken for a language. The default language has no prefix.
const storefrontBasename = basenameFromPathname(window.location.pathname);
const storefrontRouter = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Standalone on purpose (no theme header/footer): the offline copy of the whole store, see OfflineCatalogPage.
      { path: '/offline-catalog', element: <OfflineCatalogPage /> },
      {
        path: '/',
        element: <StorefrontLayout />,
        children: [
          // Every leaf route mounts through `ThemedRoute`, which dispatches
          // to whichever independent theme is active on the store — see
          // `ThemedRoute.tsx`. The legacy 12-theme shared engine has been
          // fully removed (archived under `_legacy-theme-backup/`).
          { index: true, element: <ThemedRoute routeKey="home" /> },
          { path: 'blog', element: <ThemedRoute routeKey="blogIndex" /> },
          { path: 'blog/:postSlug', element: <ThemedRoute routeKey="blogPost" /> },
          // A store can run more than one named blog (Blog.schema.ts's own
          // "multiple blogs" concept — News, Recipes, ...), fully supported
          // by the backend (`listPublic(storeId, blogSlug, ...)`) and by the
          // seller's own BlogTab editor (`apiCreateBlog`) — but until these
          // two routes existed, any blog past the auto-created default one
          // had a working admin editor and a working public API, and no URL
          // on the live storefront that would ever show its posts. Same
          // `blogIndex`/`blogPost` components as above — they read
          // `:blogSlug` from the URL themselves and just fall back to the
          // default blog when it's absent (the routes right above this).
          { path: 'blogs/:blogSlug', element: <ThemedRoute routeKey="blogIndex" /> },
          { path: 'blogs/:blogSlug/:postSlug', element: <ThemedRoute routeKey="blogPost" /> },
          { path: 'cart', element: <ThemedRoute routeKey="cart" /> },
          { path: 'discount/:code', element: <DiscountLinkPage /> },
          { path: 'checkout', element: <ThemedRoute routeKey="checkout" /> },
          { path: 'checkout/:checkoutId/return', element: <ThemedRoute routeKey="checkoutReturn" /> },
          { path: 'login', element: <ThemedRoute routeKey="login" /> },
          { path: 'register', element: <ThemedRoute routeKey="register" /> },
          { path: 'verify-otp', element: <ThemedRoute routeKey="verifyOtp" /> },
          { path: 'forgot-password', element: <ThemedRoute routeKey="forgotPassword" /> },
          { path: 'new-password', element: <ThemedRoute routeKey="newPassword" /> },
          { path: 'account', element: <ThemedRoute routeKey="account" /> },
          { path: 'wishlist', element: <ThemedRoute routeKey="wishlist" /> },
          { path: 'loyalty', element: FEATURES.loyalty ? <ThemedRoute routeKey="loyalty" /> : <Navigate to="/account" replace /> },
          { path: 'messages', element: <ThemedRoute routeKey="messages" /> },
          { path: 'notifications', element: <ThemedRoute routeKey="notifications" /> },
          { path: 'returns', element: <ThemedRoute routeKey="returns" /> },
          { path: 'gift-cards', element: <ThemedRoute routeKey="giftCards" /> },
          { path: 'gift-cards/view/:token', element: <ThemedRoute routeKey="giftCardView" /> },
          { path: 'store-credit', element: <ThemedRoute routeKey="storeCredit" /> },
          { path: 'orders/:orderId', element: <ThemedRoute routeKey="orderDetail" /> },
          { path: 'orders', element: <ThemedRoute routeKey="orders" /> },
          { path: 'library', element: <ThemedRoute routeKey="library" /> },
          { path: 'book', element: <ThemedRoute routeKey="bookings" /> },
          { path: 'book/:serviceId', element: <ThemedRoute routeKey="bookings" /> },
          { path: 'memberships', element: <ThemedRoute routeKey="memberships" /> },
          { path: 'licenses', element: <ThemedRoute routeKey="licenses" /> },
          { path: 'tickets', element: <ThemedRoute routeKey="tickets" /> },
          { path: 'learn', element: <ThemedRoute routeKey="learn" /> },
          { path: 'wholesale', element: <ThemedRoute routeKey="wholesale" /> },
          { path: 'subscriptions', element: <ThemedRoute routeKey="subscriptions" /> },
          { path: 'cod-confirm/:token', element: <ThemedRoute routeKey="codConfirm" /> },
          { path: 'messaging-preferences', element: <ThemedRoute routeKey="messagingPrefs" /> },
          { path: 'order-status/:token', element: <ThemedRoute routeKey="orderStatus" /> },
          { path: 'addresses', element: <ThemedRoute routeKey="addresses" /> },
          { path: 'reviews', element: <ThemedRoute routeKey="myReviews" /> },
          // Must come before the `:pageSlug` catch-all below — 'category'/
          // 'collections'/'checkout' are reserved custom-page slugs precisely
          // so they can never collide with these (see RESERVED_CUSTOM_PAGE_SLUGS).
          { path: 'category/:slugOrId', element: <ThemedRoute routeKey="category" /> },
          { path: 'collections', element: <ThemedRoute routeKey="collections" /> },
          { path: 'faqs', element: <ThemedRoute routeKey="faqs" /> },
          { path: 'brands', element: <ThemedRoute routeKey="brands" /> },
          { path: 'collections/:slugOrId', element: <ThemedRoute routeKey="collection" /> },
          { path: 'product/:slug', element: <ThemedRoute routeKey="product" /> },
          { path: 'search', element: <ThemedRoute routeKey="search" /> },
          { path: ':pageSlug', element: <ThemedRoute routeKey="customPage" /> },
          // Keep deep unknown URLs inside StorefrontLayout so the theme's
          // not-found page receives the same store/theme context as every
          // other public storefront route.
          { path: '*', element: <ThemedRoute routeKey="notFound" /> },
        ],
      },
    ],
  },
], { basename: storefrontBasename });

// ── Main app router (marketplace/buyer/seller/admin — the apex domain) ────────
const onSuperadminHost = hostMode() === 'superadmin';
const mainRouter = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [

      // ── All buyer-facing pages — BuyerLayout adds the mobile bottom nav ─
      // (not on the superadmin host: its `/` is the admin dashboard)
      ...(onSuperadminHost ? [] : [{
        element: <BuyerLayout />,
        children: [
          // Pages that also need the public marketing top navbar
          {
            path: '/',
            element: <PublicLayout />,
            children: [
              { index: true,             element: <Homepage /> },
              { path: 'pricing',         element: <PricingPage /> },
              { path: 'themes',          element: <ThemesPage /> },
              { path: 'sellers',         element: <ForSellersPage /> },
              { path: 'faq',             element: <FaqPage /> },
              { path: 'help',            element: <Navigate to="/faq" replace /> },
              { path: 'privacy-policy',  element: <PrivacyPolicyPage /> },
              { path: 'terms-of-service', element: <TermsOfServicePage /> },
              { path: 'refund-policy',   element: <RefundPolicyPage /> },
              { path: 'return-policy',   element: <ReturnPolicyPage /> },
              { path: 'shipping-policy', element: <ShippingPolicyPage /> },
              { path: 'cookie-policy',   element: <CookiePolicyPage /> },
              { path: 'contact-us',      element: <ContactUsPage /> },
              { path: 'book-demo',       element: <BookDemoPage /> },
              { path: 'demo',            element: <Navigate to="/book-demo" replace /> },
              { path: 'contact',         element: <Navigate to="/contact-us" replace /> },
              // Where the API sends people after they tap the link in the "Can we keep you posted?" email (noindex).
              { path: 'email-preferences/confirmed', element: <EmailPreferencesConfirmedPage /> },
              { path: 'about',           element: <AboutPage /> },
              { path: 'security',        element: <SecurityPage /> },
              { path: 'products',        element: <ProductsOverviewPage /> },
              { path: 'products/:slug',  element: <PlatformProductPage /> },
              { path: 'solutions',       element: <SolutionsOverviewPage /> },
              { path: 'solutions/:slug', element: <SolutionPage /> },
              { path: 'blog',            element: <BlogIndexPage /> },
              { path: 'blog/:slug',      element: <BlogPostPage /> },
              { path: 'manuals',         element: <ManualsPage /> },
              { path: 'developers',      element: <DevelopersPage /> },
              { path: 'start',           element: <StartPage /> },
              { path: 'online-store-pakistan', element: <StartPage variant="pakistan" /> },
              // Search landing and comparison pages (src/features/buyer/data/seoPages). Each slug is in APP_ROOTS.
              { path: 'shopify-alternative-pakistan', element: <SeoLandingPage /> },
              { path: 'best-ecommerce-platform-pakistan', element: <SeoLandingPage /> },
              { path: 'pos-software-pakistan', element: <SeoLandingPage /> },
              { path: 'pos-for-retail-shops-pakistan', element: <SeoLandingPage /> },
              { path: 'ecommerce-website-cost-pakistan', element: <SeoLandingPage /> },
              { path: 'webx-alternative', element: <SeoLandingPage /> },
              { path: 'compare',         element: <CompareIndexPage /> },
              { path: 'compare/:slug',   element: <SeoLandingPage /> },
              { path: 'partners',        element: <PartnersPage /> },
              // Unknown public address: a real not-found page (noindex) instead of redirecting to the home page,
              // which search engines report as a "soft 404".
              { path: '*',               element: <NotFoundPage /> },
            ],
          },
          // The apex-domain "Account" section (Dashboard/Orders/Wishlist/
          // Reviews/Payments/Profile/Security/Addresses/Notifications/
          // Messages) and the whole Marketplace/Cart/Checkout/
          // Order-Success/ProductDetail/Education flow that used to live here
          // were removed (frontend-only, at the seller's explicit request) —
          // they were the pre-"store-wise" unified buyer experience, from
          // before every store got its own themed subdomain
          // (`storefrontRouter` above, via `ThemedRoute`, already has its own
          // real `account`/`cart`/`checkout`/`login` etc. that correctly
          // render in THAT store's active theme). Nothing here was still
          // reachable: `LoginPage`'s own `SELLER_ONLY_LOGIN = true` and
          // `ProfileAvatar`'s own `SHOW_BUYER_FEATURES = false` had already
          // hidden every path that led here. `getRoleRedirect`'s buyer/apex
          // fallback and `ProfileAvatar`'s buyer menu items were updated in
          // the same pass so nothing is left pointing at a deleted route —
          // see those files' own comments. The actual page files (Marketplace,
          // CartPage, CheckoutPage, OrderSuccessPage, ProductDetail,
          // EducationMarketplace, account/*, MyOrdersPage, MyReviewsPage,
          // and components/layouts/AccountLayout.tsx)
          // have since been deleted outright — they're gone from disk, not
          // just unlinked.
        ],
      }]),

      // ── Maintenance mode (backend 503 redirects here — see client.ts) ──
      { path: '/maintenance',     element: <MaintenancePage /> },

      // ── Where Google sends the person back after "Allow" when connecting Search Console / GA4 / Merchant Center (seller and admin) ──
      { path: '/seo/integrations/callback', element: <SeoIntegrationCallbackPage /> },

      // ── Draft Orders "Pay Invoice" — public, token-secured, no auth ────
      { path: '/pay-invoice/:token', element: <PayInvoicePage /> },
      { path: '/invoice/:token', element: <PublicInvoicePage /> },

      // ── Auth ──────────────────────────────────────────────────────────
      { path: '/login',           element: onSuperadminHost ? <AdminLoginPage /> : <LoginPage /> },
      ...(onSuperadminHost ? [] : [
        { path: '/admin/login',     element: <AdminLoginPage /> },
        { path: '/admin/forgot-password', element: <AdminForgotPasswordPage /> },
      ]),
      { path: '/admin-invite/:token', element: <AdminAcceptInvitePage /> },
      { path: '/admin-reset-password/:token', element: <AdminResetPasswordPage /> },
      { path: '/staff-login/:storeId', element: <StaffLoginPage /> },
      { path: '/staff-invite/:token', element: <StaffAcceptInvitePage /> },
      { path: '/staff-forgot-password/:storeId', element: <StaffForgotPasswordPage /> },
      { path: '/staff-reset-password/:token', element: <StaffResetPasswordPage /> },
      { path: '/register',        element: <RegisterPage /> },
      // Alias — visitors/marketing links typing/using the equally-common
      // "/signup" spelling used to silently fall through to the catch-all
      // and land on the homepage with no error, no signup form, nothing.
      { path: '/signup',          element: <RegisterPage /> },
      { path: '/onboard',      element: <OnboardingPage /> },
      { path: '/onboard/:sessionId', element: <OnboardingEntry /> }, // legacy links with a random id in the path
      { path: '/forgot-password', element: onSuperadminHost ? <AdminForgotPasswordPage /> : <ForgotPasswordPage /> },
      { path: '/verify-otp',      element: <VerifyOTPPage /> },
      { path: '/new-password',    element: <NewPasswordPage /> },
      { path: '/access-denied',    element: <StoreAccessDenied /> },

      // ── Seller — no cross-store dashboard any more ─────────────────────
      // Every old /seller/* URL (/seller, /seller/stores, /seller/analytics,
      // /seller/store, /seller/settings — the whole cross-store "seller
      // dashboard") redirects to the seller's real active store's own
      // dashboard instead, via the same resolver login already uses. See
      // SellerAreaRedirect's doc comment.
      { path: '/seller/*',        element: <SellerAreaRedirect /> },
      // The fixed install address for apps and tools like Zapier and Make: sign in, pick a store, then that store's consent screen.
      { path: '/oauth/authorize', element: <OAuthAuthorizePage /> },

      // ── Store Workspace (each store's own mini-admin panel) ──────────
      {
        path: '/store/:storeId',
        element: <StoreLayout />,
        children: [
          { index: true,                              element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard',                        element: <StoreDashboard /> },
          { path: 'orders',                           element: <StoreOrderList /> },
          { path: 'digital',                          element: <DigitalHub /> },
          { path: 'appointments',                     element: <AppointmentsHub /> },
          { path: 'pos',                              element: <PosHub /> },
          { path: 'subscriptions',                    element: <SubscriptionsHub /> },
          { path: 'checkout-rules',                   element: <Navigate to="../settings/checkout" replace /> },
          { path: 'rollouts',                         element: <ExperimentsHub /> },
          { path: 'experiments',                      element: <Navigate to="../rollouts" replace relative="path" /> },
          { path: 'creatives',                        element: <SocialCreatives /> },
          { path: 'apps',                             element: <AppsHub /> },
          { path: 'app-platform',                     element: <Navigate to="../apps?tab=connected" replace /> },
          { path: 'app-platform/authorize',           element: <AppAuthorizePage /> },
          { path: 'app-platform/:installId',          element: <AppEmbedPage /> },
          { path: 'build-apps',                       element: <BuildAppsPage /> },
          { path: 'cod-protection',                   element: <Navigate to="../settings/cod-protection" replace /> },
          { path: 'messaging',                        element: <MessagingHub /> },
          { path: 'sales-channels',                   element: <SalesChannelsPage /> },
          { path: 'sales-channels/:channelId',        element: <ChannelSetupPage /> },
          { path: 'developers',                       element: <Navigate to="../settings/developers" replace /> },
          { path: 'search-settings',                  element: <SearchSettingsPage /> },
          { path: 'product-questions',                element: <ProductQuestionsPage /> },
          { path: 'security',                         element: <MemberSecurityPage /> },
          { path: 'orders/detail/:orderId',           element: <StoreOrderDetail /> },
          { path: 'payment-proofs',                   element: <StorePaymentProofs /> },
          { path: 'draft-orders',                     element: <DraftOrdersList /> },
          { path: 'draft-orders/:draftId',             element: <DraftOrderForm /> },
          { path: 'purchase-orders',                  element: <PurchaseOrdersList /> },
          { path: 'purchase-orders/:poId',             element: <PurchaseOrderForm /> },
          { path: 'reorder-suggestions',               element: <ReorderSuggestions /> },
          { path: 'products',                         element: <StoreProductList /> },
          { path: 'products/add',                     element: <StoreAddProduct /> },
          { path: 'products/quantity-offers',          element: <StoreQuantityOffers /> },
          { path: 'products/bulk-editor',              element: <StoreBulkEditor /> },
          { path: 'products/edit/:productId',         element: <StoreEditProduct /> },
          { path: 'products/detail/:productId',       element: <StoreProductDetail /> },
          // Shopify has no separate subscribers screen: it is the Customers list filtered by email-marketing status.
          { element: <CustomersHubLayout />, children: [
            { path: 'customer/list',                    element: <StoreCustomerList /> },
            { path: 'wholesale',                        element: <WholesaleHub /> },
            { path: 'khata',                            element: <KhataHub /> },
            { path: 'accounting',                       element: <AccountingHub /> },
          ] },
          { path: 'customer/subscribers',             element: <Navigate to="../customer/list?marketing=subscribed" replace /> },
          { path: 'analytics',                        element: <StoreAnalytics /> },
          // Settings hub — one tabbed page (General/Billing/Integrations/Staff/
          // Custom Fields/Content Types/Activity Log) replacing 6 separate
          // top-level pages, same "disconnect, don't delete" consolidation
          // InventoryHub already did for Inventory/Purchase Orders/Reorder/
          // Reports below. The raw `StoreSettings` component itself is now
          // only ever rendered embedded, as this hub's "General" tab.
          { path: 'settings/:tab?',                   element: <SettingsHub /> },
          { path: 'markets',                          element: <MarketsPage /> },
          { path: 'settings/customer-accounts/authentication',            element: <CustomerAuthenticationPage /> },
          { path: 'settings/customer-accounts/authentication/:provider', element: <CustomerSocialProviderPage /> },
          { path: 'staff',                           element: <StoreStaff /> },
          { path: 'account',                          element: <StoreAccountRoute /> },
          { path: 'categories',                       element: <StoreCategories /> },
          { path: 'collections',                      element: <StoreCollections /> },
          { path: 'files',                            element: <FilesLibrary /> },
          { path: 'faqs',                             element: <StoreFaqs /> },
          { path: 'plan-billing',                     element: <StorePlanBilling /> },
          { path: 'billing-activity',                 element: <StoreBillingActivity /> },
          // "Verify your business" lives in the Settings hub as its own tab;
          // this keeps the old URL (notification links, sellerRouting) working.
          { path: 'verification',                     element: <Navigate to="../settings/verification" replace /> },
          { path: 'storebuilder',                     element: <Navigate to="online-store/themes" replace /> },
          { path: 'online-store/themes',               element: <ThemeLibraryPage /> },
          { path: 'online-store/brand-kit',            element: <BrandKitPage /> },
          { path: 'online-store/popups',               element: <PopupsListPage /> },
          { path: 'online-store/popups/:id',           element: <PopupEditorPage /> },
          { path: 'online-store/offline-catalog',      element: <OfflineCatalogManager /> },
          // `:themeId` is carried in the URL for a real reason now — it used
          // to be a hardcoded theme name unconditionally, even while
          // editing another theme (or any other) store's theme, which is exactly
          // the kind of "as a developer I can't tell what's happening here"
          // confusion a real URL segment is supposed to prevent (matches
          // Shopify's own `/admin/themes/<id>/editor` convention). None of
          // the three pages below actually READ this param — each already
          // resolves the store's real active theme itself via
          // `apiGetStoreTheme(storeId)` — so this is purely a legibility fix,
          // not a functional one; `ThemeLibraryPage.tsx`'s links now build
          // this segment from the real `entry.id` instead of hardcoding it.
          // Customize / Edit Code / Header & Footer moved OUT of this array —
          // Phase 2 of the Online Store rebuild gives them their own
          // dedicated fullscreen editor shell (`ThemeEditorLayout`, no
          // dashboard sidebar/bell/switcher chrome), registered as a sibling
          // route below, next to `ThemeDemoPreview` (which already used this
          // same "not nested under StoreLayout" pattern for the identical
          // reason). See that route block's own comment.
          { path: 'online-store/pages',               element: <PagesPage /> },
          { path: 'online-store/menus',                element: <MenuManagerPage /> },
          { path: 'online-store/section-builder',      element: <SectionBuilderPage /> },
          { path: 'online-store/translations',         element: <TranslationsPage /> },
          { path: 'online-store/blog',                element: <BlogPage /> },
          { path: 'online-store/apps',                 element: <AppsPage /> },
          // Edited in Themes → Customize now (Header group / Featured products section).
          { path: 'online-store/announcement-bar',     element: <Navigate to="../online-store/themes" replace /> },
          { path: 'online-store/contact-messages',     element: <ContactMessages /> },
          { path: 'online-store/documents',            element: <StoreDocuments /> },
          { path: 'help',                             element: <StoreHelp /> },
          // Home-page title/description/social image now lives in one place
          // only: SEO → Store SEO (`SeoMetaForm` over the same
          // `apiGetStoreSeo`/`apiUpdateStoreSeo`). The duplicate
          // Online-Store→Preferences screen and its sidebar row are gone.
          { path: 'online-store/preferences',           element: <Navigate to="../seo/store" replace /> },
          { path: 'online-store/featured',             element: <Navigate to="../online-store/themes" replace /> },
          { path: 'returns',                          element: <StoreReturnList /> },
          { path: 'disputes',                         element: <DisputesList /> },
          { path: 'seo/:tab?',                        element: <StoreSEO /> },
          { path: 'reviews',                          element: <StoreReviews /> },
          { path: 'finance',                          element: <StoreFinance /> },
          { path: 'inventory/:tab?',                  element: <InventoryHub /> },
          { path: 'inventory/count/:countId',          element: <StockCountSession /> },
          { path: 'inventory/suppliers/:supplierId',   element: <SupplierDetailPage /> },
          { path: 'inventory/reports',                 element: <InventoryHub forcedTab="reports" /> },
          { path: 'growth/:tab?',                     element: <StoreGrowth /> },
          { path: 'forms',                            element: <Navigate to="../online-store/popups" replace /> }, // the signup popup now lives in Popups & banners
          { path: 'marketing/:tab?',                  element: <StoreMarketing /> },
          { path: 'discounts',                        element: <StoreDiscounts /> },
          { path: 'metafields',                       element: <MetafieldDefinitionsPage /> },
          { path: 'metaobjects',                      element: <MetaobjectTypesPage /> },
          { path: 'metaobjects/:definitionId',        element: <MetaobjectEntriesPage /> },
          { path: 'gift-cards',                       element: <StoreGiftCards /> },
          { path: 'loyalty',                          element: FEATURES.loyalty ? <StoreLoyalty /> : <Navigate to="../dashboard" replace /> },
          { path: 'integrations',                     element: <StoreIntegrations /> },
          { path: 'mobile-app',                       element: <Navigate to="../apps" replace /> },
          { path: 'activity',                         element: <Navigate to="../settings" replace /> },
          { path: 'followers',                        element: <Navigate to="../customer/list" replace /> },
          { path: 'pos-admin',                        element: <Navigate to="../dashboard" replace /> },
          { path: 'shipping',                         element: <Navigate to="../settings/shipping" replace /> },
          { path: 'messages',                         element: <SellerMessages /> },
          { path: '*',                                element: <StoreNotFound /> },
        ],
      },

      // ── Theme Library preview — deliberately OUTSIDE `StoreLayout` ─────
      // A storefront preview has to look like the real, finished storefront
      // a buyer would see — full-bleed, zero admin chrome. Nesting this
      // under `/store/:storeId`'s `StoreLayout` (as it used to be) wrapped
      // every preview in the seller's own dashboard sidebar/header, which is
      // exactly the "why is my dashboard showing inside the theme preview"
      // bug reported against the previous version of this route. Same
      // literal path as before (`/store/:storeId/online-store/themes/:themeId/preview`),
      // so the existing relative `<Link to={`${entry.id}/preview`}>` in
      // `ThemeLibraryPage.tsx` still resolves to this exact route — only
      // where it's registered in the tree changed, not the URL.
      { path: '/store/:storeId/online-store/themes/:themeId/preview', element: <ThemeDemoPreview /> },

      // ── Dedicated fullscreen Theme Editor (Phase 2) ────────────────────
      // Customize / Header & Footer / Edit Code — a distraction-free editor
      // shell, not a dashboard page with extra buttons. Deliberately NOT
      // nested under `StoreLayout` (same reasoning as `ThemeDemoPreview`
      // just above): no sidebar, no notification bell, no store switcher.
      // `ThemeEditorLayout` still resolves the identical `useStoreWorkspace()`
      // context via the same `StoreWorkspaceProvider` `StoreLayout` uses, so
      // none of these three pages needed any data-fetching change — only
      // their own top bar (`StorePageHeader` → `EditorTopBar`) changed.
      {
        path: '/store/:storeId/online-store/themes/:themeId',
        element: <ThemeEditorLayout />,
        children: [
          { path: 'customize',      element: <ThemeCustomizePage /> },
          { path: 'header-footer',  element: <ThemeHeaderFooterPage /> },
        ],
      },

      // Real, shareable "see this before it's live" link — public, no auth,
      // no dashboard chrome (same reasoning as the Theme Demo Preview route
      // right above). See `ThemeSharePreviewPage`'s own doc comment.
      { path: '/theme-preview/:storeId/:token', element: <ThemeSharePreviewPage /> },

      // ── Admin pages ───────────────────────────────────────────────────
      // Marketplace, Messaging, Leads, Banners and Marketing were removed
      // outright (not just hidden from nav, as they were before) — Solvexo
      // no longer runs as one admin-curated central marketplace, so an
      // admin-curated listing surface, buyer↔seller admin messaging, a
      // pending-store leads queue, and platform-wide marketplace-hero
      // banners/promotions all lost their reason to exist; see
      // AdminLayout.tsx's own comment for the full reasoning. Their routes,
      // lazy imports and AdminOverview quick-links are gone from here; the
      // five `AdminXxx.tsx` page files themselves are left on disk, fully
      // unreferenced, only because this session can't delete files directly.
      // On the superadmin host the screens live at the root (`/clients`, not `/admin/clients`); an old
      // `/admin/...` link is stripped by the route right below.
      ...(onSuperadminHost ? [{ path: '/admin/*', element: <StripAdminPrefix /> }] : []),
      {
        path: onSuperadminHost ? '/' : '/admin',
        element: <AdminLayout />,
        children: [
          { index: true,          element: <AdminOverview /> },
          { path: 'analytics',    element: <RequireRole role="admin"><AdminAnalytics /></RequireRole> },
          { path: 'saas-metrics', element: <RequireRole role="admin"><AdminSaasMetrics /></RequireRole> },
          { path: 'visitors',     element: <RequireRole role="admin"><AdminVisitors /></RequireRole> },
          { path: 'sales',        element: <RequireRole role="admin"><AdminSalesOps /></RequireRole> },
          { path: 'payroll',      element: <RequireRole role="admin"><AdminPayroll /></RequireRole> },
          { path: 'books',        element: <RequireRole role="admin"><AdminBooks /></RequireRole> },
          { path: 'invoices',     element: <RequireRole role="admin"><AdminInvoices /></RequireRole> },
          { path: 'invoices/:id', element: <RequireRole role="admin"><InvoiceDetail /></RequireRole> },
          { path: 'shopify-move/:storeId', element: <RequireRole role="admin"><AdminShopifyMove /></RequireRole> },
          { path: 'wordpress-move/:storeId', element: <RequireRole role="admin"><AdminWordPressMove /></RequireRole> },
          { path: 'sales/leads/:id', element: <RequireRole role="admin"><SalesLeadDetail /></RequireRole> },
          { path: 'sales/visits/new', element: <RequireRole role="admin"><VisitFormPage /></RequireRole> },
          { path: 'earnings',     element: <RequireRole role="admin"><MyEarnings /></RequireRole> },
          // "Users & Sellers" is now the "Clients" workspace — same seller
          // data, opening into a full per-client workspace instead of a
          // modal. Old URL redirected (bookmarks/deep-links still land
          // somewhere real) rather than 404ing — AdminUsers.tsx itself is
          // left on disk, unreferenced, same "disconnect, don't delete"
          // convention as the content-page redirects below.
          { path: 'users',        element: <Navigate to="../clients" replace /> },
          { path: 'clients',      element: <RequireRole role="admin"><AdminClients /></RequireRole> },
          { path: 'app-platform', element: <RequireRole role="admin"><AdminAppPlatform /></RequireRole> },
          { path: 'clients/:id',  element: <RequireRole role="admin"><AdminClientDetail /></RequireRole> },
          // Seller trust: business verification audit, review queue and enforcement.
          { path: 'kyb', element: <RequireRole role="admin"><AdminKyb /></RequireRole> },
          { path: 'seller-trust', element: <RequireRole role="admin"><AdminSellerTrust /></RequireRole> },
          { path: 'seller-trust/:storeId', element: <RequireRole role="admin"><SellerTrustReview /></RequireRole> },
          // Moderation is a tab inside Clients Manage now (AdminClients.tsx
          // renders AdminModeration directly, embedded) — not its own route.
          { path: 'moderation',   element: <Navigate to="../clients" replace /> },
          { path: 'activity-log', element: <RequireRole role="admin"><AdminActivityLog /></RequireRole> },
          { path: 'billing',      element: <AdminBilling /> },
          // Platform Plans live inside the Billing page
          // — old URL redirects rather than 404ing for
          // anyone with one bookmarked/linked, same convention as the
          // `users`→`clients` and `moderation`→`clients` redirects above.
          { path: 'platform-plans',element: <Navigate to="../billing" replace /> },
          { path: 'newsletter',   element: <AdminNewsletter /> },
          { path: 'finance',      element: <RequireRole role="admin"><AdminFinance /></RequireRole> },
          { path: 'fx-settings', element: <RequireRole role="admin"><AdminFxSettings /></RequireRole> },
          { path: 'commission-rules', element: <RequireRole role="admin"><AdminCommissionRules /></RequireRole> },
          { path: 'content',      element: <RequireRole role="admin"><AdminSiteContent /></RequireRole> },
          // Old individual URLs redirect to the consolidated page instead of
          // 404ing for anyone with one bookmarked/linked — same convention as
          // the store-workspace `verification`/`activity` redirects.
          { path: 'announcements',element: <Navigate to="../content" replace /> },
          { path: 'faqs',         element: <Navigate to="../content" replace /> },
          { path: 'contact',      element: <Navigate to="../content" replace /> },
          { path: 'testimonials', element: <Navigate to="../content" replace /> },
          { path: 'config',       element: <RequireRole role="admin"><AdminConfig /></RequireRole> },
          { path: 'settings',     element: <RequireRole role="admin"><AdminSettingsHub /></RequireRole> },
          { path: 'seo',          element: <RequireRole role="admin"><AdminSEO /></RequireRole> },
          { path: 'platform-coupons', element: <RequireRole role="admin"><AdminPlatformCoupons /></RequireRole> },
          { path: 'theme-catalog', element: <RequireRole role="admin"><AdminThemeCatalog /></RequireRole> },
          { path: 'store-app-requests', element: <RequireRole role="admin"><AdminStoreAppRequests /></RequireRole> },
          { path: '*',           element: <NotFoundPage variant="inline" /> },
        ],
      },

      // ── 404 ───────────────────────────────────────────────────────────
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], { basename: hostMode() === 'seller' || onSuperadminHost ? undefined : countryBasename(window.location.pathname) });

// Decided once at module load — the hostname doesn't change without a full
// page reload, so this never needs to be reactive. A `*.solvexo.store`
// subdomain resolves its slug synchronously here; an arbitrary connected
// Custom Domain (`isCustomDomainCandidate`) can't be resolved synchronously
// (it needs a real DNS-backed lookup), so it's routed into the SAME
// storefront tree and resolved asynchronously once mounted — see
// `StorefrontLayout.tsx`.
const isStorefront = !!(getStoreSlugFromHost() || isCustomDomainCandidate());
// Platform site only: remember the country in the URL (the edge middleware keeps sending the visitor there).
if (!isStorefront && !['seller', 'superadmin'].includes(hostMode())) rememberCountry(countryFromPathname(window.location.pathname));
export const router = isStorefront ? storefrontRouter : mainRouter;
if (!isStorefront) { void loadBuyerLayout(); void loadPublicLayout(); }
