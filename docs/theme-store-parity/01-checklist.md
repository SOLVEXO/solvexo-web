# Theme Store parity — Phase 0, Task 1: the checklist

Goal: measure how far Solvexo is from Shopify's theme system (themes + theme editor + theme store), item by item, instead of guessing "50 % / 40 %".

## How this scorecard works

- One row = one thing a Shopify merchant or theme developer can do. IDs (A1, B3 ...) stay stable so later tasks and phases can refer to them.
- Status is filled in by the next tasks (02-04). Allowed words: **DONE** (works, evidence in code), **PARTIAL** (exists but narrower), **MISSING**, **N/A** (not meaningful for Solvexo, reason given), **UNVERIFIED** (code exists, never run in a browser / real service).
- Every status needs evidence: a file path, a test, or a browser check. "Route exists" is not DONE.
- Weights: a row is `core` (merchants hit it daily), `common` or `edge`. The percentage is computed per area and overall, core rows counted double.

## Sources for the Shopify side

- Theme blocks, nesting, 300 theme blocks per theme: https://shopify.dev/docs/themes/architecture/blocks/theme-blocks
- Section groups, 25 sections per group, 50 blocks per section: https://shopify.dev/docs/storefronts/themes/architecture/section-groups
- Theme Store review stages (Online Store 2.0 compatibility, Lighthouse performance + accessibility, SEO, settings, demo stores): https://shopify.dev/docs/storefronts/themes/store/review-process/submit-theme
- Items marked `(memory)` come from general Shopify knowledge, not from a page checked on 2026-12-21; they must be re-checked against Shopify's docs before anything is built from them.

## Checklist

### A. Theme architecture (what a theme is)
| ID | Weight | Shopify feature |
|---|---|---|
| A1 | core | JSON templates: every page type has its own section list the merchant edits |
| A2 | core | Sections with their own settings schema |
| A3 | core | Blocks inside sections (repeatable, reorderable) |
| A4 | core | Max 25 sections per template, 50 blocks per section |
| A5 | common | Nested blocks: a block holds other blocks (theme blocks, up to 300 per theme) |
| A6 | common | Theme blocks reused across several sections |
| A7 | core | Section groups: header and footer are sections the merchant edits like any other |
| A8 | common | Section groups usable for other areas (e.g. a pop-up / banner group) |
| A9 | core | Global theme settings (colours, fonts, buttons, layout, animations) in one panel |
| A10 | core | Colour schemes: named sets of colours picked per section |
| A11 | common | Per-section spacing (padding top/bottom) and width |
| A12 | common | Dynamic sources: bind a setting to a product / collection / metafield value |
| A13 | common | Metafields / metaobjects usable in theme settings |
| A14 | edge | Per-template alternate templates (a different product page for a product subset) |
| A15 | common | Locale files: theme text translatable per language |
| A16 | common | Theme settings schema versioned so an update does not lose merchant data |
| A17 | edge | Custom Liquid / custom HTML section for the merchant |
| A18 | edge | App blocks: third-party apps add blocks into sections |
| A19 | edge | App embeds (site-wide scripts toggled in the editor) |

### B. Theme editor (what the merchant does)
| ID | Weight | Shopify feature |
|---|---|---|
| B1 | core | Live preview inside the editor with click-to-select of sections and blocks |
| B2 | core | Add, remove, duplicate, hide, reorder (drag) sections |
| B3 | core | Add, remove, reorder blocks inside a section |
| B4 | core | Device preview: desktop, tablet, phone |
| B5 | core | Draft vs published, publish button, discard changes |
| B6 | core | Undo / redo |
| B7 | common | Version history with restore |
| B8 | core | Navigate to any page template from a dropdown (home, product, collection, cart, blog, page, 404 ...) |
| B9 | common | Preview with a specific product / collection / article |
| B10 | common | Share a preview link of an unpublished theme |
| B11 | common | Multiple themes in the library, duplicate, rename, publish one |
| B12 | common | Per-device visibility of a section or block |
| B13 | common | Theme settings search |
| B14 | edge | Edit code (theme files) |
| B15 | common | Autosave |
| B16 | core | Validation errors point to the exact field |
| B17 | edge | Per-section custom CSS |
| B18 | edge | Animations settings (scroll reveal, hover) |

