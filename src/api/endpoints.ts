// ── API Endpoints ─────────────────────────────────────────────────────────────
// All endpoint paths in one place.
// Base URL is loaded from VITE_API_URL in .env via the Axios client.
// ─────────────────────────────────────────────────────────────────────────────

export const ENDPOINTS = {

  // ── USERS (self-service account management) ──────────────────────────────
  USERS: {
    CHANGE_PASSWORD: '/api/users/change-password',
    DELETE_ACCOUNT:  '/api/users/profile',

    // Admin — sellers directory (+ per-store customers, see below)
    ADMIN: {
      STATS:     '/api/admin/users/stats',
      LIST:      '/api/admin/users',
      EXPORT:    '/api/admin/users/export',
      GET_BY_ID: (role: string, id: string) => `/api/admin/users/${role}/${id}`,
      SUSPEND:   (role: string, id: string) => `/api/admin/users/${role}/${id}/suspend`,
      UNSUSPEND: (role: string, id: string) => `/api/admin/users/${role}/${id}/unsuspend`,
      // Per-store — a store's own customers (buyers), and single-store
      // suspend independent of the seller account. See AdminUsersService's
      // class doc comment for why buyers live here, not on the top-level list.
      STORE_CUSTOMERS:  (storeId: string) => `/api/admin/users/stores/${storeId}/customers`,
      BLOCK_CUSTOMER:   (storeId: string, buyerId: string) => `/api/admin/users/stores/${storeId}/customers/${buyerId}/block`,
      UNBLOCK_CUSTOMER: (storeId: string, buyerId: string) => `/api/admin/users/stores/${storeId}/customers/${buyerId}/unblock`,
      SUSPEND_STORE:    (storeId: string) => `/api/admin/users/stores/${storeId}/suspend`,
      UNSUSPEND_STORE:  (storeId: string) => `/api/admin/users/stores/${storeId}/unsuspend`,
    },
  },

  // ── CLIENTS (Admin — the "Clients" workspace: one seller/business + every
  // store they own, composed from Users/Analytics/Finance/platform-plans
  // rather than a seller-by-seller trip across 5 separate admin pages) ──────
  CLIENTS: {
    OVERVIEW:   (sellerId: string) => `/api/admin/clients/${sellerId}/overview`,
    FINANCE:    (sellerId: string) => `/api/admin/clients/${sellerId}/finance`,
    MODERATION: (sellerId: string) => `/api/admin/clients/${sellerId}/moderation`,
    ACTIVITY:   (sellerId: string) => `/api/admin/clients/${sellerId}/activity`,
    HEALTH:        '/api/admin/clients/health',
    HEALTH_EXPORT: '/api/admin/clients/health/export',
    STORE_HEALTH:  (storeId: string) => `/api/admin/clients/health/store/${storeId}`,
    BUSINESS_PROFILE: (sellerId: string) => `/api/admin/clients/${sellerId}/business-profile`,
  },

  // ── SELLER TRUST (Admin — business verification audit, review queue,
  // NTN checks, payout holds, reminders and the enforcement switch) ────────
  SELLER_TRUST: {
    SUMMARY:      '/api/admin/seller-trust/summary',
    STORES:       '/api/admin/seller-trust/stores',
    EXPORT:       '/api/admin/seller-trust/stores/export',
    STORE:        (storeId: string) => `/api/admin/seller-trust/stores/${storeId}`,
    UNDER_REVIEW: (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/under-review`,
    APPROVE:      (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/approve`,
    REJECT:       (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/reject`,
    REQUEST_INFO: (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/request-info`,
    NTN_CHECK:    (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/ntn-check`,
    PAYOUT_HOLD:  (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/payout-hold`,
    CHANGE_APPROVE: (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/change/approve`,
    CHANGE_REJECT:  (storeId: string) => `/api/admin/seller-trust/stores/${storeId}/change/reject`,
    REMIND:       '/api/admin/seller-trust/remind',
    SETTINGS:     '/api/admin/seller-trust/settings',
  },

  // ── PLATFORM CONFIG (Admin) ────────────────────────────────────────────────
  PLATFORM_CONFIG: {
    GET:                  '/api/admin/platform-config',
    UPDATE_FEATURE_FLAGS: '/api/admin/platform-config/feature-flags',
    UPDATE_AI:            '/api/admin/platform-config/ai',
    UPDATE_EMAIL:         '/api/admin/platform-config/email',
    UPDATE_MAINTENANCE:   '/api/admin/platform-config/maintenance',
    UPDATE_PLACEMENT_LIMITS: '/api/admin/platform-config/placement-limits',
    UPDATE_PROMOTION_PRICING: '/api/admin/platform-config/promotion-pricing',
    UPDATE_PAYOUT: '/api/admin/platform-config/payout',
    UPDATE_MANUAL_PAYMENT: '/api/admin/platform-config/manual-payment',
    UPDATE_FX: '/api/admin/platform-config/fx',

    // Dynamic, admin-managed currency list ("Markets") — see
    // AdminConfigService's getEnabledCurrencies/addCurrency/updateCurrencyBand/
    // removeCurrency/enableAllCurrencies doc comments.
    CURRENCIES: '/api/admin/platform-config/currencies',
    CURRENCIES_ENABLE_ALL: '/api/admin/platform-config/currencies/enable-all',
    CURRENCY_BAND: (code: string) => `/api/admin/platform-config/currencies/${code}`,
    CURRENCY_RETRY_STRIPE: (code: string) => `/api/admin/platform-config/currencies/${code}/retry-stripe`,
  },

  // ── EXCHANGE RATE ───────────────────────────────────────────────────────────
  EXCHANGE_RATE: {
    CURRENT: '/api/exchange-rate/current',
    ADMIN_HISTORY: '/api/admin/fx/history',
    ADMIN_STALENESS: '/api/admin/fx/staleness',
    ADMIN_OVERRIDE: '/api/admin/fx/override',
  },

  // ── MANUAL BANK TRANSFER (buyer, Pakistan track) ───────────────────────────
  // Settles into the SELLER's own bank account (see STORE_INTEGRATIONS 'bank_transfer'
  // provider) — review/approve is a per-store seller action below, not a platform-admin one.
  MANUAL_PAYMENT: {
    BANK_DETAILS: '/api/payment/manual-transfer/bank-details',
    SUBMIT:       '/api/payment/manual-transfer/submit',
    LIST_MINE:    '/api/payment/manual-transfer',
    STATUS:       (proofId: string) => `/api/payment/manual-transfer/${proofId}`,
    REUPLOAD:     (proofId: string) => `/api/payment/manual-transfer/${proofId}/reupload`,

    SELLER: {
      LIST:    (storeId: string) => `/api/store/${storeId}/manual-payments`,
      GET:     (storeId: string, proofId: string) => `/api/store/${storeId}/manual-payments/${proofId}`,
      APPROVE: (storeId: string, proofId: string) => `/api/store/${storeId}/manual-payments/${proofId}/approve`,
      REJECT:  (storeId: string, proofId: string) => `/api/store/${storeId}/manual-payments/${proofId}/reject`,
    },
  },

  // ── COMMISSION RULES (admin-managed seller commission overrides) ──────────
  COMMISSION_RULES: {
    GLOBAL:         '/api/admin/commission-rules/global',
    GLOBAL_HISTORY: '/api/admin/commission-rules/global/history',
    SELLERS:        '/api/admin/commission-rules/sellers',
    RESOLVE:        (storeId: string) => `/api/admin/commission-rules/sellers/${storeId}`,
    // GET has an /override suffix (returns the current override row); PUT/DELETE act on the bare :storeId route — these are NOT the same path.
    SELLER_OVERRIDE_GET: (storeId: string) => `/api/admin/commission-rules/sellers/${storeId}/override`,
    SELLER_OVERRIDE_SET: (storeId: string) => `/api/admin/commission-rules/sellers/${storeId}`,
    SELLER_HISTORY:  (storeId: string) => `/api/admin/commission-rules/sellers/${storeId}/history`,
  },

  // ── ANNOUNCEMENTS (Admin) ───────────────────────────────────────────────────
  ANNOUNCEMENTS: {
    LIST:       '/api/admin/announcements',
    CREATE:     '/api/admin/announcements',
    UPDATE:     (id: string) => `/api/admin/announcements/${id}`,
    SET_STATUS: (id: string) => `/api/admin/announcements/${id}/status`,
    DELETE:     (id: string) => `/api/admin/announcements/${id}`,
  },

  // ── NEWSLETTER (public) ─────────────────────────────────────────────────────
  NEWSLETTER: {
    SUBSCRIBE: '/api/newsletter/subscribe',
    SUBSCRIBE_ME: '/api/newsletter/subscribe-me',
    // Seller — a store's own subscriber list
    STORE_SUBSCRIBERS:       (storeId: string) => `/api/newsletter/stores/${storeId}/subscribers`,
    STORE_SUBSCRIBERS_EXPORT:(storeId: string) => `/api/newsletter/stores/${storeId}/subscribers/export`,
    STORE_SUBSCRIBER:        (storeId: string, id: string) => `/api/newsletter/stores/${storeId}/subscribers/${id}`,
    // Admin — Solvexo's own platform list + broadcasts
    ADMIN_SUBSCRIBERS:        '/api/admin/newsletter/subscribers',
    ADMIN_SUBSCRIBERS_EXPORT: '/api/admin/newsletter/subscribers/export',
    ADMIN_SUBSCRIBER:         (id: string) => `/api/admin/newsletter/subscribers/${id}`,
    ADMIN_BROADCASTS:         '/api/admin/newsletter/broadcasts',
  },

  // ── MARKETING AUTOMATIONS ───────────────────────────────────────────────────
  MARKETING_AUTOMATIONS: {
    SETTINGS:      (storeId: string) => `/api/marketing-automations/${storeId}/settings`,
    STATS:         (storeId: string) => `/api/marketing-automations/${storeId}/stats`,
    TEST:          (storeId: string, section: string) => `/api/marketing-automations/${storeId}/test/${section}`,
    PUBLIC_CONFIG: (storeId: string) => `/api/marketing-automations/public/${storeId}`,
    BACK_IN_STOCK: '/api/marketing-automations/back-in-stock',
  },

  // ── MARKETING FLOWS (seller-built multi-step email flows) ───────────────────
  MARKETING_FLOWS: {
    LIST:   (storeId: string) => `/api/marketing-flows/${storeId}`,
    ONE:    (storeId: string, id: string) => `/api/marketing-flows/${storeId}/${id}`,
    STATUS: (storeId: string, id: string) => `/api/marketing-flows/${storeId}/${id}/status`,
    TEST:   (storeId: string, id: string) => `/api/marketing-flows/${storeId}/${id}/test`,
  },

  // ── CONTENT MODERATION (Admin) ──────────────────────────────────────────────
  MODERATION: {
    STATS:   '/api/admin/moderation/stats',
    QUEUE:   '/api/admin/moderation/queue',
    REVIEW:  (id: string) => `/api/admin/moderation/${id}/review`,
    APPROVE: (id: string) => `/api/admin/moderation/${id}/approve`,
    REMOVE:  (id: string) => `/api/admin/moderation/${id}/remove`,
  },

  // ── AUTH ───────────────────────────────────────────────────────────────────
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    SOCIAL_LOGIN: '/api/auth/social-login',
    GUEST: '/api/auth/guest',
    GUEST_CONTACT: '/api/auth/guest/contact',
    VERIFY_OTP: '/api/auth/verifyOtp',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
    RESET_PASSWORD: '/api/auth/reset-password',
    // Read-only OTP check for the forgot-password flow — lets the OTP-entry
    // screen reject a wrong/expired code immediately instead of only finding
    // out after the user has already typed a new password on the next screen.
    // Never marks the code used, so reset-password's own validation of the
    // same otp still runs and still matters.
    VERIFY_RESET_OTP: '/api/auth/verify-reset-otp',
    REFRESH_TOKEN: '/api/auth/refresh',
    GET_PROFILE: '/api/auth/getprofile',
    EDIT_PROFILE: '/api/auth/edit-profile',
    RESEND_OTP: '/api/auth/resend-otp',
    LOGOUT: '/api/auth/logout',
    LOGOUT_ALL: '/api/auth/logout-all',
    DETECT_COUNTRY: '/api/auth/detect-country',
  },

  // ── NOTIFICATIONS ──────────────────────────────────────────────────────────
  NOTIFICATIONS: {
    LIST: '/api/notifications',
    UNREAD_COUNT: '/api/notifications/unread-count',
    PREFERENCES: '/api/notifications/preferences',
    UPDATE_PREFERENCES: '/api/notifications/preferences',
    REGISTER_DEVICE_TOKEN: '/api/notifications/device-token',
    REMOVE_DEVICE_TOKEN: '/api/notifications/device-token',
    MARK_ALL_READ: '/api/notifications/read-all',
    MARK_READ: (id: string) => `/api/notifications/${id}/read`,
    REMOVE: (id: string) => `/api/notifications/${id}`,
  },

  // ── CATEGORIES ────────────────────────────────────────────────────────────
  CATEGORIES: {
    ADD:       '/api/categories/add-category',
    TREE:      '/api/categories/category-tree',
    SELLER_TREE: (storeId: string) => `/api/categories/store/${storeId}/category-tree`,
    GET_BY_ID: (id: string) => `/api/categories/category/${id}`,
    UPDATE:    (id: string) => `/api/categories/category/${id}`,
    DELETE:    (id: string) => `/api/categories/category/${id}`,
  },

  // ── STORE ─────────────────────────────────────────────────────────────────
  STORE: {
    CREATE: '/api/store/create-store',
    UPDATE: '/api/store/update-store',
    GET_BY_ID: (id: string) => `/api/store/getStoreById/${id}`,
    MY_STORES: '/api/store/my-stores',
    ENABLED_CURRENCIES: '/api/store/public/enabled-currencies',
    SUGGEST_LOCATION: '/api/store/suggest-location',
    SELLER_PROFILES: '/api/store/seller-profiles',
    PERSONALIZATION: (storeId: string) => `/api/store/${storeId}/personalization`,
    TRAFFIC_SETUP: (storeId: string) => `/api/store/${storeId}/traffic-setup`,
    SUGGEST_LOCATION_FOR_STORE: (storeId: string) => `/api/store/public/${storeId}/suggest-location`,
    PUBLIC_MARKETS: (storeId: string) => `/api/public/store-markets/${storeId}`,
    PUBLIC_MARKET_PRICES: (storeId: string, marketId: string) => `/api/public/store-markets/${storeId}/${marketId}/prices`,
    DOMAINS:         (storeId: string) => `/api/store/${storeId}/domains`,
    DOMAIN_PRIMARY:  (storeId: string) => `/api/store/${storeId}/domains/primary`,
    DOMAIN_ITEM:     (storeId: string, domain: string) => `/api/store/${storeId}/domains/${encodeURIComponent(domain)}`,
    DOMAIN_VERIFY:   (storeId: string, domain: string) => `/api/store/${storeId}/domains/${encodeURIComponent(domain)}/verify`,
    DOMAIN_GUIDE:    (storeId: string, domain: string) => `/api/store/${storeId}/domains/${encodeURIComponent(domain)}/guide`,
    RESOLVE_DOMAIN: '/api/store/public/resolve-domain',
    PUBLIC_BOOTSTRAP: '/api/store/public/bootstrap',
    PRIVACY:       (storeId: string) => `/api/store/${storeId}/privacy`,
    SIDEBAR_THEME: (storeId: string) => `/api/store/${storeId}/sidebar-theme`,
    PRIVACY_REQUEST_SUBMIT:   (storeId: string) => `/api/store/public/${storeId}/privacy-requests`,
    PRIVACY_REQUEST_COMPLETE: (storeId: string, requestId: string) => `/api/store/${storeId}/privacy-requests/${requestId}/complete`,
    VERIFY_PASSWORD: (storeId: string) => `/api/store/${storeId}/storefront-password/verify`,
    ROBOTS_TXT:    (storeId: string) => `/api/store/${storeId}/robots-txt`,
    // Solvexo's own single POS app — a single, already-published, PAID
    // Google Play listing. Google Play collects payment directly from the
    // merchant on install, so there's nothing to buy/gate on our side: this
    // just returns the listing URL (Android only for now) to render as a
    // QR code/link. No Stripe here — distinct from STORE_APP_REQUESTS below,
    // which is the white-label per-store app and does use Stripe.
    POS_APP_INFO: '/api/store/pos-app-info',
    PINNED_PRODUCTS: (storeId: string) => `/api/store/${storeId}/pinned-products`,
    ANNOUNCEMENT:    (storeId: string) => `/api/store/${storeId}/announcement`,
    ANNOUNCEMENT_DRAFT:   (storeId: string) => `/api/store/${storeId}/announcement/draft`,
    ANNOUNCEMENT_PUBLISH: (storeId: string) => `/api/store/${storeId}/announcement/publish`,
    VERIFICATION:              (storeId: string) => `/api/store/${storeId}/verification`,
    VERIFICATION_REQUIREMENTS: (storeId: string) => `/api/store/${storeId}/verification/requirements`,
    VERIFICATION_DOCUMENTS:    (storeId: string) => `/api/store/${storeId}/verification/documents`,
    VERIFICATION_SUBMIT:       (storeId: string) => `/api/store/${storeId}/verification/submit`,
    VERIFICATION_CHANGE:       (storeId: string) => `/api/store/${storeId}/verification/change`,
    /** Store-independent — used by onboarding before a store exists. */
    VERIFICATION_REQUIREMENTS_PREVIEW: '/api/store/verification/requirements-preview',

    // Builder
    SAVE_BUILDER_CONFIG: '/api/store/save-builder-config',
    GET_BUILDER_CONFIG: (storeId: string) => `/api/store/builder-config/${storeId}`,

    // Public storefront
    PUBLIC_BY_SLUG: (slug: string) => `/api/store/public/${slug}`,
    PUBLIC_PRODUCTS: (storeId: string) => `/api/store/public/${storeId}/products`,
    PUBLIC_FILTERS:  (storeId: string) => `/api/store/public/${storeId}/filters`,
    // Public store browse/discovery — note: 'public' and 'public/top' must stay
    // registered before PUBLIC_BY_SLUG on the backend or they'd be swallowed by it.
    PUBLIC_LIST: '/api/store/public',
    PUBLIC_TOP:  '/api/store/public/top',
    PUBLIC_PLATFORM_STATS: '/api/store/public/platform-stats',

    // Follow

    // Customers (staff-facing — only people who ordered from this store)
    CUSTOMERS: {
      LIST:          (storeId: string) => `/api/store/${storeId}/customers`,
      CREATE:        (storeId: string) => `/api/store/${storeId}/customers`,
      EXPORT:        (storeId: string) => `/api/store/${storeId}/customers/export`,
      BULK_TAG:      (storeId: string) => `/api/store/${storeId}/customers/bulk-tag`,
      BULK_ARCHIVE:  (storeId: string) => `/api/store/${storeId}/customers/bulk-archive`,
      BULK_MARKETING: (storeId: string) => `/api/store/${storeId}/customers/bulk-marketing`,
      MERGE:         (storeId: string) => `/api/store/${storeId}/customers/merge`,
      UPDATE:        (storeId: string, customerId: string) => `/api/store/${storeId}/customers/${customerId}`,
      UPDATE_META:   (storeId: string, customerId: string) => `/api/store/${storeId}/customers/${customerId}/meta`,
      EXPORT_DATA:   (storeId: string, customerId: string) => `/api/store/${storeId}/customers/${customerId}/export-data`,
      ERASE_DATA:    (storeId: string, customerId: string) => `/api/store/${storeId}/customers/${customerId}/erase-data`,
    },
  },

  BRANDS: {
    PUBLIC: (storeId: string) => `/api/brands/public/${storeId}`,
    LIST:   (storeId: string) => `/api/brands/${storeId}`,
    DELETE: (storeId: string, brandId: string) => `/api/brands/${storeId}/${brandId}`,
  },

  // ── COLLECTIONS (named, curated per-store product groupings) ────────────
  COLLECTIONS: {
    LIST:            (storeId: string) => `/api/collections/${storeId}`,
    CREATE:          (storeId: string) => `/api/collections/${storeId}`,
    GET:             (storeId: string, collectionId: string) => `/api/collections/${storeId}/${collectionId}`,
    UPDATE:          (storeId: string, collectionId: string) => `/api/collections/${storeId}/${collectionId}`,
    UPDATE_PRODUCTS: (storeId: string, collectionId: string) => `/api/collections/${storeId}/${collectionId}/products`,
    DELETE:          (storeId: string, collectionId: string) => `/api/collections/${storeId}/${collectionId}`,
    FOR_PRODUCT:     (storeId: string, productId: string) => `/api/collections/${storeId}/for-product/${productId}`,
    PUBLIC_LIST:    (storeId: string) => `/api/public/collections/${storeId}`,
    PUBLIC_GET:      (storeId: string, slugOrId: string) => `/api/public/collections/${storeId}/${slugOrId}`,
  },

  // ── STORE THEME (navbar/footer/colors — replaces STORE.SAVE_BUILDER_CONFIG) ─
  STORE_THEME: {
    GET:            (storeId: string) => `/api/store-theme/${storeId}`,
    DRAFT:          (storeId: string) => `/api/store-theme/${storeId}/draft`,
    PUBLISH:        (storeId: string) => `/api/store-theme/${storeId}/publish`,
    REVERT_DRAFT:   (storeId: string) => `/api/store-theme/${storeId}/revert-draft`,
    VERSIONS:       (storeId: string) => `/api/store-theme/${storeId}/versions`,
    RESTORE_VERSION: (storeId: string, versionId: string) => `/api/store-theme/${storeId}/versions/${versionId}/restore`,
    UPDATE_THEME:   (storeId: string) => `/api/store-theme/${storeId}/theme`,
    UPDATE_HEADER:  (storeId: string) => `/api/store-theme/${storeId}/header`,
    UPDATE_FOOTER:  (storeId: string) => `/api/store-theme/${storeId}/footer`,
    UPDATE_IDENTITY_BANNER: (storeId: string) => `/api/store-theme/${storeId}/identity-banner`,
    COLOR_SCHEMES:       (storeId: string) => `/api/store-theme/${storeId}/color-schemes`,
    DELETE_COLOR_SCHEME: (storeId: string, schemeId: string) => `/api/store-theme/${storeId}/color-schemes/${schemeId}`,
    APPLY_COLOR_SCHEME:  (storeId: string, schemeId: string) => `/api/store-theme/${storeId}/color-schemes/${schemeId}/apply`,
    BRAND_KIT:           (storeId: string) => `/api/store-theme/${storeId}/brand-kit`,
    BRAND_KIT_LOCK:      (storeId: string) => `/api/store-theme/${storeId}/brand-kit/lock`,
    BRAND_KIT_HISTORY:   (storeId: string) => `/api/store-theme/${storeId}/brand-kit/history`,
    BRAND_KIT_RESTORE:   (storeId: string) => `/api/store-theme/${storeId}/brand-kit/restore`,
    PUBLIC:         (storeId: string) => `/api/public/store-theme/${storeId}`,
    // ── Theme Library (installed theme instances) ──
    LIST_INSTALLED: (storeId: string) => `/api/store-theme/${storeId}/installed`,
    INSTALL:        (storeId: string) => `/api/store-theme/${storeId}/install`,
    ACTIVATE:       (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}/activate`,
    CARRY_CONTENT:  (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}/carry-content`,
    CARRY_PREVIEW:  (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}/carry-content/preview`,
    UNINSTALL:      (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}`,
    APPLY:          (storeId: string, themeDefinitionId: string) => `/api/store-theme/${storeId}/apply/${themeDefinitionId}`,
    INSTALL_CATALOG: (storeId: string, definitionId: string) => `/api/store-theme/${storeId}/catalog/${definitionId}/install`,
    UPDATE_CATALOG: (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}/catalog-update`,
    DUPLICATE:      (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}/duplicate`,
    RENAME:         (storeId: string, installedThemeId: string) => `/api/store-theme/${storeId}/installed/${installedThemeId}/name`,
    PREVIEW_LINK:      (storeId: string) => `/api/store-theme/${storeId}/preview-link`,
    PREVIEW_BY_TOKEN:  (storeId: string, token: string) => `/api/public/store-theme/${storeId}/preview/${token}`,
  },

  // ── THEME CATALOG (admin-curated marketplace of theme definitions) ─────────
  THEME_CATALOG: {
    PUBLIC_LIST:  () => `/api/public/theme-catalog`,
    PUBLIC_GET:   (slug: string) => `/api/public/theme-catalog/${slug}`,
    ADMIN_LIST:   () => `/api/admin/theme-catalog`,
    ADMIN_GET:    (id: string) => `/api/admin/theme-catalog/${id}`,
    ADMIN_CREATE: () => `/api/admin/theme-catalog`,
    ADMIN_UPDATE: (id: string) => `/api/admin/theme-catalog/${id}`,
    ADMIN_SET_STATUS:   (id: string) => `/api/admin/theme-catalog/${id}/status`,
    ADMIN_SET_FEATURED: (id: string) => `/api/admin/theme-catalog/${id}/featured`,
    ADMIN_UPLOAD_LIQUID: (id: string) => `/api/admin/theme-catalog/${id}/liquid`,
  },

  // ── STORE PAGES (home + custom pages, each composed of sections/blocks) ────
  STORE_PAGES: {
    LIST:             (storeId: string) => `/api/store-pages/${storeId}`,
    GET:              (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}`,
    CREATE:           (storeId: string) => `/api/store-pages/${storeId}`,
    UPDATE:           (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}`,
    UPDATE_SECTIONS:  (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/sections`,
    DRAFT:            (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/draft`,
    PUBLISH:          (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/publish`,
    UNPUBLISH:        (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/unpublish`,
    REVERT_DRAFT:     (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/revert-draft`,
    DUPLICATE:        (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/duplicate`,
    POLICY_TEMPLATE:  (storeId: string, policyType: string) => `/api/store-pages/${storeId}/policies/${policyType}/template`,
    DELETE:           (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}`,
    VERSIONS:         (storeId: string, pageId: string) => `/api/store-pages/${storeId}/${pageId}/versions`,
    RESTORE_VERSION:  (storeId: string, pageId: string, versionId: string) => `/api/store-pages/${storeId}/${pageId}/versions/${versionId}/restore`,

    PUBLIC_HOME: (storeId: string) => `/api/public/store-pages/${storeId}/home`,
    PUBLIC_LIST: (storeId: string) => `/api/public/store-pages/${storeId}/list`,
    PUBLIC_PAGE: (storeId: string, slug: string) => `/api/public/store-pages/${storeId}/page/${slug}`,
  },

  // ── ADMIN SHIPPING ZONES (platform-wide rate table by country/province/city) ──
  ADMIN_SHIPPING_ZONES: {
    LIST:   '/api/admin/shipping-zones',
    CREATE: '/api/admin/shipping-zones',
    UPDATE: (zoneId: string) => `/api/admin/shipping-zones/${zoneId}`,
    DELETE: (zoneId: string) => `/api/admin/shipping-zones/${zoneId}`,
  },

  // ── STORE SHIPPING ZONES (a seller's own zones/local-delivery rates) ──────
  STORE_SHIPPING_ZONES: {
    LIST:   (storeId: string) => `/api/shipping-zones/store/${storeId}`,
    CREATE: (storeId: string) => `/api/shipping-zones/store/${storeId}`,
    UPDATE: (storeId: string, zoneId: string) => `/api/shipping-zones/store/${storeId}/${zoneId}`,
    DELETE: (storeId: string, zoneId: string) => `/api/shipping-zones/store/${storeId}/${zoneId}`,
  },

  // ── STORE SHIPPING PROFILES (Shopify shipping profiles: rates per product group + ship-from locations) ──
  STORE_SHIPPING_PROFILES: {
    LIST:     (storeId: string) => `/api/store/${storeId}/shipping-profiles`,
    CREATE:   (storeId: string) => `/api/store/${storeId}/shipping-profiles`,
    UPDATE:   (storeId: string, profileId: string) => `/api/store/${storeId}/shipping-profiles/${profileId}`,
    DELETE:   (storeId: string, profileId: string) => `/api/store/${storeId}/shipping-profiles/${profileId}`,
    PRODUCTS: (storeId: string) => `/api/store/${storeId}/shipping-profiles/products`,
    ASSIGN:   (storeId: string, profileId: string) => `/api/store/${storeId}/shipping-profiles/${profileId}/products`,
  },

  // ── STORE SHIPPING CARRIERS (a seller's own named carrier list) ───────────
  STORE_SHIPPING_CARRIERS: {
    LIST:   (storeId: string) => `/api/shipping-carriers/${storeId}`,
    CREATE: (storeId: string) => `/api/shipping-carriers/${storeId}`,
    UPDATE: (storeId: string, carrierId: string) => `/api/shipping-carriers/${storeId}/${carrierId}`,
    DELETE: (storeId: string, carrierId: string) => `/api/shipping-carriers/${storeId}/${carrierId}`,
  },

  // ── COLLECTION TEMPLATE (singleton per store — the section-editable layout
  // every /collections/:slugOrId browse page renders through) ────────────────
  COLLECTION_TEMPLATE: {
    GET:             (storeId: string) => `/api/collection-template/${storeId}`,
    DRAFT:           (storeId: string) => `/api/collection-template/${storeId}/draft`,
    UPDATE_SECTIONS: (storeId: string) => `/api/collection-template/${storeId}/sections`,
    PUBLISH:         (storeId: string) => `/api/collection-template/${storeId}/publish`,
    REVERT_DRAFT:    (storeId: string) => `/api/collection-template/${storeId}/revert-draft`,
    VERSIONS:        (storeId: string) => `/api/collection-template/${storeId}/versions`,
    RESTORE_VERSION: (storeId: string, versionId: string) => `/api/collection-template/${storeId}/versions/${versionId}/restore`,
    LIST_TEMPLATES:  (storeId: string) => `/api/collection-template/${storeId}/templates`,
    DELETE_TEMPLATE: (storeId: string, templateKey: string) => `/api/collection-template/${storeId}/templates/${templateKey}`,

    PUBLIC: (storeId: string) => `/api/public/collection-template/${storeId}`,
  },

  // ── STORE BLOG ───────────────────────────────────────────────────────────
  STORE_BLOG: {
    LIST:            (storeId: string, blogId?: string) => `/api/store-blog/${storeId}${blogId ? `?blogId=${blogId}` : ''}`,
    GET:             (storeId: string, postId: string) => `/api/store-blog/${storeId}/${postId}`,
    CREATE:          (storeId: string) => `/api/store-blog/${storeId}`,
    UPDATE:          (storeId: string, postId: string) => `/api/store-blog/${storeId}/${postId}`,
    UPDATE_CONTENT:  (storeId: string, postId: string) => `/api/store-blog/${storeId}/${postId}/content`,
    PUBLISH:         (storeId: string, postId: string) => `/api/store-blog/${storeId}/${postId}/publish`,
    UNPUBLISH:       (storeId: string, postId: string) => `/api/store-blog/${storeId}/${postId}/unpublish`,
    DELETE:          (storeId: string, postId: string) => `/api/store-blog/${storeId}/${postId}`,

    PUBLIC_LIST: (storeId: string, blogSlug?: string) => `/api/public/store-blog/${storeId}${blogSlug ? `?blog=${blogSlug}` : ''}`,
    PUBLIC_POST: (storeId: string, slug: string) => `/api/public/store-blog/${storeId}/${slug}`,
    PUBLIC_COMMENTS: (storeId: string, postId: string) => `/api/public/store-blog/${storeId}/${postId}/comments`,

    BLOGS_LIST_CREATE: (storeId: string) => `/api/store-blog/${storeId}/blogs`,
    BLOG_UPDATE_DELETE: (storeId: string, blogId: string) => `/api/store-blog/${storeId}/blogs/${blogId}`,
    COMMENTS_LIST: (storeId: string, status?: string) => `/api/store-blog/${storeId}/comments${status ? `?status=${status}` : ''}`,
    COMMENT_MODERATE_DELETE: (storeId: string, commentId: string) => `/api/store-blog/${storeId}/comments/${commentId}`,
  },

  // ── ACTIVITY LOG ──────────────────────────────────────────────────────────
  ACTIVITY_LOG: {
    LIST:     (storeId: string) => `/api/activity-log/${storeId}`,
    STATS:    (storeId: string) => `/api/activity-log/${storeId}/stats`,
    EXPORT:   (storeId: string) => `/api/activity-log/${storeId}/export`,
    TIMELINE: (storeId: string, targetId: string) => `/api/activity-log/${storeId}/timeline/${targetId}`,
  },

  // ── ACTIVITY LOG (Admin, platform-wide) ─────────────────────────────────────
  ADMIN_ACTIVITY_LOG: {
    LIST:     '/api/admin/activity-log',
    STATS:    '/api/admin/activity-log/stats',
    EXPORT:   '/api/admin/activity-log/export',
    TIMELINE: (targetId: string) => `/api/admin/activity-log/timeline/${targetId}`,
  },

  // ── MARKETING ─────────────────────────────────────────────────────────────
  MARKETING: {
    COUPONS: {
      CREATE: (storeId: string) => `/api/marketing/${storeId}/coupons`,
      LIST:   (storeId: string) => `/api/marketing/${storeId}/coupons`,
      UPDATE: (storeId: string, couponId: string) => `/api/marketing/${storeId}/coupons/${couponId}`,
      DELETE: (storeId: string, couponId: string) => `/api/marketing/${storeId}/coupons/${couponId}`,
    },

    // Admin — platform-issued coupons
    ADMIN: {

      COUPONS: {
        CREATE: '/api/admin/marketing/coupons',
        LIST:   '/api/admin/marketing/coupons',
        UPDATE: (id: string) => `/api/admin/marketing/coupons/${id}`,
        DELETE: (id: string) => `/api/admin/marketing/coupons/${id}`,
      },
    },
  },

  // ── LOYALTY & REWARDS ─────────────────────────────────────────────────────
  LOYALTY: {
    OVERVIEW:      (storeId: string) => `/api/loyalty/${storeId}/overview`,
    PROGRAM:       (storeId: string) => `/api/loyalty/${storeId}/program`,
    EARNING_RULES: (storeId: string) => `/api/loyalty/${storeId}/earning-rules`,
    TIERS:         (storeId: string) => `/api/loyalty/${storeId}/tiers`,
    MEMBERS:       (storeId: string) => `/api/loyalty/${storeId}/members`,
    MEMBER_TRANSACTIONS: (storeId: string, memberId: string) => `/api/loyalty/${storeId}/members/${memberId}/transactions`,
    AWARD_POINTS:  (storeId: string, memberId: string) => `/api/loyalty/${storeId}/members/${memberId}/award`,
    REWARDS: {
      CREATE: (storeId: string) => `/api/loyalty/${storeId}/rewards`,
      LIST:   (storeId: string) => `/api/loyalty/${storeId}/rewards`,
      MANAGE: (storeId: string) => `/api/loyalty/${storeId}/rewards/manage`,
      UPDATE: (storeId: string, rewardId: string) => `/api/loyalty/${storeId}/rewards/${rewardId}`,
      DELETE: (storeId: string, rewardId: string) => `/api/loyalty/${storeId}/rewards/${rewardId}`,
    },
    MY_BALANCE: (storeId: string) => `/api/loyalty/${storeId}/my-balance`,
    REDEEM:     (storeId: string) => `/api/loyalty/${storeId}/redeem`,
    MY_BIRTHDAY: (storeId: string) => `/api/loyalty/${storeId}/my-birthday`,
    MY_REFERRAL_CODE: (storeId: string) => `/api/loyalty/${storeId}/my-referral-code`,
    CLAIM_REFERRAL: (storeId: string) => `/api/loyalty/${storeId}/referral/claim`,
    PUBLIC: (storeId: string) => `/api/public/loyalty/${storeId}`,
    SOCIAL_FOLLOW: (storeId: string) => `/api/loyalty/${storeId}/social-follow`,
    CANCEL_VOUCHER: (storeId: string, voucherId: string) => `/api/loyalty/${storeId}/vouchers/${voucherId}/cancel`,
    MY_VOUCHERS: (storeId: string) => `/api/loyalty/${storeId}/my-vouchers`,
    VOUCHERS:   (storeId: string) => `/api/loyalty/${storeId}/vouchers`,
  },

  // ── STORE CREDIT ──────────────────────────────────────────────────────────
  STORE_CREDIT: {
    MY:       '/api/store-credit/my',
    CUSTOMER: (storeId: string, customerId: string) => `/api/store-credit/${storeId}/customers/${customerId}`,
    ADJUST:   (storeId: string, customerId: string) => `/api/store-credit/${storeId}/customers/${customerId}/adjust`,
  },

  // ── GIFT CARDS ────────────────────────────────────────────────────────────
  GIFT_CARDS: {
    SETTINGS:        (storeId: string) => `/api/gift-cards/${storeId}/settings`,
    ISSUE:           (storeId: string) => `/api/gift-cards/${storeId}/issue`,
    LIST:            (storeId: string) => `/api/gift-cards/${storeId}`,
    DISABLE:         (storeId: string, giftCardId: string) => `/api/gift-cards/${storeId}/${giftCardId}/disable`,
    ADJUST:          (storeId: string, giftCardId: string) => `/api/gift-cards/${storeId}/${giftCardId}/adjust`,
    RESEND:          (storeId: string, giftCardId: string) => `/api/gift-cards/${storeId}/${giftCardId}/resend`,
    PUBLIC_SETTINGS: (storeId: string) => `/api/gift-cards/${storeId}/public-settings`,
    VIEW:            (token: string) => `/api/gift-cards/view/${encodeURIComponent(token)}`,
    PURCHASE_INTENT: (storeId: string) => `/api/gift-cards/${storeId}/purchase-intent`,
  },

  // ── ADMIN: platform email health ──────────────────────────────────────────
  ADMIN_EMAIL_HEALTH: {
    GET:  '/api/admin/email-health',
    TEST: '/api/admin/email-health/test',
  },

  // ── ADMIN: Solvexo's own tax on plan fees ─────────────────────────────────
  ADMIN_PLATFORM_TAX: {
    BASE:  '/api/admin/platform-tax',
    COVERAGE: '/api/admin/platform-tax/coverage',
    SELLER_QUOTE: '/api/platform-tax/quote',
    APPLY: '/api/admin/platform-tax/apply-to-subscriptions',
  },

  // ── STORE CUSTOMER NOTIFICATIONS (Settings → Notifications) ───────────────
  STORE_NOTIFICATIONS: {
    SETTINGS: (storeId: string) => `/api/store-notifications/${storeId}`,
    PREVIEW:  (storeId: string) => `/api/store-notifications/${storeId}/preview`,
    TEST_EMAIL: (storeId: string) => `/api/store-notifications/${storeId}/test-email`,
  },

  // ── SIDEBAR BADGES (real "needs attention" counts) ──
  STORE_BADGES: {
    COUNTS: (storeId: string) => `/api/store-badges/${storeId}`,
  },

  // ── ORDER DOCUMENTS (Settings → Order documents: packing slip + invoice) ──
  ORDER_DOCUMENTS: {
    SETTINGS: (storeId: string) => `/api/order-documents/${storeId}`,
  },

  // ── ABANDONED CART RECOVERY ───────────────────────────────────────────────
  ABANDONED_CART: {
    SETTINGS: (storeId: string) => `/api/abandoned-cart/${storeId}/settings`,
    STATS:    (storeId: string) => `/api/abandoned-cart/${storeId}/stats`,
    LIST:     (storeId: string) => `/api/abandoned-cart/${storeId}`,
  },

  // ── EMAIL CAMPAIGNS ───────────────────────────────────────────────────────
  EMAIL_CAMPAIGNS: {
    CREATE:            (storeId: string) => `/api/email-campaigns/${storeId}`,
    LIST:              (storeId: string) => `/api/email-campaigns/${storeId}`,
    AUDIENCE_PREVIEW:  (storeId: string) => `/api/email-campaigns/${storeId}/audience-preview`,
    UPDATE:            (storeId: string, campaignId: string) => `/api/email-campaigns/${storeId}/${campaignId}`,
    DELETE:            (storeId: string, campaignId: string) => `/api/email-campaigns/${storeId}/${campaignId}`,
    SEND:              (storeId: string, campaignId: string) => `/api/email-campaigns/${storeId}/${campaignId}/send`,
    SCHEDULE:          (storeId: string, campaignId: string) => `/api/email-campaigns/${storeId}/${campaignId}/schedule`,
    TEST:              (storeId: string, campaignId: string) => `/api/email-campaigns/${storeId}/${campaignId}/test`,
  },

  // ── AFFILIATE PROGRAM ─────────────────────────────────────────────────────
  AFFILIATE: {
    PROGRAM:   (storeId: string) => `/api/affiliate/${storeId}/program`,
    STATS:     (storeId: string) => `/api/affiliate/${storeId}/stats`,
    REFERRALS: (storeId: string) => `/api/affiliate/${storeId}/referrals`,
    CREATE:    (storeId: string) => `/api/affiliate/${storeId}`,
    LIST:      (storeId: string) => `/api/affiliate/${storeId}`,
    UPDATE:    (storeId: string, affiliateId: string) => `/api/affiliate/${storeId}/${affiliateId}`,
    DELETE:    (storeId: string, affiliateId: string) => `/api/affiliate/${storeId}/${affiliateId}`,
    PAY:       (storeId: string, affiliateId: string) => `/api/affiliate/${storeId}/${affiliateId}/pay`,
  },

  // ── TRACKING PIXELS (ad-platform connections) ─────────────────────────────
  TRACKING_PIXELS: {
    SETTINGS: (storeId: string) => `/api/tracking-pixels/${storeId}`,
    PUBLIC:   (storeId: string) => `/api/tracking-pixels/${storeId}/public`,
    META_CAPI: (storeId: string) => `/api/tracking-pixels/${storeId}/meta-capi`,
    META_CAPI_PURCHASE: (storeId: string) => `/api/tracking-pixels/${storeId}/meta-capi/purchase`,
    TIKTOK_EVENTS: (storeId: string) => `/api/tracking-pixels/${storeId}/tiktok-events`,
    TIKTOK_EVENTS_PURCHASE: (storeId: string) => `/api/tracking-pixels/${storeId}/tiktok-events/purchase`,
    GOOGLE_ENHANCED_DATA: (storeId: string) => `/api/tracking-pixels/${storeId}/google-enhanced/data`,
  },

  // ── AUTOMATIC DISCOUNTS ───────────────────────────────────────────────────
  DISCOUNTS: {
    LIST:   (storeId: string) => `/api/discounts/${storeId}`,
    UPDATE: (storeId: string, discountId: string) => `/api/discounts/${storeId}/${discountId}`,
    DELETE: (storeId: string, discountId: string) => `/api/discounts/${storeId}/${discountId}`,
    EXPORT: (storeId: string) => `/api/discounts/${storeId}/export`,
  },

  // ── STRIPE CONNECT (seller's own payment gateway) ────────────────────────
  STRIPE_CONNECT: {
    STATUS:          (storeId: string) => `/api/stripe-connect/${storeId}/status`,
    ONBOARDING_LINK: (storeId: string) => `/api/stripe-connect/${storeId}/onboarding-link`,
    SYNC:            (storeId: string) => `/api/stripe-connect/${storeId}/sync`,
    PAYOUTS:         (storeId: string) => `/api/stripe-connect/${storeId}/payouts`,
    PAYOUT_DETAIL:   (storeId: string, payoutId: string) => `/api/stripe-connect/${storeId}/payouts/${payoutId}`,
    BALANCE_TRANSACTIONS: (storeId: string) => `/api/stripe-connect/${storeId}/balance-transactions`,
  },

  PRODUCTS_BULK: {
    STATUS: (storeId: string) => `/api/products-bulk/${storeId}/status`,
    TAGS:   (storeId: string) => `/api/products-bulk/${storeId}/tags`,
    DELETE: (storeId: string) => `/api/products-bulk/${storeId}/delete`,
    EDIT:   (storeId: string) => `/api/products-bulk/${storeId}/edit`,
  },

  PRODUCT: {
    CREATE_PHYSICAL: '/api/products/add-physical-product',
    CREATE_DIGITAL: '/api/products/add-digital-product',
    EDIT_PRODUCT: '/api/products/edit-product',
    DELETE_PRODUCT: (id: string) => `/api/products/delete-product/${id}`,
    DUPLICATE_PRODUCT: (id: string) => `/api/products/duplicate-product/${id}`,
    EXPORT_CSV: (storeId: string) => `/api/products/store-products/${storeId}/export`,
    GET_MY_ALL_PRODUCT: (id: string) => `/api/inventory/getStoreInventory/${id}`,
    GET_MY_PRODUCT_BY_ID: (id: string) => `/api/products/get-my-product/${id}`,
    EDUCATION_FACETS: '/api/products/education/facets',
    EDUCATION_CUSTOM_LEVEL_SUGGESTIONS: '/api/products/education/custom-level-suggestions',
    STORE_PINNED:        (storeId: string) => `/api/products/store/${storeId}/pinned`,
    STORE_NEW_ARRIVALS:  (storeId: string) => `/api/products/store/${storeId}/new-arrivals`,
    STORE_BEST_SELLERS:  (storeId: string) => `/api/products/store/${storeId}/best-sellers`,
    STORE_TRENDING:      (storeId: string) => `/api/products/store/${storeId}/trending`,
    VARIANTS: {
      LIST:   (productId: string) => `/api/products/${productId}/variants`,
      CREATE: (productId: string) => `/api/products/${productId}/variants`,
      UPDATE: (productId: string, variantId: string) => `/api/products/${productId}/variants/${variantId}`,
      DELETE: (productId: string, variantId: string) => `/api/products/${productId}/variants/${variantId}`,
      OPTIONS: (productId: string) => `/api/products/${productId}/variant-options`,

    },
  },

  // ── MARKETPLACE ───────────────────────────────────────────────────────────
  MARKETPLACE: {
    PRODUCTS_BY_CATEGORY: `/api/products/products-by-category`,
    PRODUCT_BY_ID: (id: string) => `/api/products/getProductById/${id}`,
    PRODUCT_PREVIEW: (id: string) => `/api/products/preview/${id}`,

    // Admin — marketplace-wide listing management
    ADMIN: {
      STATS:    '/api/admin/marketplace/stats',
      LISTINGS: '/api/admin/marketplace/listings',
      FEATURE:  (id: string) => `/api/admin/marketplace/listings/${id}/feature`,
      REMOVE:   (id: string) => `/api/admin/marketplace/listings/${id}/remove`,
      SET_STORE_BADGE: (storeId: string) => `/api/admin/marketplace/stores/${storeId}/badge`,
      LEADS:            '/api/admin/marketplace/leads',
      LEAD_DETAIL:      (id: string) => `/api/admin/marketplace/leads/${id}`,
      LEAD_UNDER_REVIEW: (id: string) => `/api/admin/marketplace/leads/${id}/under-review`,
      APPROVE_LEAD:     (id: string) => `/api/admin/marketplace/leads/${id}/approve`,
      REJECT_LEAD:      (id: string) => `/api/admin/marketplace/leads/${id}/reject`,
    },
  },

  // ── SEARCH ────────────────────────────────────────────────────────────────
  SEARCH: {
    STORES:   '/api/search/stores',
    PRODUCTS: '/api/search/products',
    RECENT:   '/api/search/recent',
    PUBLIC_SUGGEST: '/api/public/search/suggest',
    PUBLIC_CONTENT: '/api/public/search/content',
  },

  // ── PRODUCT VIEWS (Phase 5 tracking foundation) ─────────────────────────────
  PRODUCT_VIEWS: {
    RECORD: '/api/product-views',
  },

  // ── CART ──────────────────────────────────────────────────────────────────
  CART: {
    ADD: '/api/cart/add-to-cart',
    GET: '/api/cart/get-cart',
    UPDATE_QUANTITY: '/api/cart/update-cart-quantity',
    REMOVE_ITEM: '/api/cart/remove-cart-item',
    CLEAR: '/api/cart/clear-cart',
  },

  // ── WISHLIST ───────────────────────────────────────────────────────────────
  WISHLIST: {
    ADD: '/api/cart/add-to-wishlist',
    GET: '/api/cart/get-wishlist',
    GET_ITEM: '/api/cart/get-wishlist-item',
    REMOVE: '/api/cart/remove-from-wishlist',
    CLEAR: '/api/cart/clear-wishlist',
  },

  // ── ADDRESS ────────────────────────────────────────────────────────────────
  // `AddressController` (`solvexo-api/src/address/address.controller.ts`) is
  // registered as `@Controller('address')` — no `api/` prefix, unlike almost
  // every other controller in this backend. These 6 paths previously all had
  // a leading `/api/` that doesn't exist on the real route, so every one of
  // them 404'd silently (a buyer's saved addresses never loaded anywhere —
  // checkout, account, shipping-zone matching — found while live-verifying
  // the shipping-zone country-matching fix, since that fix depends on a
  // real address actually loading).
  ADDRESS: {
    ADD: '/address/add-address',
    GET_ALL: '/address/getMyAddresses',
    GET_DEFAULT: '/address/getDefaultAddress',
    UPDATE: '/address/update-address',
    GET_BY_ID: (addressId: string) => `/address/get-address-by-id/${addressId}`,
    SET_DEFAULT: (addressId: string) => `/address/setDefaultAddress/${addressId}`,
    DELETE: (addressId: string) => `/address/delete-address/${addressId}`,
  },

  SHIPPING: {
    GET_SHIPPING_ZONES: '/api/checkout/getShippingZones',
  },

  CHECKOUT: {
    CREATE: '/api/checkout/create-checkout',
    ADD_SHIPPING_ZONE_IN_CHECKOUT: '/api/checkout/addShippingInCheckout',
    DELETE_CHECKOUT: '/api/checkout/delete-checkout',
    APPLY_COUPON: '/api/checkout/apply-coupon',
    REMOVE_COUPON: (checkoutId: string) => `/api/checkout/remove-coupon/${checkoutId}`,
    APPLY_GIFT_CARD: '/api/checkout/apply-gift-card',
    REMOVE_GIFT_CARD: (checkoutId: string) => `/api/checkout/remove-gift-card/${checkoutId}`,
    APPLY_STORE_CREDIT: '/api/checkout/apply-store-credit',
    CUSTOMER_NOTE: '/api/checkout/customer-note',
    TIP: '/api/checkout/tip',
    BILLING_ADDRESS: '/api/checkout/billing-address',
    CUSTOM_FIELDS: '/api/checkout/custom-fields',
    REMOVE_STORE_CREDIT: (checkoutId: string) => `/api/checkout/remove-store-credit/${checkoutId}`,
    // New per-store connected gateways (Safepay et al) — only ever
    // non-empty for a single-store checkout, see CheckoutPaymentMethodsService.
    PAYMENT_METHODS: (checkoutId: string) => `/api/checkout/${checkoutId}/payment-methods`,
    INITIATE_PAYMENT_METHOD: (checkoutId: string, provider: string) => `/api/checkout/${checkoutId}/payment-methods/${provider}/initiate`,
    PLACE_MANUAL_METHOD: (checkoutId: string, methodId: string) => `/api/checkout/${checkoutId}/payment-methods/manual/${methodId}/place`,
    // Real live carrier rates (Shippo) — additional option next to the flat
    // getShippingZones list, see CheckoutService.getLiveShippingRates.
    LIVE_SHIPPING_RATES: '/api/checkout/live-shipping-rates',
  },

  // ── STORE INTEGRATIONS (seller-facing: payment gateways + WhatsApp) ────────
  STORE_INTEGRATIONS: {
    LIST:    (storeId: string) => `/api/store/${storeId}/integrations`,
    CONNECT: (storeId: string, type: string, provider: string) => `/api/store/${storeId}/integrations/${type}/${provider}/connect`,
    STRIPE_STANDARD_LINK: (storeId: string) => `/api/store/${storeId}/integrations/stripe_standard/onboarding-link`,
    STRIPE_STANDARD_SYNC: (storeId: string) => `/api/store/${storeId}/integrations/stripe_standard/sync`,
    TEST:    (storeId: string, id: string) => `/api/store/${storeId}/integrations/${id}/test`,
    UPDATE:  (storeId: string, id: string) => `/api/store/${storeId}/integrations/${id}`,
    DELETE:  (storeId: string, id: string) => `/api/store/${storeId}/integrations/${id}`,
    SHIPPING_SETTINGS: (storeId: string) => `/api/store/${storeId}/integrations/shipping/settings`,
    COURIER_SETTINGS: (storeId: string) => `/api/store/${storeId}/integrations/couriers/settings`,
    MANUAL_METHODS: (storeId: string) => `/api/store/${storeId}/integrations/manual-methods`,
    MANUAL_METHOD:  (storeId: string, id: string) => `/api/store/${storeId}/integrations/manual-methods/${id}`,
    WHATSAPP_NOTIFICATIONS: (storeId: string) => `/api/store/${storeId}/integrations/whatsapp/notifications`,
    WHATSAPP_TEMPLATES: (storeId: string) => `/api/store/${storeId}/integrations/whatsapp/templates`,
    WHATSAPP_TEMPLATE: (storeId: string, name: string) => `/api/store/${storeId}/integrations/whatsapp/templates/${encodeURIComponent(name)}`,
  },

  // ── CUSTOMER SOCIAL LOGIN (a store's own Google/Facebook app for its buyers) ─
  CUSTOMER_SOCIAL_LOGIN: {
    SETUP:      (storeId: string) => `/api/store/${storeId}/customer-login`,
    PROVIDER:   (storeId: string, provider: string) => `/api/store/${storeId}/customer-login/${provider}`,
    TEST:       (storeId: string, provider: string) => `/api/store/${storeId}/customer-login/${provider}/test`,
    PROVIDERS:  '/api/auth/social/providers',
    START:      (provider: string) => `/api/auth/social/start/${provider}`,
    EXCHANGE:   '/api/auth/social/exchange',
  },

  UPLOAD: {
    PUBLIC_FILE: '/api/upload/file',
    PRIVATE_FILE: '/api/upload/private-file',
    FROM_URL: '/api/upload/from-url',
  },

  INVENTORY: {
    GET_STORE_INVENTORY: (id: string) => `/api/inventory/getStoreInventory/${id}`,
    LOW_STOCK_SUMMARY: (storeId: string) => `/api/inventory/low-stock-summary/${storeId}`,
    REORDER_SUGGESTIONS: (storeId: string) => `/api/inventory/${storeId}/reorder-suggestions`,
    VALUATION: (storeId: string) => `/api/inventory/${storeId}/valuation`,
    LOOKUP: (storeId: string) => `/api/inventory/${storeId}/lookup`,
    LOTS: (storeId: string) => `/api/inventory/${storeId}/lots`,
    LOTS_EXPORT: (storeId: string) => `/api/inventory/${storeId}/lots/export`,
    WRITE_OFF_LOT: (storeId: string, lotId: string) => `/api/inventory/${storeId}/lots/${lotId}/write-off`,
    MOVEMENT_REPORT: (storeId: string) => `/api/inventory/${storeId}/reports/movements`,
    EXPORT_CSV: (storeId: string) => `/api/inventory/export/${storeId}`,
    STOCK_LINES: (storeId: string) => `/api/inventory/${storeId}/stock-lines`,
    ADJUST_STOCK: (storeId: string, variantId: string) => `/api/inventory/${storeId}/variant/${variantId}/adjust`,
    STOCK_HISTORY: (storeId: string, variantId: string) => `/api/inventory/${storeId}/variant/${variantId}/history`,
    LOCATIONS: (storeId: string) => `/api/inventory/${storeId}/locations`,
    VARIANT_LOCATIONS: (storeId: string, variantId: string) => `/api/inventory/${storeId}/variant/${variantId}/locations`,
    SHIP_TRANSFER: (storeId: string, variantId: string) => `/api/inventory/${storeId}/variant/${variantId}/transfer/ship`,
    UPDATE_TRANSFER_SHIPPING: (storeId: string, transferId: string) => `/api/inventory/${storeId}/transfer/${transferId}/shipping`,
    RECEIVE_TRANSFER: (storeId: string, transferId: string) => `/api/inventory/${storeId}/transfer/${transferId}/receive`,
    CANCEL_TRANSFER: (storeId: string, transferId: string) => `/api/inventory/${storeId}/transfer/${transferId}/cancel`,
    TRANSFERS: (storeId: string) => `/api/inventory/${storeId}/transfers`,
    LIST_APPROVALS: (storeId: string) => `/api/inventory/${storeId}/approvals`,
    APPROVE_REQUEST: (storeId: string, approvalId: string) => `/api/inventory/${storeId}/approvals/${approvalId}/approve`,
    REJECT_REQUEST: (storeId: string, approvalId: string) => `/api/inventory/${storeId}/approvals/${approvalId}/reject`,
    LIST_BINS: (storeId: string, locationId: string) => `/api/inventory/${storeId}/locations/${locationId}/bins`,
    CREATE_BIN: (storeId: string, locationId: string) => `/api/inventory/${storeId}/locations/${locationId}/bins`,
    DELETE_BIN: (storeId: string, binId: string) => `/api/inventory/${storeId}/bins/${binId}`,
  },

  ADMIN_DIGEST: {
    SETTINGS: '/api/admin/digest/settings',
    PREVIEW: '/api/admin/digest/preview',
    SEND_TEST: '/api/admin/digest/send-test',
  },

  MEMBER_TWO_FACTOR: {
    SELLER_VERIFY_LOGIN: '/api/auth/seller/2fa/verify',
    STAFF_VERIFY_LOGIN: '/api/staff/2fa/verify',
    ME: '/api/2fa/me',
    SETUP: '/api/2fa/me/setup',
    ENABLE: '/api/2fa/me/enable',
    DISABLE: '/api/2fa/me/disable',
    RECOVERY_CODES: '/api/2fa/me/recovery-codes',
    STEP_UP: '/api/2fa/me/step-up',
    POLICY: (storeId: string) => `/api/2fa/store/${storeId}/policy`,
    RESET_STAFF: (storeId: string, staffId: string) => `/api/2fa/store/${storeId}/staff/${staffId}/reset`,
  },

  ADMIN_TWO_FACTOR: {
    VERIFY_LOGIN: '/api/auth/admin/2fa/verify',
    STATUS: '/api/admin/2fa',
    SETUP: '/api/admin/2fa/setup',
    ENABLE: '/api/admin/2fa/enable',
    DISABLE: '/api/admin/2fa/disable',
    RECOVERY_CODES: '/api/admin/2fa/recovery-codes',
  },

  ADMIN_TEAM: {
    INVITE: (token: string) => `/api/admin/team/invite/${token}`,
    ACCEPT: (token: string) => `/api/admin/team/invite/${token}/accept`,
    FORGOT: '/api/admin/team/forgot-password',
    RESET: (token: string) => `/api/admin/team/reset-password/${token}`,
    ADMINS: '/api/admin/team/admins',
    ADMIN: (id: string) => `/api/admin/team/admins/${id}`,
    RESEND: (id: string) => `/api/admin/team/admins/${id}/resend-invite`,
    REVOKE_SESSIONS: (id: string) => `/api/admin/team/admins/${id}/revoke-sessions`,
    RESET_2FA: (id: string) => `/api/admin/team/admins/${id}/reset-2fa`,
    SUPER: (id: string) => `/api/admin/team/admins/${id}/super`,
    ROLES: '/api/admin/team/roles',
    ROLE: (id: string) => `/api/admin/team/roles/${id}`,
    APPROVALS: '/api/admin/team/approvals',
    DECIDE: (id: string) => `/api/admin/team/approvals/${id}/decision`,
    AUDIT: '/api/admin/team/audit',
    MY_SESSIONS: '/api/admin/team/me/sessions',
    MY_SESSION: (sid: string) => `/api/admin/team/me/sessions/${sid}`,
    MY_SESSIONS_REVOKE_ALL: '/api/admin/team/me/sessions/revoke-all',
    VIEW_AS_STORE: (storeId: string) => `/api/admin/team/view-as-store/${storeId}`,
  },

  STAFF: {
    LOGIN: (storeId: string) => `/api/staff/${storeId}/login`,
    PERMISSIONS: () => `/api/staff/permissions`,
    CREATE: (storeId: string) => `/api/staff/${storeId}`,
    LIST: (storeId: string) => `/api/staff/${storeId}`,
    UPDATE: (storeId: string, staffId: string) => `/api/staff/${storeId}/${staffId}`,
    DEACTIVATE: (storeId: string, staffId: string) => `/api/staff/${storeId}/${staffId}/deactivate`,
    RESEND_INVITE: (storeId: string, staffId: string) => `/api/staff/${storeId}/${staffId}/resend-invite`,
    DELETE: (storeId: string, staffId: string) => `/api/staff/${storeId}/${staffId}`,
    ME: () => `/api/staff/me`,
    ME_PASSWORD: () => `/api/staff/me/password`,
    FORGOT_PASSWORD: (storeId: string) => `/api/staff/${storeId}/forgot-password`,
    RESET_PASSWORD: (token: string) => `/api/staff/reset-password/${token}`,
    GET_INVITE: (token: string) => `/api/staff/invite/${token}`,
    ACCEPT_INVITE: (token: string) => `/api/staff/invite/${token}/accept`,
    LIST_ROLES: (storeId: string) => `/api/staff/${storeId}/roles`,
    CREATE_ROLE: (storeId: string) => `/api/staff/${storeId}/roles`,
    UPDATE_ROLE: (storeId: string, roleId: string) => `/api/staff/${storeId}/roles/${roleId}`,
    DELETE_ROLE: (storeId: string, roleId: string) => `/api/staff/${storeId}/roles/${roleId}`,
  },

  STOCK_COUNTS: {
    START: (storeId: string) => `/api/stock-counts/${storeId}/start`,
    LIST: (storeId: string) => `/api/stock-counts/${storeId}`,
    GET: (storeId: string, id: string) => `/api/stock-counts/${storeId}/${id}`,
    SUBMIT_ITEM: (storeId: string, id: string, itemId: string) => `/api/stock-counts/${storeId}/${id}/items/${itemId}`,
    CANCEL: (storeId: string, id: string) => `/api/stock-counts/${storeId}/${id}/cancel`,
    FINISH: (storeId: string, id: string) => `/api/stock-counts/${storeId}/${id}/finish`,
  },

  PURCHASE_ORDERS: {
    CREATE_SUPPLIER: (storeId: string) => `/api/purchase-orders/${storeId}/suppliers`,
    LIST_SUPPLIERS: (storeId: string) => `/api/purchase-orders/${storeId}/suppliers`,
    UPDATE_SUPPLIER: (storeId: string, supplierId: string) => `/api/purchase-orders/${storeId}/suppliers/${supplierId}`,
    ARCHIVE_SUPPLIER: (storeId: string, supplierId: string) => `/api/purchase-orders/${storeId}/suppliers/${supplierId}`,
    CREATE: (storeId: string) => `/api/purchase-orders/${storeId}`,
    LIST: (storeId: string) => `/api/purchase-orders/${storeId}`,
    GET: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}`,
    UPDATE: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}`,
    MARK_ORDERED: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}/mark-ordered`,
    CANCEL: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}/cancel`,
    CLOSE_SHORT: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}/close-short`,
    RECEIVE: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}/receive`,
    PURCHASE_ORDER_PDF: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}/pdf`,
    SEND_TO_SUPPLIER: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/${id}/send-to-supplier`,
    SUPPLIER_RETURNS: (storeId: string) => `/api/purchase-orders/${storeId}/returns`,
    SUPPLIER_RETURNS_EXPORT: (storeId: string) => `/api/purchase-orders/${storeId}/returns/export`,
    SUPPLIER_RETURN_CREDIT: (storeId: string, id: string) => `/api/purchase-orders/${storeId}/returns/${id}/credit-received`,
  },

  POS_LOCATIONS: {
    LIST: (storeId: string) => `/api/pos/locations/${storeId}`,
    CREATE: (storeId: string) => `/api/pos/locations/${storeId}`,
    UPDATE: (storeId: string, locationId: string) => `/api/pos/locations/${storeId}/${locationId}`,
    ARCHIVE: (storeId: string, locationId: string) => `/api/pos/locations/${storeId}/${locationId}`,
  },

  SELLER_ACCOUNT: {
    GET_SELLER_ORDERS: (id: string) => `/api/orders/seller-orders/${id}`,
    GET_MY_SELLER_ORDERS: '/api/orders/seller-orders/my',
    GET_SELLER_ORDER_DETAIL: (storeId: string, orderId: string) => `/api/orders/seller-orders/${storeId}/${orderId}`,
    EXPORT_ORDERS_CSV: (storeId: string) => `/api/orders/seller-orders/${storeId}/export`,
  },

  DRAFT_ORDERS: {
    SEARCH_CUSTOMERS: (storeId: string, q: string) => `/api/draft-orders/${storeId}/customers/search?q=${encodeURIComponent(q)}`,
    LIST_CREATE: (storeId: string) => `/api/draft-orders/${storeId}`,
    TAX_PREVIEW: (storeId: string) => `/api/draft-orders/${storeId}/tax/preview`,
    DETAIL: (storeId: string, id: string) => `/api/draft-orders/${storeId}/${id}`,
    MARK_PAID: (storeId: string, id: string) => `/api/draft-orders/${storeId}/${id}/mark-paid`,
    COMPLETE: (storeId: string, id: string) => `/api/draft-orders/${storeId}/${id}/complete`,
    DUPLICATE: (storeId: string, id: string) => `/api/draft-orders/${storeId}/${id}/duplicate`,
    DELETE_PERMANENT: (storeId: string, id: string) => `/api/draft-orders/${storeId}/${id}/permanent`,
    SEND_INVOICE: (storeId: string, id: string) => `/api/draft-orders/${storeId}/${id}/send-invoice`,

    PUBLIC_INVOICE: (token: string) => `/api/public/draft-orders/invoice/${token}`,
    PUBLIC_INVOICE_PAYMENT_INTENT: (token: string) => `/api/public/draft-orders/invoice/${token}/create-payment-intent`,
  },

  PAYMENT: {
    COD:              '/api/payment/cod-payment',
    STORE_CREDIT_PAYMENT: '/api/payment/store-credit-payment',
    FREE_PAYMENT: '/api/payment/free-payment',
    INITIATE_PAYMENT: '/api/payment/initiate-payment',
    STATUS:           '/api/payment/status',
    OPEN_DISPUTE_COUNT: (storeId: string) => `/api/payment/disputes/${storeId}/open-count`,
    DISPUTES_LIST: (storeId: string, status?: string) => `/api/payment/disputes/${storeId}${status ? `?status=${status}` : ''}`,
    DISPUTE_SUBMIT_EVIDENCE: (storeId: string, disputeId: string) => `/api/payment/disputes/${storeId}/${disputeId}/evidence`,
    HIGH_RISK_ORDER_COUNT: (storeId: string) => `/api/payment/risk-orders/${storeId}/open-count`,
    CAPTURE_ORDER: (orderId: string) => `/api/payment/orders/${orderId}/capture`,
    AWAITING_CAPTURE_COUNT: (storeId: string) => `/api/payment/orders/${storeId}/awaiting-capture-count`,
  },

  ORDERS: {
    MARK_PAID:     (storeId: string, id: string) => `/api/orders/mark-paid/${storeId}/${id}`,
    RESEND_EMAIL:  (storeId: string, id: string) => `/api/orders/resend-email/${storeId}/${id}`,
    EDIT:             (storeId: string, id: string) => `/api/orders/edit/${storeId}/${id}`,
    EXCHANGE:         (storeId: string, id: string) => `/api/orders/exchange/${storeId}/${id}`,
    TIMELINE:         (storeId: string, id: string) => `/api/orders/timeline/${storeId}/${id}`,
    NOTE:             (storeId: string, id: string) => `/api/orders/note/${storeId}/${id}`,
    SHIPPING_ADDRESS: (storeId: string, id: string) => `/api/orders/shipping-address/${storeId}/${id}`,
    STATUS_LINK:   (orderId: string) => `/api/orders/status-link/${orderId}`,
    UPDATE_STATUS: '/api/orders/update-status',
    FULFIL:             (storeId: string, id: string) => `/api/orders/fulfil/${storeId}/${id}`,
    SHIPMENT_DELIVERED: (storeId: string, id: string, shipmentId: string) => `/api/orders/shipment-delivered/${storeId}/${id}/${shipmentId}`,
    PURCHASE_SHIPPING_LABEL: '/api/orders/purchase-shipping-label',
    COURIER_OPTIONS:       (storeId: string) => `/api/orders/courier/options/${storeId}`,
    COURIER_VALIDATE_CITY: (storeId: string) => `/api/orders/courier/validate-city/${storeId}`,
    COURIER_FOR_ORDER:     (storeId: string, orderId: string) => `/api/orders/courier/order/${storeId}/${orderId}`,
    COURIER_BOOK:          '/api/orders/courier/book',
    COURIER_BULK_BOOK:     '/api/orders/courier/bulk-book',
    COURIER_CANCEL:        '/api/orders/courier/cancel',
    COURIER_AIRWAY_BILL:   (storeId: string) => `/api/orders/courier/airway-bill/${storeId}`,
    COURIER_LOAD_SHEET:    (storeId: string) => `/api/orders/courier/load-sheet/${storeId}`,
    LABEL_RATES:   (storeId: string, orderId: string) => `/api/orders/label-rates/${storeId}/${orderId}`,
    RETURN_LABEL_RATES: (storeId: string, orderId: string) => `/api/orders/return-label-rates/${storeId}/${orderId}`,
    PURCHASE_RETURN_LABEL: '/api/orders/purchase-return-label',
    TRACKING:      (storeId: string, orderId: string) => `/api/orders/tracking/${storeId}/${orderId}`,
    DOWNLOAD_URL:  '/api/orders/download-url',
    SELLER_CANCEL:   (storeId: string, orderId: string) => `/api/orders/seller-cancel/${storeId}/${orderId}`,
    SELLER_REFUND:   (storeId: string, orderId: string) => `/api/orders/seller-refund/${storeId}/${orderId}`,
    // Admin-authorized equivalent of the detail view ONLY (Clients
    // workspace's Orders tab) — the seller-tagged route above 403s for an
    // admin caller. Deliberately view-only: Solvexo stores are independent
    // (Shopify-style), not a curated marketplace — a seller's own order
    // data is theirs to act on, never admin's to cancel/refund on their
    // behalf, however well-intentioned. No ADMIN_CANCEL/ADMIN_REFUND here
    // by design (built once, then deliberately removed).
    ADMIN_ORDER_DETAIL: (storeId: string, orderId: string) => `/api/orders/admin-orders/${storeId}/${orderId}`,
    RECORD_PAYMENT:  (storeId: string, orderId: string) => `/api/orders/record-payment/${storeId}/${orderId}`,
    PAYMENT_RECORDS: (storeId: string, orderId: string) => `/api/orders/payment-records/${storeId}/${orderId}`,

    MY_ORDERS:       '/api/orders/my-orders',
    GET_BY_ID:       (orderId: string) => `/api/orders/${orderId}`,
    CANCEL:          (orderId: string) => `/api/orders/cancel/${orderId}`,
    RETURN_REQUEST:  (orderId: string) => `/api/orders/return-request/${orderId}`,
    SELLER_RETURNS:  '/api/orders/returns',
    RETURN_ACTION:   (orderId: string) => `/api/orders/return-action/${orderId}`,
    RETURN_RECEIVE:  (storeId: string, orderId: string) => `/api/orders/return-receive/${storeId}/${orderId}`,
    RETURN_REFUND:   (storeId: string, orderId: string) => `/api/orders/return-refund/${storeId}/${orderId}`,
    GET_DOWNLOAD_LINK: '/api/orders/get-download-link',
    STREAM_PDF:        '/api/orders/stream-pdf',
  },

  // ── MESSAGING ─────────────────────────────────────────────────────────────
  MESSAGING: {
    CONVERSATIONS: {
      START:     '/api/messaging/conversations',
      LIST:      '/api/messaging/conversations',
      SEARCH:    '/api/messaging/conversations/search',
      GET_BY_ID: (id: string) => `/api/messaging/conversations/${id}`,
      ARCHIVE:   (id: string) => `/api/messaging/conversations/${id}/archive`,
      RESTORE:   (id: string) => `/api/messaging/conversations/${id}/restore`,
      PIN:       (id: string) => `/api/messaging/conversations/${id}/pin`,
      MUTE:      (id: string) => `/api/messaging/conversations/${id}/mute`,
      DELETE:    (id: string) => `/api/messaging/conversations/${id}`,
    },
    ATTACHMENTS: {
      UPLOAD: (conversationId: string) => `/api/messaging/conversations/${conversationId}/attachments`,
    },
    MESSAGES: {
      LIST:      (conversationId: string) => `/api/messaging/conversations/${conversationId}/messages`,
      SEND:      (conversationId: string) => `/api/messaging/conversations/${conversationId}/messages`,
      SEARCH:    (conversationId: string) => `/api/messaging/conversations/${conversationId}/messages/search`,
      EDIT:      (messageId: string) => `/api/messaging/messages/${messageId}`,
      DELETE:    (messageId: string) => `/api/messaging/messages/${messageId}`,
      MARK_SEEN: (messageId: string) => `/api/messaging/messages/${messageId}/seen`,
      REACT:     (messageId: string) => `/api/messaging/messages/${messageId}/reaction`,
      LINK_PREVIEW: '/api/messaging/link-preview',
    },
    MODERATION: {
      BLOCK:   '/api/messaging/block',
      UNBLOCK: (targetId: string) => `/api/messaging/block/${targetId}`,
      REPORT:  '/api/messaging/report',
    },
    ADMIN: {
      LIST_CONVERSATIONS:     '/api/messaging/admin/conversations',
      GET_CONVERSATION_BY_ID: (id: string) => `/api/messaging/admin/conversations/${id}`,
      GET_REPORTS:            '/api/messaging/admin/reports',
      RESOLVE_REPORT:         (id: string) => `/api/messaging/admin/reports/${id}/resolve`,
    },
  },

  // ── POS ───────────────────────────────────────────────────────────────────
  POS: {
    PIN_LOGIN: '/api/pos/pin-login',

    EMPLOYEES: {
      CREATE:     '/api/pos/employees',
      LIST:       (storeId: string) => `/api/pos/employees/${storeId}`,
      GET_BY_ID:  (storeId: string, employeeId: string) => `/api/pos/employees/${storeId}/${employeeId}`,
      UPDATE:     (storeId: string, employeeId: string) => `/api/pos/employees/${storeId}/${employeeId}`,
      REMOVE:     (storeId: string, employeeId: string) => `/api/pos/employees/${storeId}/${employeeId}`,
      RESET_PIN:  (storeId: string, employeeId: string) => `/api/pos/employees/${storeId}/${employeeId}/reset-pin`,
    },

    LOCATIONS: {
      CREATE:    (storeId: string) => `/api/pos/locations/${storeId}`,
      LIST:      (storeId: string) => `/api/pos/locations/${storeId}`,
      OVERVIEW:  (storeId: string) => `/api/pos/locations/${storeId}/overview`,
      GET_BY_ID: (storeId: string, locationId: string) => `/api/pos/locations/${storeId}/${locationId}`,
      UPDATE:    (storeId: string, locationId: string) => `/api/pos/locations/${storeId}/${locationId}`,
      ARCHIVE:   (storeId: string, locationId: string) => `/api/pos/locations/${storeId}/${locationId}`,
    },

    REGISTERS: {
      ADD:       (storeId: string) => `/api/pos/registers/${storeId}`,
      LIST:      (storeId: string) => `/api/pos/registers/${storeId}`,
      GET_BY_ID: (storeId: string, registerId: string) => `/api/pos/registers/${storeId}/${registerId}`,
      UPDATE:    (storeId: string, registerId: string) => `/api/pos/registers/${storeId}/${registerId}`,
      REMOVE:    (storeId: string, registerId: string) => `/api/pos/registers/${storeId}/${registerId}`,
    },

    SHIFTS: {
      ADD:       (storeId: string) => `/api/pos/shifts/${storeId}`,
      LIST:      (storeId: string) => `/api/pos/shifts/${storeId}`,
      GET_BY_ID: (storeId: string, shiftId: string) => `/api/pos/shifts/${storeId}/${shiftId}`,
      UPDATE:    (storeId: string, shiftId: string) => `/api/pos/shifts/${storeId}/${shiftId}`,
      DELETE:    (storeId: string, shiftId: string) => `/api/pos/shifts/${storeId}/${shiftId}`,
    },

    PRODUCTS: {
      SEARCH:         '/api/pos/products/search',
      LIST:           (storeId: string) => `/api/pos/products/${storeId}`,
      GET_BY_BARCODE: (storeId: string, barcode: string) => `/api/pos/products/barcode/${storeId}/${barcode}`,
    },

    SESSIONS: {
      OPEN:            '/api/pos/sessions/open',
      CLOSE:           '/api/pos/sessions/close',
      ACTIVE:          '/api/pos/sessions/active',
      HISTORY:         '/api/pos/sessions/history',
      CASH_ADJUSTMENT: (sessionId: string) => `/api/pos/sessions/${sessionId}/cash-adjustment`,
      REPORT:          (sessionId: string) => `/api/pos/sessions/${sessionId}/report`,
      FORCE_CLOSE:     (sessionId: string) => `/api/pos/sessions/${sessionId}/force-close`,
    },

    SALES: {
      CREATE:      '/api/pos/sales',
      HELD:        '/api/pos/sales/held',
      LIST:        '/api/pos/sales',
      GET_BY_ID:   (saleId: string) => `/api/pos/sales/${saleId}`,
      COMPLETE:    (saleId: string) => `/api/pos/sales/${saleId}/complete`,
      REFUND:      (saleId: string) => `/api/pos/sales/${saleId}/refund`,
      DISCARD:     (saleId: string) => `/api/pos/sales/${saleId}/discard`,
      VOID:        (saleId: string) => `/api/pos/sales/${saleId}/void`,
      UPDATE_ITEMS:(saleId: string) => `/api/pos/sales/${saleId}/items`,
    },

    REPORTS: {
      DAILY:          '/api/pos/reports/daily',
      RANGE:          '/api/pos/reports/range',
      DAILY_EXPORT:   '/api/pos/reports/daily/export',
      REGISTER:       (registerId: string) => `/api/pos/reports/register/${registerId}`,
      EMPLOYEE:       (employeeId: string) => `/api/pos/reports/employee/${employeeId}`,
    },

    SETTINGS: {
      GET:    (storeId: string) => `/api/pos/settings/${storeId}`,
      UPDATE: (storeId: string) => `/api/pos/settings/${storeId}`,
    },

    AUDIT_LOGS: {
      LIST: (storeId: string) => `/api/pos/audit-logs/${storeId}`,
    },
  },

  // ── BANNERS ───────────────────────────────────────────────────────────────
  BANNER: {
    // `/api/spotlight` — additive alias of `/api/banners` (same handler, see
    // banner.controller.ts) used for this public unauthenticated GET because
    // some browser ad-blockers pattern-match and silently drop any request
    // whose URL contains "banners".
    LIST:   '/api/spotlight',
    COUNT:  '/api/banners/count',
    CREATE: '/api/banners',
    UPLOAD: '/api/banners/upload',
    UPDATE: (id: string) => `/api/banners/${id}`,
    PAUSE:  (id: string) => `/api/banners/${id}/pause`,
    RESUME: (id: string) => `/api/banners/${id}/resume`,
    DELETE: (id: string) => `/api/banners/${id}`,
  },

  // ── STORE BANNERS (seller-owned storefront banners) ───────────────────────
  STORE_BANNER: {
    PUBLIC:   (storeId: string) => `/api/public/store-banners/${storeId}`,
    LIST:     (storeId: string) => `/api/store-banner/${storeId}`,
    CREATE:   (storeId: string) => `/api/store-banner/${storeId}`,
    CREATE_FROM_URL: (storeId: string) => `/api/store-banner/${storeId}/from-url`,
    REORDER:  (storeId: string) => `/api/store-banner/${storeId}/reorder`,
    UPDATE:   (storeId: string, bannerId: string) => `/api/store-banner/${storeId}/${bannerId}`,
    PAUSE:    (storeId: string, bannerId: string) => `/api/store-banner/${storeId}/${bannerId}/pause`,
    RESUME:   (storeId: string, bannerId: string) => `/api/store-banner/${storeId}/${bannerId}/resume`,
    TIMELINE: (storeId: string, bannerId: string) => `/api/store-banner/${storeId}/${bannerId}/timeline`,
    DELETE:   (storeId: string, bannerId: string) => `/api/store-banner/${storeId}/${bannerId}`,
  },

  // ── MEDIA LIBRARY (reusable promotional creatives + the per-store Files Library) ─
  MEDIA_LIBRARY: {
    LIST: '/api/media-library',
    BROWSE: (storeId: string) => `/api/media-library/${storeId}`,
    UPLOAD: (storeId: string) => `/api/media-library/${storeId}/upload`,
    UPLOAD_FROM_URL: (storeId: string) => `/api/media-library/${storeId}/upload-from-url`,
    UPLOAD_SIGNATURE: (storeId: string) => `/api/media-library/${storeId}/upload-signature`,
    REGISTER_UPLOAD: (storeId: string) => `/api/media-library/${storeId}/register-upload`,
    UPDATE: (storeId: string, assetId: string) => `/api/media-library/${storeId}/${assetId}`,
    USAGE: (storeId: string, assetId: string) => `/api/media-library/${storeId}/${assetId}/usage`,
    DELETE: (storeId: string, assetId: string, force?: boolean) => `/api/media-library/${storeId}/${assetId}${force ? '?force=true' : ''}`,
  },

  // ── APP BLOCKS (Phase 8 — a fixed, code-defined app catalog; install/
  // uninstall is real per-store state, see `apps/app-catalog.ts` on the backend) ─
  APPS: {
    CATALOG:   (storeId: string) => `/api/apps/${storeId}`,
    INSTALL:   (storeId: string, appId: string) => `/api/apps/${storeId}/install/${appId}`,
    UNINSTALL: (storeId: string, appId: string) => `/api/apps/${storeId}/uninstall/${appId}`,
  },

  // ── PROMOTIONS (seller-requested paid platform placements) ────────────────
  PROMOTIONS: {
    PREVIEW_PRICE: '/api/promotions/preview-price',
    LIST:          (storeId: string) => `/api/promotions/${storeId}`,
    CREATE:        (storeId: string) => `/api/promotions/${storeId}`,
    ANALYTICS:     (storeId: string) => `/api/promotions/${storeId}/analytics`,
    PAY:           (id: string) => `/api/promotions/${id}/pay`,
    CONFIRM:       (id: string) => `/api/promotions/${id}/confirm`,
    CANCEL:        (id: string) => `/api/promotions/${id}/cancel`,
    TIMELINE:      (id: string) => `/api/promotions/${id}/timeline`,
    TRACK_IMPRESSION: '/api/promotions/track/impression',
    TRACK_CLICK:      '/api/promotions/track/click',

    ADMIN: {
      LIST:      '/api/admin/marketing/promotions',
      ANALYTICS: '/api/admin/marketing/promotions/analytics',
      CALENDAR:  '/api/admin/marketing/promotions/calendar',
      CONFLICTS: '/api/admin/marketing/promotions/conflicts',
      APPROVE:   (id: string) => `/api/admin/marketing/promotions/${id}/approve`,
      REJECT:    (id: string) => `/api/admin/marketing/promotions/${id}/reject`,
    },
  },

  // ── STORE APP REQUESTS (seller's own white-label branded app) ─────────────
  STORE_APP_REQUESTS: {
    CREATE:         (storeId: string) => `/api/store-app-requests/${storeId}`,
    GET_FOR_STORE:  (storeId: string) => `/api/store-app-requests/${storeId}`,
    // Each platform (Android/iOS) is its own paid build — pay starts a
    // Stripe PaymentIntent for that platform, confirm verifies it before the
    // platform actually becomes requested — see
    // StoreAppRequestsService.createPlatformPaymentIntent/confirmPlatformPayment.
    PLATFORM_PAY:     (storeId: string, platform: 'android' | 'ios') => `/api/store-app-requests/${storeId}/platforms/${platform}/pay`,
    PLATFORM_CONFIRM: (storeId: string, platform: 'android' | 'ios') => `/api/store-app-requests/${storeId}/platforms/${platform}/confirm`,
    ADMIN: {
      LIST:                   '/api/admin/store-app-requests',
      GET_ONE:                (id: string) => `/api/admin/store-app-requests/${id}`,
      UPDATE_PLATFORM_STATUS: (id: string) => `/api/admin/store-app-requests/${id}/platform-status`,
    },
  },

  // ── FAQS ──────────────────────────────────────────────────────────────────
  FAQ: {
    LIST:       '/api/faqs',
    SEARCH:     '/api/faqs/search',
    CATEGORIES: '/api/faqs/categories',
    ADMIN_ALL:  '/api/faqs/admin/all',
    CREATE:     '/api/faqs',
    UPDATE:     (id: string) => `/api/faqs/${id}`,
    TOGGLE:     (id: string) => `/api/faqs/${id}/toggle`,
    DELETE:     (id: string) => `/api/faqs/${id}`,
  },

  // ── CONTACT US ────────────────────────────────────────────────────────────
  CONTACT: {
    SUBMIT:       '/api/contact',
    ADMIN_ALL:    '/api/contact/admin/all',
    UPDATE_STATUS:(id: string) => `/api/contact/admin/${id}/status`,
    DELETE:       (id: string) => `/api/contact/admin/${id}`,
    ADMIN_REPLY:  (id: string) => `/api/contact/admin/${id}/reply`,
  },

  // ── SUPPORT (help requests from a store dashboard to Solvexo) ─────────────
  SUPPORT: {
    REQUESTS: (storeId: string) => `/api/support/${storeId}/requests`,
  },

  TESTIMONIALS: {
    LIST:      '/api/testimonials',
    ADMIN_ALL: '/api/testimonials/admin/all',
    CREATE:    '/api/testimonials',
    UPDATE:    (id: string) => `/api/testimonials/${id}`,
    TOGGLE:    (id: string) => `/api/testimonials/${id}/toggle`,
    DELETE:    (id: string) => `/api/testimonials/${id}`,
    MINE:      '/api/testimonials/mine',
    SUBMIT:    '/api/testimonials/submit',
    APPROVE:   (id: string) => `/api/testimonials/${id}/approve`,
    REJECT:    (id: string) => `/api/testimonials/${id}/reject`,
  },

  // ── RATING / REVIEWS ──────────────────────────────────────────────────────
  // ── ANALYTICS ─────────────────────────────────────────────────────────────
  ANALYTICS: {
    SELLER: {
      TODAY:                '/api/seller/analytics/today',
      OVERVIEW:             '/api/seller/analytics/overview',
      REVENUE_OVER_TIME:    '/api/seller/analytics/revenue-over-time',
      SALES_FORECAST:       '/api/seller/analytics/sales-forecast',
      WEEKDAY_PERFORMANCE:  '/api/seller/analytics/weekday-performance',
      ORDERS_OVER_TIME:     '/api/seller/analytics/orders-over-time',
      TRAFFIC_SOURCES:      '/api/seller/analytics/traffic-sources',
      TOP_PRODUCTS:         '/api/seller/analytics/top-products',
      TRENDING_PRODUCTS:    '/api/seller/analytics/trending-products',
      CUSTOMERS:            '/api/seller/analytics/customers',
      PRODUCTS_PERFORMANCE: '/api/seller/analytics/products/performance',
      INVENTORY_INSIGHTS:   '/api/seller/analytics/inventory-insights',
      PAYMENT_METHODS:      '/api/seller/analytics/payment-methods',
      REVENUE_BREAKDOWN:    '/api/seller/analytics/revenue-breakdown',
      SESSIONS:             '/api/seller/analytics/sessions',
      LIVE:                 '/api/seller/analytics/live',
      REPORT_SALES_SUMMARY: '/api/seller/analytics/reports/sales-summary',
      REPORT_SALES_BY:      '/api/seller/analytics/reports/sales-by',
      REPORT_COHORTS:       '/api/seller/analytics/reports/cohorts',
      REPORT_INVENTORY_ABC: '/api/seller/analytics/reports/inventory-abc',
      EXPORT:               '/api/seller/analytics/export',
      SAVED_REPORTS:        '/api/seller/analytics/saved-reports',
      DELETE_SAVED_REPORT:  (reportId: string) => `/api/seller/analytics/saved-reports/${reportId}`,
    },
    ADMIN: {
      OVERVIEW:                    '/api/admin/analytics/overview',
      REVENUE_OVER_TIME:           '/api/admin/analytics/revenue-over-time',
      GROWTH_FORECAST:             '/api/admin/analytics/growth-forecast',
      REVENUE_BREAKDOWN:           '/api/admin/analytics/revenue-breakdown',
      SELLERS_TOP:                 '/api/admin/analytics/sellers/top',
      SELLERS_PERFORMANCE:         '/api/admin/analytics/sellers/performance',
      SELLERS_REGISTRATION_TRENDS: '/api/admin/analytics/sellers/registration-trends',
      CUSTOMERS:                   '/api/admin/analytics/customers',
      PRODUCTS_TOP:                '/api/admin/analytics/products/top',
      CATEGORIES_TOP:              '/api/admin/analytics/categories/top',
      PRODUCTS_PERFORMANCE:        '/api/admin/analytics/products/performance',
      INVENTORY_INSIGHTS:          '/api/admin/analytics/inventory-insights',
      ORDERS_OVER_TIME:            '/api/admin/analytics/orders-over-time',
      ORDERS_STATUS_BREAKDOWN:     '/api/admin/analytics/orders/status-breakdown',
      ORDERS_LIST:                 '/api/admin/analytics/orders/list',
      PAYMENTS_BREAKDOWN:          '/api/admin/analytics/payments/breakdown',
      PLATFORM_METRICS:            '/api/admin/analytics/platform-metrics',
      SELLER_ACQUISITION:          '/api/admin/analytics/platform/seller-acquisition',
      PLATFORM_HEALTH:             '/api/admin/analytics/platform/health',
      PLATFORM_ALERTS:             '/api/admin/analytics/platform/alerts',
      EXPORT:                      '/api/admin/analytics/export',
      SAAS_METRICS:                '/api/admin/analytics/saas-metrics',
      SAAS_METRICS_EXPORT:         '/api/admin/analytics/saas-metrics/export',
      ACTIVATION_FUNNEL:           '/api/admin/analytics/activation-funnel',
      PLAN_INSIGHTS:               '/api/admin/analytics/plan-insights',
    },
  },

  // ── FINANCE ───────────────────────────────────────────────────────────────
  FINANCE: {
    SELLER: {
      DASHBOARD:             (storeId: string) => `/api/finance/${storeId}/dashboard`,
      PAYOUT_FORECAST:       (storeId: string) => `/api/finance/${storeId}/payout-forecast`,
      TRANSACTIONS:          (storeId: string) => `/api/finance/${storeId}/transactions`,
      TRANSACTIONS_EXPORT:   (storeId: string) => `/api/finance/${storeId}/transactions/export`,
      ANALYTICS:             (storeId: string) => `/api/finance/${storeId}/analytics`,
      REQUEST_PAYOUT:        (storeId: string) => `/api/finance/${storeId}/payouts/request`,
      PAYOUTS:               (storeId: string) => `/api/finance/${storeId}/payouts`,
      PAYOUT_BY_ID:          (storeId: string, payoutId: string) => `/api/finance/${storeId}/payouts/${payoutId}`,
      ADD_PAYOUT_METHOD:     (storeId: string) => `/api/finance/${storeId}/payout-methods`,
      PAYOUT_METHODS:        (storeId: string) => `/api/finance/${storeId}/payout-methods`,
      SET_DEFAULT_METHOD:    (storeId: string, methodId: string) => `/api/finance/${storeId}/payout-methods/${methodId}/default`,
      UPDATE_PAYOUT_METHOD:  (storeId: string, methodId: string) => `/api/finance/${storeId}/payout-methods/${methodId}`,
      DELETE_PAYOUT_METHOD:  (storeId: string, methodId: string) => `/api/finance/${storeId}/payout-methods/${methodId}`,
      PAYOUT_SCHEDULE:       (storeId: string) => `/api/finance/${storeId}/payout-schedule`,
      GENERATE_TAX_REPORT:   (storeId: string) => `/api/finance/${storeId}/tax-reports/generate`,
      TAX_REPORTS:           (storeId: string) => `/api/finance/${storeId}/tax-reports`,
      TAX_REPORT_PDF:        (storeId: string, reportId: string) => `/api/finance/${storeId}/tax-reports/${reportId}/pdf`,
    },
    ADMIN: {
      OVERVIEW:              '/api/admin/finance/overview',
      PLATFORM_REVENUE:      '/api/admin/finance/platform-revenue',
      REVENUE_MODEL:         '/api/admin/finance/revenue-model',
      TRANSACTION_FEE_BILLS: '/api/admin/finance/transaction-fee-bills',
      ATTENTION:             '/api/admin/finance/attention',
      REVENUE_OVER_TIME:     '/api/admin/finance/revenue-over-time',
      COMMISSION_OVER_TIME:  '/api/admin/finance/commission-over-time',
      SELLER_BALANCES:       '/api/admin/finance/sellers/balances',
      SELLER_DETAIL:         (storeId: string) => `/api/admin/finance/sellers/${storeId}`,
      SELLER_TRANSACTIONS:   (storeId: string) => `/api/admin/finance/sellers/${storeId}/transactions`,
      // Cross-store rollup (Clients workspace's Finance tab) — a distinct
      // path segment from the store-scoped routes above so `sellerId` never
      // collides with `storeId` on the same route shape.
      SELLER_ROLLUP:              (sellerId: string) => `/api/admin/finance/sellers-by-id/${sellerId}/summary`,
      SELLER_TRANSACTIONS_BY_SELLER: (sellerId: string) => `/api/admin/finance/sellers-by-id/${sellerId}/transactions`,
      MANUAL_PAYOUT:         (storeId: string) => `/api/admin/finance/sellers/${storeId}/payouts/manual`,
      TRANSACTIONS:          '/api/admin/finance/transactions',
      PAYOUT_QUEUE:          '/api/admin/finance/payouts',
      APPROVE_PAYOUT:        (payoutId: string) => `/api/admin/finance/payouts/${payoutId}/approve`,
      REJECT_PAYOUT:         (payoutId: string) => `/api/admin/finance/payouts/${payoutId}/reject`,
      RETRY_PAYOUT:          (payoutId: string) => `/api/admin/finance/payouts/${payoutId}/retry`,
      REVERSE_PAYOUT:        (payoutId: string) => `/api/admin/finance/payouts/${payoutId}/reverse`,
      PROCESS_CLEARING:      '/api/admin/finance/process-clearing',
      PROCESS_SCHEDULED_PAYOUTS: '/api/admin/finance/process-scheduled-payouts',
      PENDING_VERIFICATION_METHODS: '/api/admin/finance/payout-methods/pending-verification',
      VERIFY_PAYOUT_METHOD:  (storeId: string, methodId: string) => `/api/admin/finance/sellers/${storeId}/payout-methods/${methodId}/verify`,
      REFUND_REPORT:         '/api/admin/finance/reports/refunds',
      TAX_REPORTS:           '/api/admin/finance/reports/tax',
      SETTLEMENT_REPORT:     '/api/admin/finance/reports/settlement',
      MONTHLY_REPORT:        '/api/admin/finance/reports/monthly',
      EXPORT:                '/api/admin/finance/export',
      RECONCILIATION:        '/api/admin/finance/reconciliation',
      RECONCILIATION_HISTORY: '/api/admin/finance/reconciliation/history',
      FX_EXPOSURE:           '/api/admin/finance/fx-exposure',
    },
  },

  // ── SEO (Admin/Platform + Seller/Store) ──────────────────────────────────
  SEO: {
    // Public, unauthenticated meta-delivery — `SeoMetaController` in
    // `solvexo-api/src/seo/public/seo-render.controller.ts`. Returns the
    // real resolved title/description/canonical/OG/Twitter/JSON-LD for a
    // product, category, or store — consumed by the storefront's
    // `useStorefrontSeo` hook (both themes) for real per-page SEO.
    PUBLIC: {
      GET_META: (entityType: 'product' | 'category' | 'store', entityId: string) => `/api/seo/meta/${entityType}/${entityId}`,
    },

    ADMIN: {
      GET_SETTINGS:   '/api/admin/seo/settings',
      UPDATE_SETTINGS:'/api/admin/seo/settings',
      RULES: {
        LIST:   '/api/admin/seo/rules',
        CREATE: '/api/admin/seo/rules',
        UPDATE: (code: string) => `/api/admin/seo/rules/${code}`,
        DELETE: (code: string) => `/api/admin/seo/rules/${code}`,
      },
      LANDING_PAGES: {
        LIST:      '/api/admin/seo/landing-pages',
        CREATE:    '/api/admin/seo/landing-pages',
        GET_BY_ID: (id: string) => `/api/admin/seo/landing-pages/${id}`,
        UPDATE:    (id: string) => `/api/admin/seo/landing-pages/${id}`,
        DELETE:    (id: string) => `/api/admin/seo/landing-pages/${id}`,
      },
      CATEGORY: {
        GET_SEO:    (id: string) => `/api/admin/seo/categories/${id}`,
        UPDATE_SEO: (id: string) => `/api/admin/seo/categories/${id}`,
      },
      FAQ: {
        GET_SEO:    (id: string) => `/api/admin/seo/faqs/${id}`,
        UPDATE_SEO: (id: string) => `/api/admin/seo/faqs/${id}`,
      },
      SITEMAP: {
        STATUS:     '/api/admin/seo/sitemap/status',
        REGENERATE: '/api/admin/seo/sitemap/regenerate',
      },
      REDIRECTS: {
        LIST:   '/api/admin/seo/redirects',
        CREATE: '/api/admin/seo/redirects',
        UPDATE: (id: string) => `/api/admin/seo/redirects/${id}`,
        DELETE: (id: string) => `/api/admin/seo/redirects/${id}`,
      },
      CANONICAL_RULES: {
        LIST:   '/api/admin/seo/canonical-rules',
        CREATE: '/api/admin/seo/canonical-rules',
        UPDATE: (id: string) => `/api/admin/seo/canonical-rules/${id}`,
        DELETE: (id: string) => `/api/admin/seo/canonical-rules/${id}`,
      },
      INTEGRATIONS: {
        LIST:            '/api/admin/seo/integrations',
        AUTHORIZE_URL:   (provider: string) => `/api/admin/seo/integrations/${provider}/authorize-url`,
        CONNECT:         (provider: string) => `/api/admin/seo/integrations/${provider}/connect`,
        DISCONNECT:      (provider: string) => `/api/admin/seo/integrations/${provider}`,
        SYNC:            (provider: string) => `/api/admin/seo/integrations/${provider}/sync`,
      },
      MONITORING: {
        CRAWL_LOGS:              '/api/admin/seo/monitoring/crawl-logs',
        CRAWL_STATS:             '/api/admin/seo/monitoring/crawl-stats',
        INDEX_SNAPSHOTS:         '/api/admin/seo/monitoring/index-snapshots',
        REFRESH_INDEX_SNAPSHOTS: '/api/admin/seo/monitoring/index-snapshots/refresh',
        CWV:                     '/api/admin/seo/monitoring/cwv',
        REFRESH_CWV:             '/api/admin/seo/monitoring/cwv/refresh',
      },
      ANALYTICS: {
        OVERVIEW:           '/api/admin/seo/analytics/overview',
        SEARCH_PERFORMANCE: '/api/admin/seo/analytics/search-performance',
        ORGANIC_TRAFFIC:    '/api/admin/seo/analytics/organic-traffic',
      },
    },

    SELLER: {
      DASHBOARD:          (storeId: string) => `/api/store/${storeId}/seo/dashboard`,
      GET_STORE_SEO:      (storeId: string) => `/api/store/${storeId}/seo/store`,
      UPDATE_STORE_SEO:   (storeId: string) => `/api/store/${storeId}/seo/store`,
      GET_CHECKLIST:      (storeId: string) => `/api/store/${storeId}/seo/store/checklist`,
      UPDATE_CHECKLIST:   (storeId: string) => `/api/store/${storeId}/seo/store/checklist`,

      PRODUCTS: {
        LIST:               (storeId: string) => `/api/store/${storeId}/seo/products`,
        GET_BY_ID:          (storeId: string, productId: string) => `/api/store/${storeId}/seo/products/${productId}`,
        UPDATE:             (storeId: string, productId: string) => `/api/store/${storeId}/seo/products/${productId}`,
        BULK_APPLY_TEMPLATE:(storeId: string) => `/api/store/${storeId}/seo/products/bulk-apply-template`,
        EXPORT:             (storeId: string) => `/api/store/${storeId}/seo/products/export`,
      },

      BULK: (storeId: string) => `/api/store/${storeId}/seo/bulk`,

      CONTENT: {
        CATEGORIES:  (storeId: string) => `/api/store/${storeId}/seo/content/categories`,
        COLLECTIONS: (storeId: string) => `/api/store/${storeId}/seo/content/collections`,
        UPDATE_COLLECTION: (storeId: string, collectionId: string) => `/api/store/${storeId}/seo/content/collections/${collectionId}`,
        GET_PAGE:    (storeId: string, pageId: string) => `/api/store/${storeId}/seo/content/pages/${pageId}`,
        UPDATE_PAGE: (storeId: string, pageId: string) => `/api/store/${storeId}/seo/content/pages/${pageId}`,
      },

      PREVIEW: {
        SCHEMA: (storeId: string, entityType: string, entityId: string) => `/api/store/${storeId}/seo/preview/schema/${entityType}/${entityId}`,
        SOCIAL: (storeId: string, entityType: string, entityId: string) => `/api/store/${storeId}/seo/preview/social/${entityType}/${entityId}`,
        /** One page of the real storefront, as a search engine receives it (`?path=/collections/shoes`). */
        PAGE: (storeId: string) => `/api/store/${storeId}/seo/preview/page`,
      },

      AUDIT: {
        RUN:     (storeId: string) => `/api/store/${storeId}/seo/audit/run`,
        LATEST:  (storeId: string) => `/api/store/${storeId}/seo/audit/latest`,
        STATUS:  (storeId: string) => `/api/store/${storeId}/seo/audit/status`,
        HISTORY: (storeId: string) => `/api/store/${storeId}/seo/audit/history`,
      },

      AI: {
        GENERATE:      (storeId: string) => `/api/store/${storeId}/seo/ai/generate`,
        GENERATE_BULK: (storeId: string) => `/api/store/${storeId}/seo/ai/generate-bulk`,
        ACCEPT:        (storeId: string) => `/api/store/${storeId}/seo/ai/accept`,
        SUGGESTIONS:   (storeId: string) => `/api/store/${storeId}/seo/ai/suggestions`,
        STATUS:        (storeId: string) => `/api/store/${storeId}/seo/ai/status`,
      },

      REDIRECTS: {
        LIST:   (storeId: string) => `/api/store/${storeId}/seo/redirects`,
        CREATE: (storeId: string) => `/api/store/${storeId}/seo/redirects`,
        UPDATE: (storeId: string, id: string) => `/api/store/${storeId}/seo/redirects/${id}`,
        DELETE: (storeId: string, id: string) => `/api/store/${storeId}/seo/redirects/${id}`,
      },

      CANONICAL_RULES: {
        LIST:   (storeId: string) => `/api/store/${storeId}/seo/canonical-rules`,
        CREATE: (storeId: string) => `/api/store/${storeId}/seo/canonical-rules`,
        UPDATE: (storeId: string, id: string) => `/api/store/${storeId}/seo/canonical-rules/${id}`,
        DELETE: (storeId: string, id: string) => `/api/store/${storeId}/seo/canonical-rules/${id}`,
      },

      INTEGRATIONS: {
        LIST:          (storeId: string) => `/api/store/${storeId}/seo/integrations`,
        AUTHORIZE_URL: (storeId: string, provider: string) => `/api/store/${storeId}/seo/integrations/${provider}/authorize-url`,
        CONNECT:       (storeId: string, provider: string) => `/api/store/${storeId}/seo/integrations/${provider}/connect`,
        OPTIONS:       (storeId: string, provider: string) => `/api/store/${storeId}/seo/integrations/${provider}/options`,
        DISCONNECT:    (storeId: string, provider: string) => `/api/store/${storeId}/seo/integrations/${provider}`,
      },

      ANALYTICS: {
        SEARCH_PERFORMANCE: (storeId: string) => `/api/store/${storeId}/seo/analytics/search-performance`,
        ORGANIC_TRAFFIC:    (storeId: string) => `/api/store/${storeId}/seo/analytics/organic-traffic`,
      },
    },
  },

  RATING: {
    ADD_REVIEW:      '/api/rating/add-review',
    MY_REVIEWS:      '/api/rating/my-reviews',
    EDIT_REVIEW:     (reviewId: string) => `/api/rating/${reviewId}`,
    DELETE_REVIEW:   (reviewId: string) => `/api/rating/${reviewId}`,
    PRODUCT_REVIEWS: (productId: string) => `/api/rating/product/${productId}`,
    STORE_REVIEWS:   (storeId: string) => `/api/rating/store-reviews/${storeId}`,
    REPLY:           (reviewId: string) => `/api/rating/reply/${reviewId}`,
    EDIT_REPLY:      (reviewId: string) => `/api/rating/edit-reply/${reviewId}`,
    MODERATE_APPROVE: (reviewId: string) => `/api/rating/moderate/${reviewId}/approve`,
    MODERATE_REJECT:  (reviewId: string) => `/api/rating/moderate/${reviewId}/reject`,
    FLAG:            (reviewId: string) => `/api/rating/flag/${reviewId}`,
    UNFLAG:          (reviewId: string) => `/api/rating/unflag/${reviewId}`,
    MODERATE_DELETE: (reviewId: string) => `/api/rating/admin/${reviewId}`,
    TOGGLE_HELPFUL:  (reviewId: string) => `/api/rating/${reviewId}/helpful`,
    SHOW_ON_SITE:    (reviewId: string) => `/api/rating/show-on-site/${reviewId}`,
  },

  /** The review link: a form customers use without an account (seller side). */
  REVIEW_LINK: {
    SETTINGS:   (storeId: string) => `/api/store-reviews/${storeId}/settings`,
    ORDER_LINK: (storeId: string, orderId: string) => `/api/store-reviews/${storeId}/order-link/${orderId}`,
    PAGE:       (storeId: string) => `/api/store-reviews/${storeId}/page`,
    SITE_CHECK: (storeId: string) => `/api/store-reviews/${storeId}/site-check`,
  },

  MENUS: {
    LIST: (storeId: string) => `/api/menus/${storeId}`,
    ITEM: (storeId: string, menuId: string) => `/api/menus/${storeId}/${menuId}`,
  },

  METAFIELDS: {
    DEFINITIONS:       (storeId: string) => `/api/metafields/${storeId}/definitions`,
    DEFINITION:        (storeId: string, definitionId: string) => `/api/metafields/${storeId}/definitions/${definitionId}`,
    DEFINITIONS_REORDER: (storeId: string) => `/api/metafields/${storeId}/definitions/reorder`,
    DEFINITION_USAGE:  (storeId: string, definitionId: string) => `/api/metafields/${storeId}/definitions/${definitionId}/usage`,
    VALUES:            (storeId: string, ownerResource: string, ownerId: string) => `/api/metafields/${storeId}/values/${ownerResource}/${ownerId}`,
    PUBLIC_VALUES:     (storeId: string, ownerResource: string, ownerId: string) => `/api/public/metafields/${storeId}/${ownerResource}/${ownerId}`,
  },

  METAOBJECTS: {
    DEFINITIONS:        (storeId: string) => `/api/metaobjects/${storeId}/definitions`,
    DEFINITION:         (storeId: string, definitionId: string) => `/api/metaobjects/${storeId}/definitions/${definitionId}`,
    ENTRIES:            (storeId: string, definitionId: string) => `/api/metaobjects/${storeId}/definitions/${definitionId}/entries`,
    ENTRY:              (storeId: string, entryId: string) => `/api/metaobjects/${storeId}/entries/${entryId}`,
    PUBLIC_DEFINITIONS: (storeId: string) => `/api/public/metaobjects/${storeId}/definitions`,
    PUBLIC_ENTRIES_BY_TYPE: (storeId: string, type: string) => `/api/public/metaobjects/${storeId}/${type}`,
    PUBLIC_ENTRY:       (storeId: string, entryId: string) => `/api/public/metaobjects/${storeId}/entry/${entryId}`,
  },

  // ── MARKETS (seller) + TRANSLATIONS ────────────────────────────────────────
  MARKETS_SELLER: {
    LIST: (storeId: string) => `/api/stores/${storeId}/markets`,
    ONE:  (storeId: string, marketId: string) => `/api/stores/${storeId}/markets/${marketId}`,
  },
  /** Fixed per-product prices of a market (Shopify "Products & prices" of a market). */
  MARKET_PRICING_SELLER: {
    FOR_MARKET: (storeId: string, marketId: string) => `/api/stores/${storeId}/market-pricing/markets/${marketId}`,
    SET:        (storeId: string, marketId: string) => `/api/stores/${storeId}/market-pricing/markets/${marketId}/prices`,
    REMOVE:     (storeId: string, marketId: string, priceId: string) => `/api/stores/${storeId}/market-pricing/markets/${marketId}/prices/${priceId}`,
  },
  STORE_TEXT_TRANSLATIONS: {
    SOURCES: (storeId: string) => `/api/store-text-translations/${storeId}/sources`,
    LOCALE:  (storeId: string, locale: string) => `/api/store-text-translations/${storeId}/${locale}`,
    AUTO:    (storeId: string, locale: string) => `/api/store-text-translations/${storeId}/${locale}/auto-translate`,
    PUBLIC:  (storeId: string, locale: string) => `/api/public/store-text-translations/${storeId}/${locale}`,
  },
  TRANSLATIONS: {
    LIST: (storeId: string, resource: string) => `/api/translations/${storeId}/${resource}`,
    ONE:  (storeId: string, resource: string, id: string, locale: string) => `/api/translations/${storeId}/${resource}/${id}/${locale}`,
  },

} as const;
