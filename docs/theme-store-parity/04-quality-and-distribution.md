# Phase 0, Task 4 — quality gate (E), distribution (F) and Liquid import

Audit date 2026-12-21. Evidence: `solvexo-api/src/theme-catalog`, `solvexo-api/src/themes/liquid`, `solvexo-api/src/store-theme`, `solvexo-web/.github/workflows/ci.yml`, `lighthouserc.json`, `ThemeLibraryPage.tsx`, `AdminThemeCatalog.tsx`, CLAUDE.md §27-§33, §67, §75. Code reading only; nothing run in this task.

## Important correction found while auditing

The project notes say "Admin Theme Catalog is DISCONNECTED: sellers never read it". Checked in code, and it is a little different from what I told you in the first answer:

- The admin catalog (`ThemeDefinition`, `/api/admin/theme-catalog`) is **not a ZIP store.** One entry is a **preset**: design tokens (colours, header, footer, identity banner) plus the sections of the home page. Applying it (`StoreThemeService.applyThemeDefinition`) copies those fields into the seller's draft.
- A public endpoint `GET /api/public/theme-catalog` exists, but **only the admin screens import the web service** (`AdminThemeCatalog.tsx`, `useAdminThemeCatalog.ts`). No seller page lists or applies a catalog entry. So the half-built path is: admin creates presets, nobody consumes them.
- Imported Liquid ZIPs are stored per store, not in the catalog.

So "Admin Theme Store" means two different kinds of catalog entry: (a) a native preset (small, already works end to end except the seller page) and (b) a Liquid package (needs storage + version + install). Phase 1 should plan both; (a) is the quick win.

## E. Quality gate

| ID | Wt | Status | Evidence / gap |
|---|---|---|---|
| E1 Lighthouse performance threshold | core | MISSING for themes | `lighthouserc.json` + CI job `lighthouse` audit only the platform homepage `/` (marketing site): performance is a *warn* at 0.7. No theme storefront page is audited, no stored baseline. First-load time of stores is a known issue (API origin latency, §73). |
| E2 Lighthouse accessibility + keyboard checks | core | PARTIAL | CI asserts accessibility >= 0.85 (hard) but again only on the homepage. `vitest-axe` tests exist for Maison and Tech (`theme.a11y.test.tsx`) and shared UI; jsdom cannot check colour contrast (§67). Ledup, Freshcart, Gravity, Service have no a11y test file. |
| E3 SEO basics | core | PARTIAL | Per-store sitemap/robots, SEO title rules, JSON-LD (Product, Collection, Article, Breadcrumb), noindex on soft-404 (§46, §71). SPA first HTML is still shell-only for most pages; SSR of home + product exists but is OFF until `SSR_ENABLED=1` (§73). |
| E4 Theme Check (lint) | common | PARTIAL | No Shopify Theme Check. Liquid import has its own compatibility report that lists unsupported filters/tags and pages that fail to render (`theme-compat.util.ts`). Native themes: `theme.styles.test.ts` per theme (manifest rules) and eslint on the repo, nothing theme-specific. |
| E5 Every setting has an effect and a label | common | PARTIAL | `theme.styles.test` requires `helpText` on each field. A real bug was found earlier where settings were silently ignored until a component read them (§67). There is no automatic "setting changed -> DOM changed" test. |
| E6 Demo store showing every feature | common | PARTIAL | Each theme has a `theme.demoPreview.ts` used by the Library preview. Gravity's demo is a tiny fake page, not the real home (§88). Others show 3-8 sample sections. |
| E7 No console errors / broken links | core | MISSING | Done ad hoc with Playwright in several sessions; no automated crawl per theme, no CI gate. |
| E8 Responsive on phone, tablet, laptop | common | PARTIAL | Checked piecewise (Maison, Gravity at 820/390, Service phone). No matrix run for all six themes and all page types. |
| E9 Documentation | common | PARTIAL | `storefront-themes/THEME_CONTRACT.md` (for theme developers). No merchant-facing help per theme or section. |

## F. Distribution

