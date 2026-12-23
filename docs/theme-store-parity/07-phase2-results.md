# Phase 2 - theme quality gate (2026-12-22)

Script: `scripts/theme-quality/run.cjs` (Playwright + axe-core, no new dependency).
Run: `node scripts/theme-quality/run.cjs --base http://<slug>.localhost:<port> [--themes a,b] [--pages ...] [--widths ...] [--out dir] [--strict]`
Checks per theme x width (1440/820/390) x page (home, collection, product, cart, blog, faqs, login):
console/page errors, failed first-party requests, sideways scroll, axe serious/critical, broken internal links, LCP/CLS (warn only), screenshot.
Output: `report.json`, `REPORT.md`, `shots/` (git-ignored). Exit code 1 on any failure.

## First full run (dev server, store `pawsy`, 6 native themes x 21 runs)
| Theme | Fail | Warn |
|---|---|---|
| theme-03-fashion | 26 | 20 |
| theme-04-tech | 12 | 21 |
| theme-05-ledup | 16 | 24 |
| theme-06-freshcart | 39 | 24 |
| theme-07-gravity | 11 | 22 |
| theme-08-service | 7 | 21 |

Recurring findings: colour-contrast (all themes, mostly muted/secondary text), `aria-prohibited-attr` on the stats counter spans (`aria-label` on a span, shared section), sideways scroll on home at 820/390 (Fashion, Tech and others), one aborted bootstrap request (probably navigation race).
LCP numbers are from the vite DEV server and are not meaningful; run against `vite preview` of a production build for real values.

## After fixes (2026-12-23)
Fixes: readable muted text (`core/readableColor.ts`, used by every theme's derive()), stats counter hidden text instead of aria-label on a span, star ratings role=img, cart table scroller made focusable, darker muted text on collection descriptions and Freshcart cart, and the gate's sideways-scroll rule now ignores deliberate scrollers (carousels, table wrappers).
Result on collection + cart at 820/390: Fashion, Ledup, Freshcart, Gravity, Service clean; Tech 2 failures (seller-chosen 'in stock' green #78a962 on pawsy, not altered on purpose). Earlier 3-page run: 33 failures down to 10 before the last round.

## CI
`theme-quality` job in `.github/workflows/ci.yml`: production build + vite preview, gate on home/collection/cart at 820/390, report uploaded as artifact. continue-on-error for now (see comment in the file).

## Not done
- Lighthouse performance run per theme (dependency OK given by owner, not added yet), production-build LCP/CLS values, Liquid-theme variant of the gate, blocking mode.

## Lighthouse per theme (2026-12-23)
Script: `scripts/theme-quality/lighthouse.cjs` (new devDependency `lighthouse`, owner approved). A local proxy rewrites `themeDefinitionId` between the built app and the public API, so every theme is measured on the same store (`pawsy`). Build with `VITE_API_URL=http://localhost:4411 vite build --outDir dist-lh`, serve with `vite preview`, run the script. Mobile emulation, default throttling, home + collection.

| Theme | Page | Perf | A11y | BP | SEO | LCP ms | CLS | TBT ms |
|---|---|---|---|---|---|---|---|---|
| fashion | home | 45 | 100 | 96 | 100 | 6375 | 0.001 | 2908 |
| fashion | collection | 56 | 98 | 96 | 100 | 6180 | 0 | 889 |
| tech | home | 48 | 100 | 96 | 100 | 7132 | 0.001 | 1240 |
| tech | collection | 47 | 100 | 96 | 100 | 6393 | 0.015 | 2362 |
| ledup | home | 38 | 100 | 96 | 100 | 7755 | 0 | 3214 |
| ledup | collection | 39 | 98 | 96 | 100 | 6290 | 0.117 | 2320 |
| freshcart | home | 26 | 95 | 96 | 100 | 8210 | 0.213 | 3000 |
| freshcart | collection | 33 | 98 | 96 | 100 | 6395 | 0.213 | 2157 |
| gravity | home | 39 | 99 | 96 | 100 | 7565 | 0 | 3704 |
| gravity | collection | 45 | 100 | 96 | 100 | 6404 | 0.033 | 2460 |
| service | home | 40 | 100 | 96 | 100 | 7966 | 0.001 | 3869 |
| service | collection | 47 | 100 | 96 | 100 | 6334 | 0.003 | 2124 |

Reading: accessibility, best practices and SEO are good everywhere. Performance is weak (26-56) with LCP 6-8 s and TBT 1-4 s. Numbers come from a low-RAM Windows laptop with Lighthouse mobile throttling and a live API in another region, so treat them as a RELATIVE comparison, not absolute truth. Freshcart is the worst (layout shift 0.21 on both pages, LCP 8.2 s). Home pages transfer ~6.6 MB (images from the demo store). Next: find the biggest JS/images per theme, fix Freshcart CLS, rerun in CI (Linux runner) for stable numbers.
