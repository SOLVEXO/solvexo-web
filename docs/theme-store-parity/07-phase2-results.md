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

## Not done
- CI gate, Lighthouse (needs a dependency OK), production-build perf run, Liquid-theme variant, triage/fix of the findings above.
