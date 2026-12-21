# Phase 0, Task 5 — scorecard and ordered plan

Audit date 2026-12-21. Built from tasks 01-04. Read the honesty note before quoting any number.

## Honesty note

The score counts **presence with evidence in code or in an earlier recorded browser check**. It does not measure visual polish, depth of each page, or whether a theme looks like Shopify's. Nobody has compared a Solvexo theme page next to Dawn / Horizon yet. So the percentages are an upper estimate of "how much of Shopify's feature list exists", not a verdict on quality. The owner's feeling ("themes 50 %, customization 40 %") is mostly about depth and polish, which this scorecard cannot see; Phase 5 will measure it.

## Method

Core rows count 2 points, common and edge rows 1. DONE = full points, PARTIAL and UNVERIFIED = half, MISSING = 0. Rows come from `01-checklist.md`, statuses from `02`, `03`, `04`.

## Scores

| Area | Points | Max | Score |
|---|---|---|---|
| A. Theme architecture | 17.5 | 26 | 67 % |
| B. Theme editor | 25 | 26 | 96 % |
| C. Storefront pages | 19.5 | 24 | 81 % |
| D. Storefront features | 21.5 | 25 | 86 % |
| E. Quality gate | 4.5 | 13 | 35 % |
| F. Distribution (theme store) | 5 | 16 | 31 % |
| **Total** | **93** | **130** | **72 %** |

Reading it:
- Merchant-facing editing (B), pages (C) and in-theme features (D) are largely there.
- The weak areas are the ones a theme *store* depends on: quality gate (E), distribution (F) and the structural parts of architecture (A).
- B at 96 % is generous: it rests on earlier browser checks that used a mocked backend in places (CLAUDE.md §81) and synthetic drag events (§74). Phase 3 and Phase 5 re-test it end to end.

## Biggest gaps, in the order they hurt

1. **No nested blocks (A5).** A block cannot hold blocks. Shopify themes use this for rich layouts. Free Layout is a flat workaround.
2. **Header and footer are not sections (A7, A8).** Seller flexibility there is limited to the options a theme declares.
3. **No quality gate for storefronts (E1, E2, E7).** Lighthouse runs only on the marketing homepage; themes have no automated performance, accessibility, console-error or broken-link checks.
4. **Theme store is not joined up (F1-F4, F7).** The admin catalog holds presets nobody consumes; Liquid themes cannot be published once for everyone; no versions or "update available"; no settings migration (A16) so an update could lose data.
5. **Themes are uneven.** Settings per theme range from 23 to 50; header options are declared only in Maison, Tech, Service; no language selector in Ledup and Gravity; built-in colour schemes only in Gravity; six extra pages are unthemed in every theme.
6. **Visual depth unmeasured.** No same-width comparison with Dawn / Horizon for Maison, Tech, Service (Ledup, Gravity, Freshcart were compared with their own reference sites only).
7. **Liquid parity is narrow.** Three open-source themes, sample data only, no app blocks, no checkout, JS limited.

## Ordered plan (changes made after the audit)

- **Phase 1 — Theme store, two kinds of entry.** (a) Presets: connect the existing admin catalog to a seller page (browse, preview with own branding, apply, copy content). Small and quick. (b) Liquid packages: admin uploads once, sellers install from the library, version number stored. No "update merge" yet. Test with Dawn end to end.
- **Phase 2 — Quality gate (moved up from Phase 4).** An automated run per theme and page type, at 1440 / 820 / 390: Lighthouse performance and accessibility, axe, console errors, broken links, screenshot saved. Done before more building so every later phase has a number to move.
- **Phase 3 — Liquid parity on real themes.** 5-10 free Shopify themes, real products, side-by-side screenshots with Shopify's own demo of the same theme.
- **Phase 4 — Structure:** nested blocks, header/footer as sections, built-in colour schemes in all themes, deeper dynamic sources, settings schema version (A16). Riskiest phase, touches the editor and data model.
- **Phase 5 — Theme depth:** page-by-page visual comparison with Dawn / Horizon, equal option sets across themes, language selector in Ledup / Gravity, presets in every theme, unthemed pages.
- **Phase 6 — Updates:** version numbers, "update available", settings merge, rollback.
- **Phase 7 — Developer kit:** docs, starter template, theme submission (optional, only if outside developers are wanted).

## Decisions needed from the owner before Phase 1

1. Should presets (native, tokens + home sections) and Liquid packages share one catalog page for sellers, or two tabs?
2. Paid themes (F7): free only for now?
3. Is a seller allowed to upload her own Liquid ZIP after the catalog exists, or only the owner publishes? (today a seller can)
4. Theme updates must never overwrite a seller's content: confirm the rule "an update only changes code, never the seller's sections and settings".

## Not verified anywhere in Phase 0

Everything is read from code and earlier notes. No browser, no real Mongo, no real Stripe, no Safari / Firefox / real phone was used in these five tasks. The scorecard is a planning tool; Phase 2 produces real measurements.
