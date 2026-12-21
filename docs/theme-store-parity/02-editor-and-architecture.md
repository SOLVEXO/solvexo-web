# Phase 0, Task 2 — theme architecture (A) and editor (B): status with evidence

Audit date 2026-12-21. Method: code reading of `solvexo-web/src/features/seller/store/Dashboard/OnlineStore`, `storefront-themes`, `api/services/*`, plus the project notes (CLAUDE.md §26-§34, §74-§76, §83, §85). **Nothing here was run in a browser in this task.** A row marked DONE means the code exists and earlier sessions recorded a browser check (named in the notes); UNVERIFIED means code only.

Weights: core = 2 points, common = 1, edge = 1. Score per row: DONE 1, PARTIAL 0.5, UNVERIFIED 0.5, MISSING 0, N/A excluded.

## A. Theme architecture

| ID | Wt | Status | Evidence / what is missing |
|---|---|---|---|
| A1 | core | DONE | Every page type has a template with its own section list: home, product, collection, cart, search, blog, custom pages, customer pages (`collection-template`, `store-pages`, `ThemeCustomizePage` scope picker). Customer pages share one locked `page_content` section (CLAUDE.md §46). |
| A2 | core | DONE | 60 platform section types (`api/services/storefrontTypes.ts` `SECTION_TYPES`), each with a settings schema and a server validator (`section-settings.validator.ts`). Themes add their own via `theme_section` (§34 addendum 3). |
| A3 | core | DONE | Blocks inside sections: add, remove, reorder, per-block settings (`PageSectionsEditor`, `BlockRow`). |
| A4 | core | DONE | 25 sections per template, 50 blocks per section (`editorLimits.ts` + `assertSectionCount`), same numbers as Shopify's section groups. |
| A5 | common | MISSING | `Block` has no children (`storefrontTypes.ts` line 9: `_id, type, settings, enabled`). Shopify theme blocks nest several levels. Only the Free Layout section fakes columns with a flat `column` number. This is the biggest structural gap. |
| A6 | common | PARTIAL | Seller "Saved sections" reuse a whole section across pages (`useSavedSections`, `savedSectionsResolve.ts`). A single block cannot be reused across different sections. |
| A7 | core | PARTIAL | Header and footer are edited in a separate Header & Footer editor with a fixed list of options per theme (`ThemeHeaderFooterPage`, manifest `supportedHeaderOptions`). They are not sections: the seller cannot add a new element between them, reorder parts freely, or use any section type there. Drag in the preview exists (§83). |
| A8 | common | MISSING | No generic section groups. Popups and banners are a separate system (`popups-banners/`, §89), which works but is not the same model. |
| A9 | core | DONE | Theme Settings panel driven by the manifest (`themeSettingsFields`): 23 to 50 `custom.*` keys per theme plus shared colour/typography keys, group collapse, search (`ThemeSettingsPanel`). Gravity and Service have the most; Ledup, Freshcart about 23. |
| A10 | core | PARTIAL | `colorSchemes` exist on `StorefrontColors` and a section can reference a scheme id (`storefrontTypes.ts` line 162; `PageSectionsEditor`). Only Gravity ships 13 built-in schemes (`gravitySchemes.ts`). The other five themes have no named built-in set, so the merchant must create schemes by hand. |
| A11 | common | DONE | Space above/below + inner padding per section and per block (`sectionSpacing.ts`, §39 item 8), plus the block Style panel (margin, padding, border, radius, shadow, width, font, hover, animation, visibility). Wider than Shopify. |
| A12 | common | PARTIAL | Dynamic sources only through a metafield key picker for some text fields (`SchemaForm.tsx` `dynamicSourceKey`, backend `assertDynamicSource`). No binding of an image or link to a product / collection field, no per-template product dynamic data like Shopify's "connect dynamic source" on every setting. |
| A13 | common | PARTIAL | Metafields and metaobjects exist (`metaobject_list` section, metafield definitions). Not usable in every theme setting. |
| A14 | edge | DONE | Alternate templates per product / collection through `templateKey` (`TemplateKeyPicker.tsx`, `StoreEditProduct`, `CollectionFormModal`). |
| A15 | common | DONE | 22 languages for storefront text (`i18n/locales/storefront.<lang>.json`), RTL, per-store language list through Markets (§46). Model-written translations; no native review yet. |
| A16 | common | MISSING | No settings schema version, no migration when a theme changes a setting. Needed before theme updates (Phase 6). `ThemeVersion` only records published snapshots. |
| A17 | edge | DONE | `custom_html` section. (The Custom CSS / HTML escape hatch for blocks was dropped by the owner on purpose, §74.) |
| A18 | edge | MISSING | No app blocks. Installed "apps" exist (`installedApps` in the editor) but a third party cannot ship a block. N/A until a public app platform exists. |
| A19 | edge | MISSING | No app embeds. Tracking pixels have their own settings page. |

