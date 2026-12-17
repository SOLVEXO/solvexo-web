import { Field, Toggle, Select } from '@/components/comman/ui';
import { TRUST_ICON_OPTIONS } from '@/features/storefront-themes/core/product/trustBadgeData';
import { LinkTargetFields, type LinkTarget } from './LinkTargetFields';
import { SortableList } from './Sortable';
import { MenuStyleField, MenuImageField } from './MenuItemExtraFields';
import { ColumnSourceField, MegaExtrasField, NavBadgeField, NavRulesField } from './MenuItemExtras';
import { SchemaForm, type FieldSchema, type FieldKind } from './SchemaForm';
import { BLOCK_SCHEMAS, FOOTER_WIDTH_OPTIONS } from './sectionRegistry';
import { customBlockSchema } from './themeSectionMeta';
import { BlockStylePanel } from './BlockStylePanel';
import { isAppBlockType, findInstalledAppBlock, type AppCatalogEntry, type AppBlockFieldKind } from '@/api/services/apps';
import type { MetafieldOwnerResource } from '@/api/services/metafields';

// Phase 8 — App Blocks. `boolean` (the backend/API's own field-kind name,
// matching Nest's plain-JS naming) maps to `SchemaForm`'s `checkbox` kind;
// every other kind name matches 1:1.
const APP_FIELD_KIND_MAP: Record<AppBlockFieldKind, FieldKind> = {
  text: 'text', textarea: 'textarea', number: 'number', select: 'select', boolean: 'checkbox',
};

const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none';

export interface PageOption { slug: string; title: string }

/** One block's settings-editing form, dispatched by `type`. `nav_link` and
 *  `footer_column` stay hand-written here — they're genuinely recursive
 *  nested-link-list editors, not flat settings, the one deliberate exception
 *  to the schema-driven system (see `SchemaForm.tsx`'s own comment). Every
 *  other block type is driven by `BLOCK_SCHEMAS[type]` (`sectionRegistry.ts`)
 *  through the generic `SchemaForm` — this file used to have a hand-written
 *  `switch` case per type instead. */
