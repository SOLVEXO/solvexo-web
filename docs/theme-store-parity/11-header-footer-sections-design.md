# Header and footer as sections (A7) - design

Status: design, nothing built yet (2026-12-24).

## Today
- `StoreTheme.header` and `StoreTheme.footer` are special documents. The header BAR (logo, menu, icons) and the footer PANEL (columns, newsletter, wordmark) are drawn by each theme's own component and configured through the Header / Footer settings panels.
- Both documents already carry a normal `sections: Section[]` list (rendered by every theme) and `sectionsPosition` (`below`/`above` for the header, `above`/`below` for the footer): the seller can add any section next to the bar, but only on ONE side of it.
- Shopify: header and footer are section groups. The bar itself is one section among others, so a seller can put an announcement strip, a promo block, the bar and a second strip in any order.

## Goal
The seller can place sections on BOTH sides of the bar/panel and move the bar itself, in the same list and with the same drag and drop as page sections. No data migration, no change for stores that never touch it.

## Approach (recommended): a locked placeholder section
- New section type `header_bar` (and `footer_panel`), allowed only in `header.sections` (`footer.sections`), exactly one per list, cannot be deleted or duplicated, can be moved.
- Sections before the placeholder render above the bar, sections after it render below. `sectionsPosition` stays as the fallback: when a list has NO placeholder (every existing store) the old rule applies, so nothing changes until the seller reorders.
- The placeholder holds no settings; the bar is still configured in the Header panel. It is only a position marker (like `page_content` is for customer pages, see section 46).
- Server: `SECTION_TYPES` + validator accept the placeholder only in header/footer, require at most one, refuse it in pages/templates. Carry between themes copies it like any section.
- Themes: each of the six navbars/footers renders `sections` split at the placeholder through one shared helper `splitAtBar(sections)` -> `{ above, below, hasBar }`.
- Editor: the Header / Footer panels show the section list with the placeholder as a locked row ("Header bar"); drag moves it. The live preview needs no change.

## Why not make the bar a real section with its own blocks
Each theme draws its bar differently (floating pill in Ledup/Gravity, grid in Maison, slots in Tech/Service). Turning the bar into generic blocks would force one structure on all of them or six editors. The placeholder gives the ordering freedom without that.

## Steps
1. API: section type + validator rules + spec; header/footer DTO accepts it.
2. Web: `splitAtBar` helper + tests; use it in the six navbars and six footers.
3. Editor: locked row + move; "Add section" works on both sides.
4. Carry/export: copy the placeholder, tests.
5. Browser check on all six themes at 1440 / 820 / 390.

## Risks
- Floating headers (Ledup, Gravity) overlay the page: a section ABOVE the bar must push the bar down (the announcement bar already does this).
- A header with sections above the bar and `transparent` enabled: transparent applies to the bar only.

## Built (2026-12-24)
- API (`c17d69a3`): section type `chrome_bar`, accepted only in header/footer (`assertChromeSections`), one per group, not counted in the limit of 6; refused in pages/templates; spec added.
- Web: `storefront-themes/navigation/splitAtBar.ts` (+ test) used by all six navbars and footers; editor: the marker is a locked, draggable row ("Your theme's bar"), added by the button "Put sections on both sides of the header bar / footer" (placed so the storefront looks exactly as before until the seller drags it). Carry between themes copies it with the rest of `sections`.
- Not browser-checked: dragging the marker in the Customize editor, the six themes with sections on both sides at 1440 / 820 / 390, floating headers (Ledup, Gravity) with a section above the bar (they already pad for the announcement bar).

## Browser check (2026-12-24, local vite against the public API, header/footer patched with a marker)
All six themes, `/faqs`, at 1440 and 390 px: the strip placed before the marker is above the header bar and above-footer strip above the footer; the strip after it is below the bar / below the footer. Ledup and Gravity (floating headers) look right with a strip above the bar. Not done: dragging the marker in the Customize editor with a real mouse (only the row is covered by a component test: shown, not removable).

## Editor check (2026-12-24, real Chrome, harness page mounting the real editor components)
- Real mouse drag of the "Your theme's bar" row past a strip in the section list: order `[strip, bar, strip]` became `[strip, strip, bar]`; only the two content strips have a Remove button; no console errors.
- The button "Put sections on both sides of the ...": header with no position puts the marker first (strips stay below the bar, as before), header "above" puts it last, footer with no position puts it last (strips stay above), footer "below" puts it first.
- Both sides with other section types (custom HTML, marquee, newsletter, trust badges) in all six themes at 1440 px (Service also at 390 px): correct order.
- Known limit: a marker that was just added has no `_id` until the first save, like any new section; dragging it before saving relies on the list index.
