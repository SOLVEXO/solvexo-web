# Theme developer guide (Phase 7)

Two kinds of theme live in the Solvexo theme store. Pick one.

| | Native theme (React) | Liquid theme (ZIP) |
|---|---|---|
| Written in | React + CSS inside `solvexo-web/src/features/storefront-themes/theme-XX-name/` | Shopify-style Liquid, JSON templates, assets |
| Shipped as | Part of the web app (a code release) | A ZIP the super admin uploads in Theme Catalog |
| Seller customises with | Customize editor (sections, blocks, header/footer, Theme Settings, Brand Kit, Style panel) | The same editor for JSON templates and section settings, plus Edit code |
| Updates | Release of the web app | New catalog version, seller clicks "Update to the newest version" |

## 1. Liquid theme: build, test, publish
1. Build the theme like a Shopify Online Store 2.0 theme: `layout/theme.liquid`, `templates/*.json` (or `.liquid`), `sections/`, `blocks/`, `snippets/`, `assets/`, `config/settings_schema.json`, `config/settings_data.json`, `locales/`. A GitHub-style ZIP with one wrapper folder is fine. Limit 20 MB.
2. Supported and checked on Dawn, Horizon and Skeleton: sections and theme blocks (nested, static `{% content_for 'block' %}`, `{% content_for 'blocks' %}`), `{% block %}` / `{% partial %}`, `{% render %}` (snippets see `section`, `settings`, `shop`, `product`...), `{% form %}`, `{% paginate %}`, `{% stylesheet %}` / `{% javascript %}` (printed once per page), `image_tag` with named arguments, 150+ Shopify filters. Checkout, payments and customer accounts always use Solvexo's own pages. Third-party app blocks stay empty.
3. Test with the parity report (renders 10 page types with 24 sample products, blog, page; no database):
   `cd solvexo-api && node node_modules/ts-node/dist/bin.js -r tsconfig-paths/register scripts/liquid-parity-report.ts --out=<dir> <theme.zip>`
   Read `<dir>/REPORT.md` (renders / size / Liquid errors / missing shopper markers / unsupported filters and tags) and open the saved `<theme>-<page>.html` files in a browser.
4. Publish: Admin > Theme Catalog > new entry (type Liquid) > upload the ZIP. The compatibility report is stored with it. Set the entry to Published (refused without a package).
5. New version: upload the ZIP again on the same entry. Sellers see "Update to the newest version". The update creates a NEW unpublished revision: files the seller never touched take the new version, files the seller edited (settings_data.json, templates, Edit code) stay theirs, new files are added, files you dropped go away only when the seller never touched them. The previous revision stays for rollback.

## 2. Native theme: build, test, publish
Read `storefront-themes/THEME_CONTRACT.md` first. In short:
1. Copy the closest existing theme folder (Service for a clean modern base, Maison for editorial) and keep its structure: `theme.config.ts` (tokens + `applyMerchantThemeOverrides`), `theme.manifest.ts` (styles, `themeSettingsFields`, `customSections`, `supportedHeaderOptions` / `supportedFooterOptions`), `pages/` (all route keys), `sections/`, `components/`, `demo/`.
2. Use the headless layer in `storefront-themes/core/` (checkout math, auth, orders, SEO hooks, `useLoad`, `useTemplateSections`, booking and digital hooks). A theme writes only UI and styling.
3. Every manifest setting must be read in `applyMerchantThemeOverrides` AND used by a component, otherwise it is silently ignored.
4. Register in `registry.ts` (+ `editorThemes.ts`, `preloadThemeShell.ts` `PAGE_CHUNKS`, and `THEME_ENTRIES` in `api/storefront-document.js` if SSR is on).
5. Every visible piece of UI belongs to the theme; shared code is only headless logic. Prices always go through the currency context.

## 3. Quality gate (both kinds)
- `node scripts/theme-quality/run.cjs --base http://pawsy.localhost:5210 --pages home,collection,cart --widths 820,390` : console errors, failed requests, sideways scroll, axe (contrast, aria), broken links. CI job `theme-quality` runs it.
- `node scripts/theme-quality/lighthouse.cjs --base http://pawsy.localhost:5211 --themes <id> --pages home,collection --dump` : Lighthouse mobile (performance, accessibility, best practices, SEO, LCP, CLS). Build against the proxy first (see the script header). CI job `theme-lighthouse` runs it (report only).
- Targets used so far: accessibility 95+, CLS under 0.1, no console errors, no sideways scroll at 390 px.

## 4. Rules that were learned the hard way
- Unlayered CSS always beats Tailwind v4 utilities. Theme CSS goes under the theme's root class, with its own prefix.
- A picture must reserve its space: store `imageRatio` (the editor does this for hero slides) and use `aspect-ratio`.
- Big videos load only near the screen. Never autoplay a large file above the fold without a poster.
- Never inject seller text as HTML; use the sanitiser helpers.
- Seller-defined text, dates and numbers use the active locale (`core/locale.ts`), directional UI uses logical properties (RTL).
