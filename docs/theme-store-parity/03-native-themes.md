# Phase 0, Task 3 — the six native themes: pages (C) and features (D)

Audit date 2026-12-21. Themes: Maison (`theme-03-fashion`), Tech (`theme-04-tech`), Ledup (`theme-05-ledup`), Freshcart (`theme-06-freshcart`), Gravity (`theme-07-gravity`), Service (`theme-08-service`).

## Method and its limits (read first)

1. **Presence scan.** A script read every non-test source file of each theme and checked whether a feature's marker exists (component name or keyword), and parsed `registry.ts` for which of the 44 `StorefrontRouteKey`s each theme provides its own page for. A marker found means "code for it exists", **not** "it looks and works like Shopify's". Keywords such as `sticky` or `password` are loose and can match unrelated code, so only rows that differ between themes are treated as reliable signals below.
2. **No visual parity check yet.** Nobody has put a theme page next to Dawn / Horizon at the same width and compared. That is Phase 5 work. So "DONE" below always means "present", never "matches Shopify".
3. Earlier sessions did browser checks of many pages (CLAUDE.md §46, §53, §70, §78, §81, §90); where a row relies on that it says so.

## Own pages per theme (route keys)

The platform defines 44 route keys. Counting the keys each theme maps to its own page in `registry.ts`:

| Theme | Own pages | Falls back to a neutral `Default*Page` for |
|---|---|---|
| Maison | 38 / 44 | tickets, wholesale, subscriptions, codConfirm, messagingPrefs, brands |
| Tech | 38 / 44 | same six |
| Ledup | 38 / 44 | same six |
| Freshcart | 38 / 44 | same six |
| Gravity | 38 / 44 | same six |
| Service | 39 / 44 | tickets, wholesale, subscriptions, codConfirm, messagingPrefs |

So the six pages that Shopify themes do not own either (they are Solvexo extras: tickets, wholesale, subscriptions, COD confirm, messaging preferences, brands) use one neutral style that only inherits colours (`Default*Page`, CLAUDE.md §60). The core shopping pages are native in all six.

## C. Pages

| ID | Wt | Status (all six themes unless noted) | Note |
|---|---|---|---|
| C1 Home | core | DONE | All six. Sections-driven. |
| C2 Collection grid, filters, sort, pagination | core | PARTIAL | All six have a browser with sort, filters, numbered pagination, load more / infinite. Maison and Tech: seller-set products per page and pagination mode (§66). Filters and sort are not driven by URL state in all themes (§5 notes "no URL filters", re-check). |
| C3 Collections list | core | DONE | All six (`collections`). |
| C4 Product page | core | PARTIAL | All six: gallery, variants, buy box, tabs/accordions, related. Block-driven in Maison, Tech, Ledup (§74). Gravity product page leftovers listed in §78/§79 (size chart, trust badges, stock counter mostly added later; not re-verified). |
| C5 Cart | core | DONE | Drawer and page in all six. Cart quantity rules (min/max/step) in Maison (§46); not re-checked in the others. |
| C6 Search results + predictive | core | PARTIAL | All six have a search page and predictive search code. Search is client-rendered, not in SSR (§73). Search backend caps at 50 results (§7). |
| C7 Blog list and article | core | DONE | All six; blog posts of every blog show on `/blog` after the 2026-11-04 fix (§68). |
| C8 Content page, contact, FAQ, 404 | core | DONE | All six. Contact is a `contact_form` section, policies come from Settings → Policies (§41). |
| C9 Customer account pages | core | DONE | login, register, verify OTP, forgot/new password, account, orders, order detail, addresses, returns, reviews, wishlist, notifications, messages in all six. Freshcart account was rebuilt on its own layout (§80). Gravity uses its own design language for these, since Shopify's are hosted pages (§79). |
| C10 Checkout | core | PARTIAL | A theme-styled checkout exists in all six. In Shopify the checkout is not a theme file; here themes style it, which is more freedom but more work and more places to break. Real gateway payment step never run in a browser (§70). |
| C11 Gift card page | common | DONE | `giftCardView` in all six (§53). |
| C12 Password / coming-soon | common | DONE | Each theme has a gate page; the server enforces the gate (§9). |
| C13 Policy pages | common | PARTIAL | Created from a generic template in Settings → Policies; look comes from the custom-page template. No per-country auto policies. |
| C14 Wishlist | common | DONE | All six. (Shopify does not ship this; extra.) |

## D. Features

