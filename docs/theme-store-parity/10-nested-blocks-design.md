# Nested blocks: design plan (Phase 4, for approval)

Status: PLAN ONLY. Nothing in this document is built. Date: 2026-12-23.

## 1. What exists today
- A section has a flat `blocks[]` (max 50). A block is `{ _id, type, settings, enabled, schemaVersion }` and has NO children. Which block types a section accepts is a fixed map on the server (`SECTION_ALLOWED_BLOCK_TYPES`) and on the web (`sectionRegistry`).
- One level of "nesting" is faked with a purpose-built pair: `layout_grid` (section) + `layout_item` (block with a `column` number). It cannot hold a button group inside a column, or a card with its own title/price/button.
- Liquid themes already have real nested blocks (Horizon: `group` > `text`, `price`, ...), stored in the theme's JSON templates, not in Solvexo's block model.
- Touch points that read `blocks`: about 37 API files (schema, validator, DTOs, store pages, collection templates, saved sections, theme carry, store move, SEO text extraction) and about 63 web files (editor, preview inspector, every theme's section renderers, foreign-section conversion, Style panel, drag and drop).

## 2. Goal
A seller can put blocks inside a block (a Group / Container / Card), up to 3 levels deep, anywhere that makes sense, with the same Customize editor, Style panel, drag and drop, preview and publish flow, in every native theme. Existing stores must look and save exactly as before.

## 3. Data model (backward compatible)
Add one optional field to `Block`: `blocks?: Block[]` (children). Missing or empty = a leaf, which is every block that exists today, so nothing is migrated.
- Depth limit 3 (section > block > block > block). Total blocks per section stays 50 (children count), so a section can never grow past today's cap. Per-container children limit 20.
- New block type `group` (container): settings `direction` (row|column), `gap`, `align`, `justify`, `wrap`, `width`, plus the existing Style (`settings.style`). Later: `card` (a group with card look), `tabs`.
- Which child types a block may hold: a new map `BLOCK_ALLOWED_CHILD_TYPES` (server and web, kept equal like the Style keys). `group` accepts the leaf types of its section (heading, text, image, button, price, product card...). Leaves accept nothing.
- Validation: the existing `validateBlockSettings` runs on every node; a new recursive `validateBlockTree` checks depth, total count, allowed child types, and that `enabled` is boolean. Old clients that send no `blocks` field are valid.
- Block ids: Mongoose `_id` on subdocuments. The `Block` schema becomes self-referencing (`blocks: [BlockSchema]` is not allowed directly), so children are declared as `Mixed` with the validator as the guard, same pattern as `settings`.

## 4. API changes
1. `block.schema.ts` + `block-input.dto.ts`: optional `blocks`.
2. `section-settings.validator.ts`: `validateBlockTree`, `BLOCK_ALLOWED_CHILD_TYPES`, count/depth constants (`MAX_BLOCK_DEPTH = 3`, children cap), recursion in `validateBlocksOfType`.
3. Everything that clones or walks blocks must recurse: duplicate section, saved sections, theme content carry, store move writers, `convertForeignSection`, SEO text extraction, policy templates, critical-alert. A shared helper `walkBlocks(blocks, fn)` and `mapBlocks` in `common/store-content/block-tree.util.ts` replaces hand-written loops; each of the 37 files is switched to it one by one.
4. Public responses: blocks pass through unchanged (explicit projections already exist per section).

## 5. Web changes
1. Types: `Block.blocks?: Block[]` (`storefrontTypes.ts`), `BLOCK_ALLOWED_CHILD_TYPES` (same table as the server).
2. Renderers: a shared `<BlockChildren>` renders `block.blocks` through the SAME block renderer the section uses, so a theme only has to draw `group` once. Each theme gets one `GroupBlock` component (flex container + Style), registered where its other blocks are. Section renderers that loop `blocks` stay as they are (children are drawn by their parent block).
3. Editor (`PageSectionsEditor`, `BlockFields`, `previewInspector`): the block list becomes a tree. Indented child rows, "Add block" inside a group, drag and drop between levels (reuse `Sortable`, add a drop target per container), collapse/expand, duplicate and delete act on the subtree, selection path in the URL (`block=a.b.c`). Keyboard reordering and `aria` tree roles from day one.
4. Style panel: unchanged API; groups get layout controls (direction, gap, align, justify, wrap).
5. Customize preview: click-to-select and hover outline walk up the tree (`data-fx-block-id` already exists per block; children carry theirs).
6. Limits UI: depth and count messages (like the 25/50 limit).

## 6. Rollout in 5 slices (each ends with tsc, specs, and a browser check)
1. API: schema + validator + helper + specs (no behaviour change for old data). Deploy first.
2. Web: types + the shared `BlockChildren` + `GroupBlock` in ONE theme (Service, newest and cleanest) + editor tree for a single section type (Free Layout migrated to `group`-based columns as the first real use; `layout_grid` keeps working).
3. Editor tree for all sections, drag between levels, duplicate/delete subtrees, undo/redo.
4. `GroupBlock` in the other five themes; carry between themes and foreign-section conversion for nested blocks.
5. Blog and header/footer stay flat for now (see section 7).

## 7. Header and footer as sections (separate decision, not part of this plan)
Today header and footer are fixed regions with their own editors, not sections. Making them reorderable sections is a different, larger change (they interact with sticky behaviour, announcement bar, the Liquid layout). Recommendation: do nested blocks first, then decide whether a "header sections" list (extra strips above/below the header, which already exist as `StoreTheme.header.sections`) is enough. Shopify itself keeps header and footer as section groups, but our seller flows (Brand Kit, header options per theme) depend on the current model.

## 8. Risks and answers
- Editor complexity: the tree editor is the biggest part (about 60% of the effort). Mitigation: slice 2 uses one section type only.
- Silent data loss: any code that clones or maps `blocks` without recursing would drop children. Mitigation: the shared walk/map helpers, plus a spec that builds a 3-level tree and runs it through duplicate, saved section, carry, convert and publish.
- Performance: depth 3 and 50 blocks cap bound it.
- Old API receiving new data: slice 1 is deployed before any UI can create children.
- Liquid themes are untouched.

## 9. Not included
Block presets/templates, per-device order of children, repeaters bound to data, tabs/accordion container behaviour (a `group` is only layout in v1).

## 10. Decisions for the owner
1. Depth 3 and 20 children per container: OK?
2. Start with Service theme + Free Layout as the first use: OK?
3. Header/footer-as-sections stays out of this plan: OK?