### C. Storefront pages every theme must provide
| ID | Weight | Page |
|---|---|---|
| C1 | core | Home |
| C2 | core | Collection (grid, filters, sort, pagination) |
| C3 | core | Collections list |
| C4 | core | Product page (gallery, variants, buy box, tabs, related) |
| C5 | core | Cart (page and/or drawer) |
| C6 | core | Search results (+ predictive search) |
| C7 | core | Blog list and article |
| C8 | core | Content page, contact, FAQ, 404 |
| C9 | core | Customer account: login, register, forgot password, orders, order detail, addresses |
| C10 | core | Checkout (store-controlled; theme only brands it) |
| C11 | common | Gift card page |
| C12 | common | Password / coming-soon page |
| C13 | common | Policy pages |
| C14 | common | Wishlist (apps in Shopify) |

### D. Storefront features inside a theme
| ID | Weight | Feature |
|---|---|---|
| D1 | core | Mega menu / dropdown / mobile drawer |
| D2 | core | Announcement bar |
| D3 | core | Sticky header, transparent header over hero |
| D4 | core | Predictive search drawer |
| D5 | core | Quick add / quick view |
| D6 | core | Variant picker styles (buttons, swatches, dropdown) |
| D7 | common | Product media: zoom, video, 3D |
| D8 | common | Product badges (sale, sold out, custom) |
| D9 | common | Recommendations (related / complementary / recently viewed) |
| D10 | common | Pickup availability, shipping estimate |
| D11 | common | Pre-order, back-in-stock |
| D12 | common | Cart drawer, cart note, upsell |
| D13 | common | Currency / language selector |
| D14 | common | Cookie banner |
| D15 | common | Age verification, promo popup |
| D16 | common | Social links and share buttons |
| D17 | core | Pagination and "load more" / infinite scroll |
| D18 | common | RTL support |
| D19 | common | Image handling (aspect ratio, responsive srcset, lazy loading) |

### E. Quality gate (what the Theme Store checks)
| ID | Weight | Requirement |
|---|---|---|
| E1 | core | Lighthouse performance threshold on demo pages |
| E2 | core | Lighthouse accessibility threshold + manual keyboard / screen reader checks |
| E3 | core | SEO basics: title/description, structured data, canonical, no duplicate H1 |
| E4 | common | Theme Check (lint) with zero errors |
| E5 | common | Settings review: every setting has an effect and a clear label |
| E6 | common | Demo store that shows every feature |
| E7 | core | No console errors, no broken links on demo pages |
| E8 | common | Responsive layouts verified on phone, tablet, laptop |
| E9 | common | Documentation for the merchant |

### F. Theme distribution (the "store" itself)
| ID | Weight | Feature |
|---|---|---|
| F1 | core | Central theme library the platform owner publishes to |
| F2 | core | Merchant browses, previews with own data, installs in one click |
| F3 | core | Theme versions; merchant sees "update available" |
| F4 | core | Update keeps merchant content and settings |
| F5 | common | Rollback to the previous theme version |
| F6 | common | Theme categories, presets (one theme, several looks) |
| F7 | common | Free and paid themes, licence record |
| F8 | edge | Developer submission flow with review |
| F9 | edge | Theme developer tools (CLI, local dev, GitHub sync) |
| F10 | common | Import a theme ZIP |
| F11 | common | Export a theme ZIP |
| F12 | edge | Theme documentation / developer docs |

### G. Phase 0 tasks (each one is committed on its own)
1. This checklist (done when committed).
2. Task 2 — theme editor and customization: fill areas A and B with evidence.
3. Task 3 — native themes: fill areas C and D for each of the six themes.
4. Task 4 — Liquid import, quality gate and distribution: fill areas E and F.
5. Task 5 — scorecard: percentages, biggest gaps, ordered plan for Phases 1-7.
