# Phase 1 results: one theme catalog (presets + Liquid)

Date: 2026-12-22. Status: code complete, proven on a real local MongoDB with Shopify's open-source Dawn theme. NOT run on Atlas, in a browser, or on Vercel/Railway.

## What exists
- Admin: Theme Catalog entry has a type (preset or Liquid). A Liquid entry takes a ZIP upload (20 MB), gets a compatibility report, and cannot be published without a package.
- Seller: Theme Library has a "Theme store" section. Preset: "Use this design" copies colours, header, footer and home sections into the active theme's DRAFT. Liquid: "Install" adds a new inactive theme with the entry's files, then opens preview and publish. Installed Liquid themes show "Make live" and "A newer version exists".
- Rows installed from the store carry `catalogDefinitionId` and `catalogVersion` (used by the "update available" notice; the actual update is Phase 6).

## Proof (api `scripts/e2e-theme-catalog-mongo.ts`, 24 checks, all OK)
Real Mongo, real schemas, real Dawn ZIP (389 files): publish refused without ZIP; non-ZIP and unknown entry refused; upload makes version 1 with compatibility report; files and the single binary asset stored under the reserved `catalog` namespace; draft entry not installable; apply route refuses Liquid; public list carries kind without the heavy report; another seller refused; install creates an inactive row with the same file count, report and re-stored asset; second install returns the same row; applyCount once; re-upload makes version 2 while the seller row stays on version 1; installed copy renders `/`, `/collections/all`, `/cart` (400-500 KB of HTML); archived entry cannot be installed.
Web: `ThemeCatalogSection.test.tsx` 5 tests (empty store hides the section, preset apply with confirm, Liquid install opens preview, Make live + newer version note, load error with retry). `tsc -b` exit 0, eslint clean on the new files.

## Not verified
Browser look of the new section; real Cloudinary/Atlas; a real storefront request served from an installed catalog theme (only the render function was exercised, with sample data); updating an installed copy to a newer version (Phase 6); free themes only, seller's own ZIP upload still available (owner defaults, not confirmed).