export function BlockFields({ type, settings, onChange, pageOptions, storeId, installedApps, ownerResource }: {
  type: string;
  settings: Record<string, any>;
  onChange: (next: Record<string, any>) => void;
  pageOptions: PageOption[];
  storeId: string;
  /** Phase 8 — the store's real, currently-installed apps (fetched once by
   *  the page that renders `PageSectionsEditor`), only ever consulted when
   *  `type` is app-block-shaped. Omitted everywhere that can't have app
   *  blocks at all (Header/Footer's own `BlockRow`), which is fine — those
   *  block types never match `isAppBlockType` anyway. */
  installedApps?: AppCatalogEntry[];
  /** Phase 9 — Dynamic Sources; see `SchemaForm`'s own doc comment. */
  ownerResource?: MetafieldOwnerResource | null;
}) {
  const set = (patch: Record<string, any>) => onChange({ ...settings, ...patch });

  if (isAppBlockType(type)) {
    const found = findInstalledAppBlock(installedApps ?? [], type);
    if (!found) {
      return (
        <p className="text-[12px] text-error bg-error-bg rounded-lg px-3 py-2.5">
          This app block is no longer available — the app it came from may have been uninstalled. Remove this block, or reinstall the app.
        </p>
      );
    }
    const schema: FieldSchema[] = found.block.settingsSchema.map(f => ({
      key: f.key, label: f.label, kind: APP_FIELD_KIND_MAP[f.kind], required: f.required, maxLength: f.maxLength, options: f.options,
    }));
    return (
      <div className="flex flex-col gap-2">
        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate">{found.app.name}</p>
        <SchemaForm schema={schema} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} />
      </div>
    );
    // No `ownerResource` here — an app block's own schema (from the
    // catalog, `AppBlockField[]`) has no `metafieldKeyPicker` kind at all
    // (see `APP_FIELD_KIND_MAP`), so there's nothing for it to read.
  }

  switch (type) {
    case 'nav_link': {
      const children: any[] = settings.children ?? [];
      // Real, reported bug: both themes' navbars (`FashionNavbar.tsx`/
      // `FashionNavbar.tsx`) already render their own fixed, built-in "Shop"
      // dropdown (real categories/collections) alongside whatever custom
      // nav links the seller adds here — a seller who also types "Shop" as
      // a custom link's label ends up with it showing twice, with no
      // indication why. A real theme-authoring constraint (this reserved
      // word is fixed chrome, not editable content) is surfaced here as a
      // plain warning rather than silently blocking the label — the seller
      // might genuinely want a second, differently-targeted "Shop" link.
      const label = (settings.label ?? '').trim().toLowerCase();
      const collidesWithBuiltInShop = label === 'shop';
      return (
        <div className="flex flex-col gap-2">
          <Field label="Label"><input className={inp} value={settings.label ?? ''} onChange={e => set({ label: e.target.value })} /></Field>
          {collidesWithBuiltInShop && (
            <p className="text-[11.5px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
              Your theme already shows a built-in "Shop" menu (your categories/collections) in the navbar. Adding another link labeled "Shop" will show it twice — consider a different label, e.g. "New Arrivals" or a specific collection's name.
            </p>
          )}
          <LinkTargetFields value={settings as LinkTarget} onChange={next => onChange({ ...settings, ...next })} pageOptions={pageOptions} storeId={storeId} allowNone />
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-charcoal">Highlight as button</span>
            <Toggle checked={!!settings.highlight} onChange={v => set({ highlight: v })} />
          </div>
          <MenuStyleField value={settings.menuStyle} onChange={menuStyle => set({ menuStyle })} hasChildren={children.length > 0} />
          <NavBadgeField value={settings} onChange={patch => set(patch)} />
          {settings.menuStyle === 'mega' && (
            <MegaExtrasField value={settings} onChange={patch => set(patch)} storeId={storeId} pageOptions={pageOptions} />
          )}
          <NavRulesField value={settings} onChange={patch => set(patch)} />

          <div className="flex flex-col gap-2 mt-1 pt-2 border-t border-bone">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate">Dropdown items</p>
            {children.length === 0 && (
              <p className="text-[12px] text-slate">No dropdown — this link goes straight to its target above.</p>
            )}
            <SortableList items={children} keyFor={(_c, i) => `child-${i}`} onReorder={next => set({ children: next })}>
              {(child, i) => (
                <div className="border border-bone rounded-lg p-2 relative bg-white">
                  <button type="button" onClick={() => set({ children: children.filter((_, j) => j !== i) })}
                    className="absolute top-1 right-1 text-[11px] text-error bg-transparent border-none cursor-pointer">Remove</button>
                  <Field label="Label"><input className={inp} value={child.label ?? ''} onChange={e => set({ children: children.map((c, j) => j === i ? { ...c, label: e.target.value } : c) })} /></Field>
                  <LinkTargetFields value={child} onChange={next => set({ children: children.map((c, j) => j === i ? { ...c, ...next } : c) })} pageOptions={pageOptions} storeId={storeId} allowNone />
                  <NavBadgeField value={child} onChange={patch => set({ children: children.map((c, j) => j === i ? { ...c, ...patch } : c) })} />
                  {settings.menuStyle === 'mega' && (
                    <ColumnSourceField value={(child as { megaSource?: 'none' | 'collections' | 'vendors' | 'categories' }).megaSource} onChange={megaSource => set({ children: children.map((c, j) => j === i ? { ...c, megaSource } : c) })} />
                  )}
                  <BlockStylePanel variant="nav" settings={child} onChange={next => set({ children: children.map((c, j) => j === i ? next : c) })} />
                  {settings.menuStyle === 'mega' && (
                    <MenuImageField value={child.imageUrl} onChange={imageUrl => set({ children: children.map((c, j) => j === i ? { ...c, imageUrl } : c) })} storeId={storeId} />
                  )}
                  <div className="mt-2 ml-3 pl-3 border-l border-bone flex flex-col gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate">Nested items (level 3)</p>
                    {(child.children ?? []).map((grandchild: any, k: number) => (
                      <div key={grandchild.id ?? k} className="border border-bone rounded-lg p-2 bg-cream/40 relative">
                        <button type="button" onClick={() => set({ children: children.map((c, j) => j === i ? { ...c, children: (c.children ?? []).filter((_: unknown, n: number) => n !== k) } : c) })}
                          className="absolute top-1 right-1 text-[10px] text-error bg-transparent border-none cursor-pointer">Remove</button>
                        <Field label="Label"><input className={inp} value={grandchild.label ?? ''} onChange={e => set({ children: children.map((c, j) => j === i ? { ...c, children: (c.children ?? []).map((g: any, n: number) => n === k ? { ...g, label: e.target.value } : g) } : c) })} /></Field>
                        <LinkTargetFields value={grandchild} onChange={next => set({ children: children.map((c, j) => j === i ? { ...c, children: (c.children ?? []).map((g: any, n: number) => n === k ? { ...g, ...next } : g) } : c) })} pageOptions={pageOptions} storeId={storeId} allowNone />
                        <BlockStylePanel variant="nav" settings={grandchild} onChange={next => set({ children: children.map((c, j) => j === i ? { ...c, children: (c.children ?? []).map((g: any, n: number) => n === k ? next : g) } : c) })} />
                        {settings.menuStyle === 'mega' && (
                          <MenuImageField value={grandchild.imageUrl} onChange={imageUrl => set({ children: children.map((c, j) => j === i ? { ...c, children: (c.children ?? []).map((g: Record<string, unknown>, n: number) => n === k ? { ...g, imageUrl } : g) } : c) })} storeId={storeId} />
                        )}
                      </div>
                    ))}
                    <button type="button" onClick={() => set({ children: children.map((c, j) => j === i ? { ...c, children: [...(c.children ?? []), { id: `new-${Date.now()}`, label: '', linkType: 'home' }] } : c) })}
                      className="text-[11px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left">+ Add nested item</button>
                  </div>
                </div>
              )}
            </SortableList>
            <button type="button" onClick={() => set({ children: [...children, { label: '', linkType: 'home' }] })}
              className="text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left">+ Add dropdown item</button>
          </div>
        </div>
      );
    }

    case 'footer_column': {
      const links: any[] = settings.links ?? [];
      return (
        <div className="flex flex-col gap-3">
          <Field label="Column heading"><input className={inp} value={settings.heading ?? ''} onChange={e => set({ heading: e.target.value })} /></Field>
          <Field label="Column width">
            <Select value={settings.width ?? 'auto'} onChange={e => set({ width: e.target.value })}>
              {FOOTER_WIDTH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <div className="flex flex-col gap-2">
            {links.map((link, i) => (
              <div key={i} className="border border-bone rounded-lg p-2 relative">
                <button type="button" onClick={() => set({ links: links.filter((_, j) => j !== i) })}
                  className="absolute top-1 right-1 text-[11px] text-error bg-transparent border-none cursor-pointer">Remove</button>
                <Field label="Label"><input className={inp} value={link.label ?? ''} onChange={e => set({ links: links.map((l, j) => j === i ? { ...l, label: e.target.value } : l) })} /></Field>
                <LinkTargetFields value={link} onChange={next => set({ links: links.map((l, j) => j === i ? { ...l, ...next } : l) })} pageOptions={pageOptions} storeId={storeId} />
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[12px] text-charcoal">Highlight as button</span>
                  <Toggle checked={!!link.highlight} onChange={v => set({ links: links.map((l, j) => j === i ? { ...l, highlight: v } : l) })} />
                </div>
                <div className="mt-2 flex flex-col gap-2">
                  <NavBadgeField value={link} onChange={patch => set({ links: links.map((l, j) => j === i ? { ...l, ...patch } : l) })} />
                  <BlockStylePanel variant="nav" settings={link} onChange={next => set({ links: links.map((l, j) => j === i ? next : l) })} />
                  <NavRulesField value={link} onChange={patch => set({ links: links.map((l, j) => j === i ? { ...l, ...patch } : l) })} />
                </div>
              </div>
            ))}
            {links.length < 10 && (
              <button type="button" onClick={() => set({ links: [...links, { label: '', linkType: 'home' }] })}
                className="text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left">+ Add link</button>
            )}
          </div>
        </div>
      );
    }

    case 'footer_payment_icons': {
      const PAYMENT: { value: string; label: string }[] = [
        { value: 'visa', label: 'Visa' }, { value: 'mastercard', label: 'Mastercard' }, { value: 'amex', label: 'Amex' }, { value: 'paypal', label: 'PayPal' },
        { value: 'applepay', label: 'Apple Pay' }, { value: 'googlepay', label: 'Google Pay' }, { value: 'jazzcash', label: 'JazzCash' },
        { value: 'easypaisa', label: 'Easypaisa' }, { value: 'cod', label: 'Cash on delivery' },
      ];
      const chosen: string[] = Array.isArray(settings.icons) ? settings.icons : [];
      return (
        <div className="flex flex-col gap-1.5">
          <p className="text-[12px] text-slate">Tick the payment methods your store accepts — they show as small badges in the footer.</p>
          <div className="grid grid-cols-2 gap-1.5">
            {PAYMENT.map(p => (
              <label key={p.value} className="flex items-center gap-2 text-[12.5px] text-charcoal cursor-pointer">
                <input type="checkbox" checked={chosen.includes(p.value)}
                  onChange={e => set({ icons: e.target.checked ? [...chosen, p.value] : chosen.filter(v => v !== p.value) })} />
                {p.label}
              </label>
            ))}
          </div>
        </div>
      );
    }

    case 'divider':
      return <p className="text-[12px] text-slate italic">A plain divider line — no settings.</p>;

    case 'product_trust_badges': {
      const items: { icon?: string; title?: string; text?: string }[] = Array.isArray(settings.items) ? settings.items : [];
      const setItems = (next: typeof items) => onChange({ ...settings, items: next });
      return (
        <div className="flex flex-col gap-3">
          <Field label="Heading (optional)"><input className={inp} value={settings.heading ?? ''} maxLength={500} onChange={e => onChange({ ...settings, heading: e.target.value })} /></Field>
          <div className="flex gap-2">
            <Field label="Layout"><Select value={settings.layout ?? 'row'} onChange={e => onChange({ ...settings, layout: e.target.value })}>
              <option value="row">In a row</option><option value="column">One under another</option><option value="grid">Grid</option>
            </Select></Field>
            <Field label="Look"><Select value={settings.style ?? 'plain'} onChange={e => onChange({ ...settings, style: e.target.value })}>
              <option value="plain">Plain</option><option value="boxed">Boxed</option>
            </Select></Field>
          </div>
          <div className="flex flex-col gap-2">
            {items.map((it, i) => (
              <div key={i} className="border border-bone rounded-lg p-2 relative">
                <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))} className="absolute top-1 right-1 text-[11px] text-error bg-transparent border-none cursor-pointer">Remove</button>
                <Field label="Icon"><Select aria-label="Badge icon" value={it.icon ?? 'check'} onChange={e => setItems(items.map((x, j) => j === i ? { ...x, icon: e.target.value } : x))}>
                  {TRUST_ICON_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select></Field>
                <Field label="Title"><input className={inp} aria-label="Badge title" value={it.title ?? ''} maxLength={500} onChange={e => setItems(items.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} /></Field>
                <Field label="Small text (optional)"><input className={inp} aria-label="Badge text" value={it.text ?? ''} maxLength={1000} onChange={e => setItems(items.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} /></Field>
              </div>
            ))}
            {items.length < 6 && (
              <button type="button" onClick={() => setItems([...items, { icon: 'check', title: '', text: '' }])} className="text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left">+ Add badge</button>
            )}
          </div>
        </div>
      );
    }

    default: {
      const schema = type === 'theme_block' ? customBlockSchema(settings.blockKey) : BLOCK_SCHEMAS[type];
      if (!schema) return null;
      return <SchemaForm schema={schema} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />;
    }
  }
}
