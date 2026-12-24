// Shared shapes for the sections+blocks storefront builder — mirrors the
// backend's `common/store-content/section-settings.types.ts`. `settings`
// stays a loose `Record<string, any>` here too (not a per-type union) since
// each theme's own section-render registry (e.g.
// `storefront-themes/theme-03-fashion/sections/fashionSectionRenderer.tsx`)
// owns the component map, not the type system — adding a new type touches
// one registry entry, not a big discriminated-union refactor.

export interface Block {
  _id?:      string;
  type:      string;
  settings:  Record<string, any>;
  /** Missing/undefined behaves exactly like `true` — see SectionRenderer.tsx. */
  enabled?:  boolean;
  /** Nested blocks: the children of a container block ("group"). Absent on every leaf block. */
  blocks?:   Block[];
}

export const SECTION_TYPES = [
  'hero',
  'rich_text',
  'featured_products',
  'product_catalog',
  'image_with_text',
  'testimonials',
  'faq',
  'video',
  'map',
  'documents_grid',
  'featured_category_grid',
  'trust_badges',
  'newsletter',
  'blog_posts',
  // Lists real entries of a seller-defined Metaobject type (see
  // `api/services/metaobjects.ts`) — `settings.metaobjectType` names which
  // one, resolved against the store's own live entries at render time.
  'metaobject_list',
  // Contextual — always renders whichever collection is currently being
  // browsed. Only ever appears inside the singleton Collection Template, not
  // the general Pages/Home "Add Section" picker (see `sectionRegistry.ts`).
  'collection_product_grid',
  // Real, backend-validated (`section-settings.validator.ts`) section types
  // that predate any theme actually implementing them — added here as each
  // theme adopts one. `drop_countdown` is Maison's first (see
  // `DropCountdownSection.tsx`); the rest are added only once a real theme
  // implements them, to keep this list an honest reflection of what's
  // actually usable, not a speculative wishlist.
  'editorial_lookbook',
  'farm_story',
  'drop_countdown',
  'craft_process',
  'tech_specs_compare',
  'soft_gallery',
  // Shopify-parity section library — rendered by every theme.
  'multicolumn',
  'promo_cards',
  'collection_columns',
  'product_tabs',
  'image_mosaic',
  'logo_list',
  'marquee',
  'custom_html',
  'image_banner',
  'collection_list',
  'divider',
  'multirow',
  'collage',
  'featured_product',
  'collection_banner',
  'recently_viewed',
  'store_locations',
  'contact_form',
  'contact_info',
  'booking',
  'related_products',
  'review_form',
  'customer_reviews',
  'gallery_grid',
  'layout_grid',
  'spotlight_product',
  'hero_split',
  'feature_list',
  'team_grid',
  'stats_counter',
  // Core/locked sections (Phase 4) — always pre-seeded into their owning
  // Product/Search/Cart/Blog-Index/Blog-Article template, never removable
  // via the section editor (see `CORE_SECTION_TYPES` below and the backend's
  // matching doc comment on `SECTION_TYPES`). The real, always-correct
  // commerce/listing markup they represent stays exactly where it already
  // was — each theme's own page component — these types are only ever
  // rendered for real by the Customize editor's own live preview, as a
  // representative placeholder.
  'product_main',
  'search_results',
  'category_product_grid',
  'cart_items',
  'cart_summary',
  'blog_post_list',
  'article_content',
  // The fixed form/list of a customer page (login, account, orders, checkout ...); sellers add sections above/below it.
  'page_content',
  // Header/footer only: marks where the theme's own bar/panel sits among the group's sections (above/below).
  'chrome_bar',
  // Carrier for a section the active theme declares in its own manifest (settings.sectionKey picks which).
  'theme_section',
  // A pointer to one entry of the store's saved-sections library (see `savedSectionsResolve.ts`).
  'saved_section',
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

/** Phase 5 (unified Pages/Blog/Article discovery in Customize) — real data
 *  for whichever real Blog/Article a merchant picked in the Customize
 *  editor's resource picker, fed into `blog_post_list`/`article_content`'s
 *  render functions (see each theme's `CoreSections.tsx`) so the editor's
 *  live preview shows THAT real blog's name/recent posts or THAT real
 *  article's title/excerpt instead of the generic "Sample…" placeholder.
 *  Never reaches the real storefront — those pages already render their
 *  own real content directly (see `FashionBlogIndexPage`
 *  and their another theme counterparts), this is editor-preview-only context. */
export interface CoreSectionPreviewContext {
  /** Checkout / cart / sign-up / sign-in templates: the seller's current form settings, so the editor preview shows the real page. */
  formPreview?: { pageKey: string; themeId?: string; settings: { checkoutForm?: Partial<Record<string, 'required' | 'optional' | 'hidden'>> | null; checkoutLabels?: Partial<Record<string, string>> | null; checkoutFields?: { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }[]; checkoutThankYou?: string; cartSettings?: { freeShippingAbove?: number | null; message?: string } | null } };
  blogName?: string;
  recentPostTitles?: string[];
  articleTitle?: string;
  articleExcerpt?: string;
  /** Product template: the product picked in the editor top bar (formatted prices). */
  product?: {
    /** Lets the Main Product card draw the real product page for this product. */
    slug?: string;
    name: string;
    price?: string;
    compareAtPrice?: string;
    image?: string;
    description?: string;
    sku?: string;
    optionValues?: string[];
    rating?: number;
    reviewCount?: number;
  };
}

/** Every core/locked section type — see the comment above. Shared by the
 *  Customize editor (`PageSectionsEditor`/`sectionRegistry`, which hide the
 *  Remove/Duplicate/Hide/Drag controls for these) and each theme's own
 *  storefront pages (`FashionProductPage` etc., which filter these OUT of
 *  what they hand to the generic section renderer, since their own fixed
 *  markup already renders the real thing — rendering both would duplicate
 *  it on the live storefront). */
export const CORE_SECTION_TYPES: readonly SectionType[] = [
  'product_main',
  'search_results',
  'category_product_grid',
  'cart_items',
  'cart_summary',
  'blog_post_list',
  'article_content',
  'page_content',
  'chrome_bar',
];

export interface Section {
  _id?:      string;
  type:      SectionType;
  settings:  Record<string, any>;
  blocks:    Block[];
  /** Missing/undefined behaves exactly like `true` — see SectionRenderer.tsx. */
  enabled?:  boolean;
  /** References a saved `ColorScheme.id` (see `StorefrontColors.colorSchemes`
   *  in `api/services/storeTheme.ts`) — null/undefined means "use the
   *  theme's own colors" (default, byte-identical to before this field
   *  existed). See `resolveSectionColors()`. */
  colorSchemeId?: string | null;
  /** The seller's own lock: the editor will not remove, move, hide or edit it until it is unlocked. */
  locked?: boolean;
}