## B. Theme editor

| ID | Wt | Status | Evidence / what is missing |
|---|---|---|---|
| B1 | core | DONE | Live preview iframe with click-to-select, hover outline and `data-fx-section-id` attributes, dashed "Empty section" placeholders (`ThemeLivePreview.tsx`, §76). Browser-checked on the local stack. |
| B2 | core | DONE | Add (picker with ready designs, whole-page layouts, all types, saved sections), remove, duplicate, hide, drag reorder (`PageSectionsEditor`, `AddSectionModal`). Real mouse drag between Free Layout columns only checked with synthetic events (§74). |
| B3 | core | DONE | Blocks: add, remove, duplicate, reorder, with a drag handle. |
| B4 | core | DONE | Desktop / tablet / phone preview (`ThemeCustomizePage` `device` state, URL-persisted, §66). |
| B5 | core | DONE | Draft, publish, discard, conflict detection (409 `DRAFT_CONFLICT`), header/footer draft too (§66). Real-backend save+publish only run against a mocked server in the Service walkthrough (§81). |
| B6 | core | DONE | Undo / redo with keyboard shortcuts (`useUndoRedoShortcuts`), follows the open group. |
| B7 | common | DONE | Version history of every publish, restore to draft (cap 20), `VersionHistoryModal`; Brand Kit has its own history card. |
| B8 | core | DONE | Page / template selector for all scopes, state mirrored in the URL (`page=&template=&item=...`, §66). |
| B9 | common | DONE | Product, collection, blog and article pickers for previews (list cap 200; a product beyond it falls back to the first one). |
| B10 | common | DONE | Share a preview link of a theme that is not live (`previewToken`, `ThemeLibraryPage`). Needs `previewToken` kept private; §10 notes that the public theme read once returned it (verify it is fixed). |
| B11 | common | DONE | Several installed themes per store, one active, install / activate / duplicate (`ThemeLibraryPage`, "Copy my content" carry service, §67 and §75). |
| B12 | common | DONE | Per-device visibility on every section: all / desktop / mobile / tablet / large / mobile-tablet (§34 addendum 4) and per block in the Style panel. |
| B13 | common | DONE | "Search theme settings" box and click-in-preview opens the matching group (§45). |
| B14 | edge | PARTIAL | "Edit code" edits section JSON and CSS only, not Liquid or React (§5). Imported Liquid themes have a template/file editor (`features/themes/liquid`). |
| B15 | common | DONE | Autosave with silent success, no conflict toast spam (§66). |
| B16 | core | DONE | Server validation errors jump to the exact section / block (`flashEditorError`, §66). |
| B17 | edge | PARTIAL | A global Custom CSS group per theme exists; no per-section CSS (by owner decision), the block Style panel replaces it. |
| B18 | edge | DONE | 12 entrance animations, 4 loops, hover effects per block (`blockStyle.ts`). Wider than Shopify's few theme-level toggles. |

## Result for this task

Counting core rows double:

- Area A: 19 rows. DONE 9, PARTIAL 5 (A6 A7 A10 A12 A13), MISSING 5 (A5 A8 A16 A18 A19; A18/A19 need a public app platform, so they are edge).
- Area B: 18 rows. DONE 16, PARTIAL 2 (B14 B17), MISSING 0.

The merchant-facing editor (B) is much closer to Shopify than the owner's "40 %" feeling. The real gaps are structural, in A: **no nested blocks (A5), header/footer are not sections (A7), no theme-update-safe settings schema (A16), colour schemes only built in for Gravity (A10), shallow dynamic sources (A12).** These four are the Phase 3 / Phase 6 work.

## Not verified in this task (do before trusting the DONE rows)

- A fresh end-to-end editor walk against a REAL backend (not a mocked server): add section, add block, edit, autosave, publish, reload the live store.
- Real mouse drag in Customize (synthetic events only so far).
- Phone / tablet width of the editor itself.
- Safari and Firefox.