| ID | Wt | Status | Evidence / gap |
|---|---|---|---|
| F1 Central library the owner publishes to | core | PARTIAL | Admin catalog UI exists (create, edit, status, featured) for presets. Not connected to sellers; no Liquid ZIP in it. |
| F2 Browse, preview with own data, install in one click | core | PARTIAL | Seller Theme Library lists the code-registered themes and lets them install, preview with real branding over sample content (preview TTL 2 days), activate with "copy my content". It does not list catalog entries; Liquid themes must be uploaded by each seller. |
| F3 Versions and "update available" | core | MISSING | Native themes have no version number (the code is the theme; a deploy updates every store). Liquid packages have revisions (up to 20) but only per store, no comparison with a newer catalog version. `ThemeDefinition.version` exists as a counter but is not used for seller notifications. |
| F4 Update keeps merchant content/settings | core | MISSING | See A16 (no settings schema versioning). Native themes survive deploys only because settings are additive and optional. |
| F5 Rollback to a previous version | common | PARTIAL | Liquid: publish / unpublish / rollback endpoints and revision history (`liquid-theme.controller.ts`). Native: content version restore (20 publishes). No "revert theme code" because native code is shared. |
| F6 Categories and presets (one theme, several looks) | common | PARTIAL | Catalog has 11 categories. Presets: Tech has 8 style presets, Gravity 4 setting presets, Ledup and Freshcart ship section presets (counts from project notes, not re-counted). Maison has a style list. Not uniform across themes. |
| F7 Free / paid themes and licences | common | MISSING | No price or licence field on `ThemeDefinition`; no payment path for a theme. |
| F8 Developer submission with review | edge | MISSING | Only the platform owner can add themes. |
| F9 Developer tools (CLI, local dev, Git sync) | edge | MISSING | None. |
| F10 Import ZIP | common | PARTIAL | Seller upload up to 20 MB, chunked and resumable, validated, read in the background by a BullMQ queue (`theme-import.processor.ts`), compatibility report, assets de-duplicated (§27-§31). Tested against open-source Dawn, Horizon and Skeleton with sample data only. |
| F11 Export ZIP | common | DONE | Export re-hydrates assets (§27). |
| F12 Developer docs | edge | PARTIAL | `THEME_CONTRACT.md`; no site, no examples repo. |

## Liquid import: what is real, what is not (for Phase 2 planning)

Real and recorded as run: 8 page types render for Dawn, Horizon and Skeleton with fixed sample data; `{% render %}`, `content_for 'blocks'`, JSON templates with comments, 51 extra filters, cart AJAX and predictive-search bridges, product-recommendations fragment endpoint (§28, §30, §32, §33). A real-Chrome look at Dawn and Horizon pages was done with sample data.

Not covered / not verified:
- Real store products and collections inside the engine (tests used fixed mock objects).
- Theme JavaScript that does anything else on the network (`XMLHttpRequest`, other `fetch` URLs) is blocked by the preview CSP.
- App blocks, customer account templates, gift card template, checkout (listed in the compat notes as unsupported).
- Paid themes from other vendors: none tried. Only three open-source themes were used.
- Parity with Shopify's rendering of the same theme was never measured side by side (screenshots of the same page in both).
- Performance of the Liquid renderer (render cost per request, cache) not measured.

## Result for this task

Area E: 9 rows — DONE 0, PARTIAL 7, MISSING 2 (E1 for themes, E7). Area F: 12 rows — DONE 1 (F11), PARTIAL 6, MISSING 5 (F3, F4, F7, F8, F9).

The quality gate (E) is the weakest area compared with Shopify: nothing measures a theme storefront automatically. Distribution (F) has the pieces but they are not joined. Both are cheaper to fix than the editor structure gaps in task 2.

## Not verified in this task

- Whether the Library really cannot show catalog entries (checked by import search only: no seller file imports `themeCatalog`).
- A trial run of the compat report on a theme other than the three open-source ones.
- Real measured Lighthouse numbers for any storefront page (none exist yet; Phase 4 produces them).