| ID | Wt | Status | Note |
|---|---|---|---|
| D1 Mega menu / dropdown / mobile drawer | core | DONE | All six; Maison has a 3-level mega with click/touch/Esc (§34 add. 5); header "More" overflow menu shared (§76). |
| D2 Announcement bar | core | DONE | All six render the store's announcement bar (Ledup and Freshcart gained it only on 2026-12-11, §85). Gravity merges it into its top strip. Only one bar per store. |
| D3 Sticky / transparent header | core | PARTIAL | Sticky is a setting in most themes; "transparent over hero" is theme-specific (Gravity floats over the first section). No common seller option across themes. Verify per theme. |
| D4 Predictive search drawer | core | DONE | All six; Gravity has a "Most searched" strip (§79). |
| D5 Quick add / quick view | core | DONE | All six; Maison has a configurable size (§65), Gravity has a variant drawer. |
| D6 Variant picker styles | core | DONE | Swatches in all six; picker style options differ per theme. |
| D7 Product media zoom / video / 3D | common | PARTIAL | Lightbox zoom in all six, product video yes; no 3D / AR models. |
| D8 Product badges | common | DONE | Sale, sold out, auto badges (`autoCardBadges`, `badgeStyle`), seller-styled. |
| D9 Recommendations | common | DONE | Related, complementary, recently viewed in all six. |
| D10 Pickup availability, shipping estimate | common | PARTIAL | Pickup block (honest version, not tied to stock location, §53). Gravity has no estimated-shipping calculator (§79). |
| D11 Pre-order, back-in-stock | common | DONE | Both in all six. |
| D12 Cart drawer, note, upsell | common | DONE | Cart note, upsell and bundles through `core/merchandising` (Maison, Tech); present in the other four (not re-checked). |
| D13 Currency / language selector | common | PARTIAL | **Language selector exists in Maison, Tech, Freshcart, Service, but NOT in Ledup or Gravity** (no locale control component). Currency: no header currency selector found in any theme by name; currency preference handling exists in product cards/cart through `useCurrencyPreference`. Re-check in a browser before relying on this. |
| D14 Cookie banner | common | DONE | Maison has its own `FashionCookieBanner`; the others use the platform banner (§53). |
| D15 Age verification, promo popup | common | PARTIAL | Gravity has both inside the theme. The other five do not, but the platform "Popups & banners" system (§89) offers age gate and popups to every theme through `CampaignHost`, so the capability exists store-wide. |
| D16 Social links, share | common | DONE | Footer social icons (solid/soft/custom colours), Maison share popup (§64). |
| D17 Pagination / load more / infinite | core | DONE | Present in all six; seller control only in Maison and Tech. |
| D18 RTL | common | PARTIAL | Verified in a real browser only for Maison (ur/ar/fr/ja/ko, §46). The other five use shared RTL helpers but were not visually checked in RTL. |
| D19 Image handling | common | PARTIAL | `loading=lazy` and responsive image helpers are used in all six. Cloudinary transforms are applied; no explicit measured LCP/CLS budget (Phase 4). |

## What the scan says about the "themes are 50 %" feeling

- Breadth is not the problem: all six themes cover the same 38-39 page types and almost the same feature list. The owner's feeling is most likely about **depth**: each page being as polished, configurable and consistent as a Shopify Theme Store theme.
- Concrete depth gaps seen from the code (not yet visual):
  1. Seller-controlled options differ a lot between themes: 23 `custom.*` settings in Ledup and Freshcart against 50 in Service and 46 in Tech (§ task 2 counts), and `supportedHeaderOptions` is declared only in Maison, Tech and Service.
  2. Ledup and Gravity miss the language selector in the header.
  3. Built-in colour schemes only in Gravity.
  4. Visual parity vs a Theme Store reference (spacing, typography scale, responsive behaviour) has only been checked piecewise: Ledup and Gravity against their reference sites (§70, §90), Freshcart account pages (§80). Maison, Tech and Service were never compared with an outside reference.
  5. Six pages (tickets, wholesale, subscriptions, COD confirm, messaging prefs, brands) are unthemed in every theme.

## Not verified in this task

- Every "DONE" is code presence. Phase 5 must add a per-page visual comparison (desktop 1440, tablet 820, phone 390) against Dawn and Horizon, plus the checks below.
- Real-data pages (a store with real orders, real products, real reviews) in each theme.
- RTL in Tech, Ledup, Freshcart, Gravity, Service.
- Safari, Firefox, real phone.
