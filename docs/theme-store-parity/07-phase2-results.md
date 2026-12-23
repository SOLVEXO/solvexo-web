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
