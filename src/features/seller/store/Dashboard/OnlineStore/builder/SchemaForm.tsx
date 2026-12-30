import { toStoreInput, fromStoreInput } from '@/utils/storeTimeZone';
import { useState, useEffect, lazy, Suspense } from 'react';
import { Field, ImageUpload, Toggle, Select, DateTimeField, ColorField } from '@/components/comman/ui';
import { useUpload } from '@/hooks/upload/useUpload';
import { apiUploadMediaAsset } from '@/api/services/mediaLibrary';
import { EntityPickerModal, type EntityPickerMode } from './EntityPickerModal';
import { LinkTargetFields, type LinkTarget } from './LinkTargetFields';
import { RulesPreviewField, ValueListField } from './RulesFields';
import { CategoryTilesField } from './CategoryTilesField';
import { apiGetCategoryById } from '@/api/services/categories';
import { apiGetCollection } from '@/api/services/collections';
import { apiGetMyProductById } from '@/api/services/product';
import type { PageOption } from './BlockFields';
import { apiGetPublicMetaobjectDefinitions, type PublicMetaobjectDefinition } from '@/api/services/metaobjects';
import { apiListMetafieldDefinitions, type MetafieldDefinition, type MetafieldOwnerResource } from '@/api/services/metafields';
import { FOCAL_POINTS } from '@/features/storefront-themes/imageFit';
import { ProductRichEditor } from '@/features/seller/store/Dashboard/StoreSection/products/ProductContentFields';
import { FormFieldsEditor } from './FormFieldsEditor';
import { ReviewFieldsEditor } from './ReviewFieldsEditor';
import { SocialIcon } from '@/features/storefront-themes/navigation/FooterParts';
import { ChromeIcon } from '@/features/storefront/chrome/ChromeIcon';
import { BrandIconSearch } from './BrandIconSearch';
import { ServicePickerField } from './ServicePickerField';
import { VideoRangeBar } from './VideoRangeBar';

const MediaLibraryPickerModal = lazy(() => import('./MediaLibraryPickerModal').then(m => ({ default: m.MediaLibraryPickerModal })));

/**
 * The schema-driven settings engine — this is the piece that was entirely
 * missing before: every section/block type used to need its own hand-written
 * `if (type === '…')` branch in `SectionFields.tsx`/`BlockFields.tsx`. Now a
 * section or block type just DECLARES an array of `FieldSchema` (see
 * `sectionRegistry.ts`'s `settingsSchema`/`BLOCK_SCHEMAS`) and this one
 * generic form renders it — adding a new field to an existing type, or even
 * a whole new type, means editing the schema array, never this file.
 *
 * Scope: this drives a section's OWN settings and a block's OWN settings —
 * both are flat `Record<string, any>` objects. `nav_link`/`footer_column`
 * are the one deliberate, disclosed exception (recursive nested-link-list
 * editors, not flat settings) and stay hand-written in `BlockFields.tsx`,
 * matching this codebase's own established convention for those two types.
 *
 * Backend validation (`section-settings.validator.ts`) is NOT derived from
 * this schema — the frontend (React) and backend (NestJS) are separate
 * codebases with no shared runtime/package, so there is no single file that
 * drives both the way a Shopify section's `{% schema %}` block does. This
 * schema is the single source of truth for the EDITOR; the validator stays
 * its own explicit, hand-maintained source of truth for what the SERVER
 * accepts. Keep the two in sync by hand when either changes.
 */

export type FieldKind =
  | 'socialIcon'
  | 'text' | 'textarea' | 'richtext' | 'number' | 'select' | 'checkbox'
  | 'image' | 'images' | 'video' | 'videoRange' | 'url' | 'link' | 'datetime' | 'color' | 'focalPoint'
  | 'categoryPicker' | 'collectionPicker' | 'categoryMultiPicker' | 'collectionMultiPicker' | 'categoryTiles' | 'productMultiPicker' | 'serviceMultiPicker'
  | 'metaobjectTypePicker' | 'metafieldKeyPicker'
  | 'itemList' | 'shareNetworks' | 'formFields' | 'reviewFields'
  /** A short list of tags / vendors as chips (`listSource`), and a live "N products match" line for a section's product rules. */
  | 'valueList' | 'productRulesPreview';

/** `socialIcon` = a social platform key (facebook, instagram…): the dropdown shows that brand's icon beside the label. */
export interface FieldOption { value: string; label: string; socialIcon?: string }

/** The saved moment (ISO, UTC) shown on the seller's own clock: a datetime-local input has no zone, so showing the UTC digits moved every time by the seller's UTC offset. */
const isoToLocalInput = (value: unknown): string => (typeof value === 'string' ? toStoreInput(value) : '');

export interface FieldSchema {
  /** The key this field reads/writes on the settings object — `settings.ctaLink`, `product.categoryId`, etc. */
  key: string;
  kind: FieldKind;
  label: string;
  hint?: string;
  required?: boolean;
  /** Applied once, the first time this field is ever rendered for a fresh settings object — NOT re-applied on every render (see `sectionRegistry.ts`'s `defaultSettings`/`defaultBlockSettings`, which is what actually seeds a new section/block; this is just what an empty input shows). */
  placeholder?: string;
  options?: FieldOption[]; // 'select'
  listSource?: 'tags' | 'vendors'; // 'valueList'
  min?: number; max?: number; step?: number; // 'number'
  /** 'number' only — range of the slider shown above the number box (the box itself accepts the full min..max). Without it, a field whose min..max span is 400 or less gets a slider over its whole range. */
  slide?: [number, number];
  maxLength?: number; // 'text' | 'textarea'
  rows?: number; // 'textarea'
  /** Renders this field as half-width, paired with the next `half: true` field into one row — mirrors the old hand-written `grid grid-cols-2` layouts (e.g. testimonial's Author name/Author role). */
  half?: boolean;
  /** 'checkbox' only — an unset value means OFF (default is ON). */
  defaultOff?: boolean;
  /** 'video' only — also accept a pasted https video link (.mp4 / .webm), not just an uploaded file. */
  allowLink?: boolean;
  /** 'videoRange' only — `key` is the start-second key; `endKey` the stop-second key; `videoKeys` the settings keys that hold the video link (first filled one is read for the length). */
  endKey?: string;
  videoKeys?: string[];
  /** 'select' only — store the chosen option as a Number (e.g. `columns`), not the raw string the <select> element gives back. */
  numeric?: boolean;
  /** Other settings keys to null out when this field changes — e.g. picking a category clears a previously-picked collection on the same "filter to" slot, matching the old hand-written mutual-exclusivity behavior. */
  clears?: string[];
  /** 'categoryMultiPicker' / 'collectionMultiPicker' only — the older single-id key this list replaces (still read, cleared on the first change). */
  legacyKey?: string;
  /** 'socialIcon' only — key prefix for the stored keys (e.g. 'sep' saves sepIcon / sepIconPath / sepIconUrl). */
  iconPrefix?: string;
  /** 'socialIcon' only — do not fill an empty `label` with the picked icon's name. */
  noLabelFill?: boolean;
  /** Conditional visibility — reads the section/block's OTHER settings, e.g. `s => s.source === 'category'`. Replaces what used to be an inline `{settings.x === 'y' && …}` JSX guard. */
  showIf?: (settings: Record<string, any>) => boolean;
  /** 'metafieldKeyPicker' only — Phase 9, Dynamic Sources: the sibling
   *  field's `key` this picker overrides once a real custom field is
   *  connected (e.g. `paragraph`'s `dynamicSourceKey` row pairs with its
   *  own `text` row). `SchemaForm` dims that field and shows why, so the
   *  seller can always see which value is actually in control — see this
   *  field's own render logic below. */
  pairsWith?: string;
}

const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none';
const ta  = `${inp} resize-y min-h-[80px]`;

export function EntityPickerField({ mode, multiple, value, onPick, label, storeId }: {
  mode: EntityPickerMode;
  multiple: boolean;
  value: string | string[] | undefined;
  onPick: (ids: string[]) => void;
  label: string;
  storeId: string;
}) {
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const selectedIds = multiple ? (Array.isArray(value) ? value : []) : (value ? [value as string] : []);
  const idsKey = selectedIds.join(',');
  const countLabel = multiple
    ? (selectedIds.length > 0 ? `${selectedIds.length} selected — change` : label)
    : (selectedIds.length > 0 ? 'Change selection' : label);

  // Resolve the saved ids to names so the seller sees what is selected without opening the picker.
  useEffect(() => {
    let cancelled = false;
    const missing = selectedIds.filter(id => !(id in names));
    if (missing.length === 0) return;
    Promise.allSettled(missing.map(async id => {
      if (mode === 'categories') return [id, (await apiGetCategoryById(id)).data.category.name] as const;
      if (mode === 'collections') return [id, (await apiGetCollection(storeId, id)).data.name] as const;
      return [id, (await apiGetMyProductById(id)).data.product.name] as const;
    })).then(results => {
      if (cancelled) return;
      const found: Record<string, string> = {};
      results.forEach((r, i) => { found[missing[i]] = r.status === 'fulfilled' ? r.value[1] : 'Deleted item'; });
      setNames(prev => ({ ...prev, ...found }));
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, mode, storeId]);

  const remove = (id: string) => onPick(selectedIds.filter(x => x !== id));
  return (
    <>
      {selectedIds.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedIds.map(id => (
            <span key={id} className="inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 text-[12px] rounded-full bg-cream text-charcoal border border-bone">
              <span className="truncate">{names[id] ?? 'Loading…'}</span>
              <button type="button" onClick={() => remove(id)} aria-label={`Remove ${names[id] ?? 'item'}`}
                className="bg-transparent border-none cursor-pointer text-slate leading-none p-0">✕</button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-slate m-0">Nothing selected{mode === 'products' ? '' : ' — showing all'}</p>
      )}
      <button type="button" onClick={() => setOpen(true)}
        className="text-left px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white cursor-pointer">
        {countLabel}
      </button>
      {open && (
        <EntityPickerModal
          open={open}
          onClose={() => setOpen(false)}
          mode={mode}
          storeId={storeId}
          multiple={multiple}
          initialSelectedIds={selectedIds}
          onConfirm={ids => { onPick(ids); setOpen(false); }}
        />
      )}
    </>
  );
}

// Metaobject types are entirely seller-created and open-ended (unlike
// categories/collections/products, which already have `EntityPickerModal`'s
// searchable-modal infrastructure) — but the value this field actually
// stores is the definition's stable `type` slug, not a Mongo `_id`, so
// routing it through that id-shaped picker would need translating between
// the two on every read/write. A plain dynamically-populated `<select>` is
// simpler and matches what's normally a short, hand-curated list of content
// types (Team Member, Size Guide, …), not something that needs search/paging.
function MetaobjectTypePickerField({ value, storeId, onChange }: { value: string | undefined; storeId: string; onChange: (type: string) => void }) {
  const [defs, setDefs] = useState<PublicMetaobjectDefinition[] | null>(null);

  useEffect(() => {
    apiGetPublicMetaobjectDefinitions(storeId).then(res => setDefs(res.data)).catch(() => setDefs([]));
  }, [storeId]);

  if (defs === null) return <div className={inp}>Loading content types…</div>;
  if (defs.length === 0) return <div className={`${inp} text-slate`}>No content types yet — create one under "Content Types" in the sidebar first.</div>;

  return (
    <Select value={value ?? ''} onChange={e => onChange(e.target.value)}>
      <option value="" disabled>Choose a content type…</option>
      {defs.map(d => <option key={d._id} value={d.type}>{d.name}</option>)}
    </Select>
  );
}

// "Dynamic Sources" — binds a field (a paragraph/heading block's `text`, or
// a rich_text section's own `heading`) to one of this store's own real
// custom fields instead of a static value (see
// FashionContentBlocks.tsx's identical consumer
// side). Previously this was two raw text inputs (namespace + key) a
// seller had to type by hand, exact-match, with a silent no-op on any typo
// — found during the Catalog audit. A real dropdown of the store's own
// definitions removes that entire error class; namespace is always
// 'custom' today (see MetafieldDefinition's own doc comment), so this
// field only needs to store the key.
//
// Phase 9 — generalized beyond the original Product-only, paragraph-only
// MVP: `ownerResource` is now the real context of whatever's being edited
// (resolved by `ThemeCustomizePage.tsx` per scope — Product Template →
// 'product', Collection Template → 'collection', a custom Page → 'page',
// Blog Article Template → 'article'), not a hardcoded literal — a store's
// own Category-scoped fields are deliberately never offered here, since no
// Customize scope represents a single real Category to resolve one
// against. `json`-typed fields are filtered out — this field always feeds
// a plain-text-rendering setting, and a raw JSON blob pasted inline would
// be a real, visible footgun (matches the backend's own
// `DYNAMIC_SOURCE_INCOMPATIBLE_TYPES`, kept in sync by hand).
function MetafieldKeyPickerField({ value, storeId, ownerResource, onChange }: { value: string | undefined; storeId: string; ownerResource?: MetafieldOwnerResource | null; onChange: (key: string) => void }) {
  const [defs, setDefs] = useState<MetafieldDefinition[] | null>(null);

  useEffect(() => {
    if (!ownerResource) { setDefs([]); return; }
    setDefs(null);
    apiListMetafieldDefinitions(storeId, ownerResource).then(res => setDefs(res.data.filter(d => d.type !== 'json'))).catch(() => setDefs([]));
  }, [storeId, ownerResource]);

  if (!ownerResource) {
    return <div className={`${inp} text-slate`}>Dynamic sources aren't available in this context — there's no single real item here to bind a custom field to.</div>;
  }
  if (defs === null) return <div className={inp}>Loading custom fields…</div>;
  if (defs.length === 0) {
    return <div className={`${inp} text-slate`}>No {ownerResource} custom fields yet — create one under "Custom Fields" in the sidebar first.</div>;
  }

  const connected = defs.find(d => d.key === value);

  return (
    <div className="flex flex-col gap-1.5">
      <Select value={value ?? ''} onChange={e => onChange(e.target.value)}>
        <option value="">— Use the plain value above —</option>
        {defs.map(d => <option key={d._id} value={d.key}>{d.name}</option>)}
      </Select>
      {connected && (
        <p className="flex items-center gap-1 text-[11px] font-semibold text-success">
          🔗 Connected — resolves to this {ownerResource}'s real "{connected.name}" value
        </p>
      )}
    </div>
  );
}

/** Upload a video file (public Cloudinary upload) and keep its URL — the
 *  alternative to pasting a YouTube/Vimeo link, like Shopify's Video section. */
export function VideoUploadField({ value, onChange, storeId, allowLink = false }: { value: string | undefined; onChange: (url: string) => void; storeId: string; allowLink?: boolean }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { upload, uploading: hookUploading, error } = useUpload('public');
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState('');
  const uploading = hookUploading || busy;
  const hasUploaded = !!value && (!allowLink || /^https:\/\/res\.cloudinary\.com\//i.test(value));
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) { setFileError('Please choose a video file (MP4, WebM or MOV).'); return; }
    if (file.size > 100 * 1024 * 1024) { setFileError('This video is larger than 100 MB. Compress it or use a YouTube/Vimeo link.'); return; }
    setFileError('');
    setBusy(true);
    (storeId ? apiUploadMediaAsset(storeId, file).then(res => ({ url: res.data.url })) : upload(file))
      .then(d => { if (d?.url) onChange(d.url); else setFileError('Upload finished but no video link came back. Try again.'); })
      .catch((err: unknown) => setFileError(err instanceof Error && err.message ? err.message : 'Video upload failed. Check your connection and try again.'))
      .finally(() => setBusy(false));
  };
  return (
    <div className="flex flex-col gap-2">
      {hasUploaded ? (
        <>
          <video src={value} controls className="w-full rounded-lg bg-black max-h-[220px]" />
          <button type="button" onClick={() => onChange('')} className="text-[12px] font-semibold text-error bg-transparent border-none cursor-pointer text-left">Remove video</button>
        </>
      ) : (
        <>
          {allowLink && (
            <input type="url" className={inp} placeholder="Paste a video link (.mp4 or .webm)" defaultValue={value ?? ''}
              onPaste={e => { const v = e.clipboardData.getData('text').trim(); if (/^https?:\/\//i.test(v)) { e.preventDefault(); onChange(v); } }}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); const v = e.currentTarget.value.trim(); if (v !== (value ?? '')) onChange(v); } }}
              onBlur={e => { const v = e.target.value.trim(); if (v !== (value ?? '')) onChange(v); }} aria-label="Video link" />
          )}
          <label className={`flex items-center justify-center py-6 rounded-lg border-2 border-dashed border-bone text-[13px] text-slate ${uploading ? 'cursor-wait opacity-60' : 'cursor-pointer hover:border-brand-orange'}`}>
            {uploading ? 'Uploading video…' : 'Click to upload a video'}
            <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={onFile} disabled={uploading} />
          </label>
        </>
      )}
      {!hasUploaded && storeId && !uploading && (
        <button type="button" onClick={() => setPickerOpen(true)} className="self-start text-[11px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer">Browse video library</button>
      )}
      {(fileError || error) && <p role="alert" className="text-[11px] text-error">{fileError || error}</p>}
      {pickerOpen && <Suspense fallback={null}><MediaLibraryPickerModal open onClose={() => setPickerOpen(false)} storeId={storeId} mediaType="video" onSelect={url => { onChange(url); setPickerOpen(false); }} /></Suspense>}
    </div>
  );
}

function ItemListField({ items, onChange, max = 20 }: { items: string[]; onChange: (next: string[]) => void; max?: number }) {
  const list = items.length > 0 ? items : [''];
  return (
    <div className="flex flex-col gap-2">
      {list.map((item, i) => (
        <div key={i} className="flex gap-2">
          <input className={inp} value={item} onChange={e => onChange(list.map((it, j) => j === i ? e.target.value : it))} />
          <button type="button" onClick={() => onChange(list.filter((_, j) => j !== i))} className="text-error bg-transparent border-none cursor-pointer px-2">×</button>
        </div>
      ))}
      {list.length < max && (
        <button type="button" onClick={() => onChange([...list, ''])} className="text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left">+ Add item</button>
      )}
    </div>
  );
}

const SHARE_NETWORKS_UI: Array<[key: string, label: string, onByDefault: boolean]> = [
  ['facebook', 'Facebook', true], ['x', 'X (Twitter)', true], ['pinterest', 'Pinterest', true], ['whatsapp', 'WhatsApp', true],
  ['email', 'Email', true], ['linkedin', 'LinkedIn', false], ['telegram', 'Telegram', false],
];
const SHARE_SUGGESTIONS: Array<[label: string, link: string]> = [
  ['Reddit', 'https://www.reddit.com/submit?url={url}&title={title}'],
  ['Tumblr', 'https://www.tumblr.com/widgets/share/tool?canonicalUrl={url}&title={title}'],
  ['VK', 'https://vk.com/share.php?url={url}'],
];
const parseShareLines = (text: unknown): Array<{ label: string; link: string }> =>
  (typeof text === 'string' ? text.split(/\r?\n/) : []).flatMap(line => {
    const i = line.indexOf('|');
    return i > 0 ? [{ label: line.slice(0, i).trim(), link: line.slice(i + 1).trim() }] : [];
  });

/** A social link's own icon: search the whole brand-icon library, or upload any image. Saves `icon` (name), `iconPath` (SVG path) or `iconUrl` (image). */
export function SocialIconField({ settings, set, storeId, prefix, noLabelFill }: { settings: Record<string, any>; set: (patch: Record<string, any>) => void; storeId: string; prefix?: string; noLabelFill?: boolean }) {
  // `prefix` (e.g. 'sep') lets one settings object hold a second picked icon: sepIcon / sepIconPath / sepIconUrl.
  const k = (name: 'icon' | 'iconPath' | 'iconUrl') => (prefix ? prefix + name[0].toUpperCase() + name.slice(1) : name);
  const iconUrl = typeof settings[k('iconUrl')] === 'string' ? settings[k('iconUrl')] : '';
  const iconPath = typeof settings[k('iconPath')] === 'string' ? settings[k('iconPath')] : '';
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2 text-[12px] text-slate">
        <span className="grid h-8 w-8 place-items-center rounded border border-bone bg-bone text-charcoal">
          {(iconUrl || iconPath) ? <ChromeIcon icon="link" iconUrl={iconUrl} iconPath={iconPath} size={18} /> : <ChromeIcon icon="link" size={18} />}
        </span>
        {iconUrl ? 'Your uploaded image' : iconPath ? `${(!noLabelFill && settings.label) || settings[k('icon')] || 'Brand'} icon` : 'No icon picked yet. Search below, or upload your own.'}
      </div>
      <BrandIconSearch
        selectedSlug={iconUrl ? undefined : String(settings[k('icon')] ?? '')}
        onPick={p => set({ [k('icon')]: p.icon, [k('iconPath')]: p.iconPath, [k('iconUrl')]: '', ...(settings.label || noLabelFill ? {} : { label: p.title }) })}
      />
      <div>
        <div className="mb-1 text-[11.5px] text-slate">Or upload your own icon</div>
        <ImageUpload value={iconUrl ? [iconUrl] : []} onChange={urls => set({ [k('iconUrl')]: urls[0] ?? '', ...(urls[0] ? { [k('iconPath')]: '', [k('icon')]: '' } : {}) })} maxFiles={1} storeId={storeId} />
      </div>
    </div>
  );
}

/** Product Share popup: switch networks on/off and add any other site with its own share link. */
function ShareNetworksField({ settings, set }: { settings: Record<string, any>; set: (patch: Record<string, any>) => void }) {
  const [name, setName] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const own = parseShareLines(settings.customLinks);
  const save = (list: Array<{ label: string; link: string }>) => set({ customLinks: list.map(l => `${l.label} | ${l.link}`).join('\n') });
  const add = (label: string, url: string) => {
    const l = label.trim().slice(0, 30);
    const u = url.trim();
    if (!l) return setError('Type the name of the site, e.g. Reddit.');
    if (!/^https:\/\//i.test(u) || !u.includes('{url}')) return setError('The link must start with https:// and contain {url} where the product link goes.');
    if (own.length >= 10) return setError('You can add up to 10 links.');
    save([...own, { label: l, link: u }]);
    setName(''); setLink(''); setError('');
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {SHARE_NETWORKS_UI.map(([key, label, onByDefault]) => (
          <div key={key} className="flex items-center justify-between">
            <span className="text-[12px] text-charcoal">{label}</span>
            <Toggle checked={settings[key] ? settings[key] === 'show' : onByDefault} onChange={v => set({ [key]: v ? 'show' : 'hide' })} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 border-t border-bone pt-3">
        <p className="m-0 text-[12px] font-semibold text-charcoal">Add another site</p>
        {own.map((l, i) => (
          <div key={i} className="flex items-center gap-2 rounded-lg border border-bone bg-cream px-2.5 py-1.5">
            <span className="shrink-0 text-[12px] font-semibold text-charcoal">{l.label}</span>
            <span className="min-w-0 flex-1 truncate text-[11px] text-slate" title={l.link}>{l.link}</span>
            <button type="button" onClick={() => save(own.filter((_, j) => j !== i))} aria-label={`Remove ${l.label}`} className="border-none bg-transparent px-1 text-error cursor-pointer">✕</button>
          </div>
        ))}
        {SHARE_SUGGESTIONS.some(([label]) => !own.some(l => l.label === label)) && (
          <div className="flex flex-wrap gap-1.5">
            {SHARE_SUGGESTIONS.filter(([label]) => !own.some(l => l.label === label)).map(([label, url]) => (
              <button key={label} type="button" onClick={() => add(label, url)} className="rounded-full border border-bone bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-orange cursor-pointer">+ {label}</button>
            ))}
          </div>
        )}
        <input className={inp} maxLength={30} placeholder="Site name (e.g. Snapchat)" value={name} onChange={e => setName(e.target.value)} aria-label="Site name" />
        <input className={inp} placeholder="https://site.com/share?url={url}" value={link} onChange={e => setLink(e.target.value)} aria-label="Share link" />
        <button type="button" onClick={() => add(name, link)} className="self-start rounded-lg bg-brand-orange px-3 py-1.5 text-[12px] font-semibold text-white border-none cursor-pointer">Add</button>
        {error && <p className="m-0 text-[11px] text-error">{error}</p>}
        <p className="m-0 text-[11px] text-slate">Put {'{url}'} in the link where the product page link goes (and {'{title}'} for the product name). Tip: search "&lt;site&gt; share url" to find the link.</p>
      </div>
    </div>
  );
}

function renderField(field: FieldSchema, settings: Record<string, any>, setRaw: (patch: Record<string, any>) => void, storeId: string, pageOptions: PageOption[], ownerResource?: MetafieldOwnerResource | null) {
  const value = settings[field.key];
  // Wraps `set` so every field's change also nulls out whatever `clears`
  // declares — one mechanism for every "picking A un-picks B" case (source
  // switches, mutually-exclusive category/collection filters) instead of a
  // bespoke onChange per field like the old hand-written forms had.
  const set = (patch: Record<string, any>) => {
    if (!field.clears?.length) return setRaw(patch);
    setRaw({ ...patch, ...Object.fromEntries(field.clears.map(k => [k, undefined])) });
  };

  switch (field.kind) {
    case 'text':
      return <input className={inp} maxLength={field.maxLength ? Math.max(field.maxLength, 1000) : undefined} placeholder={field.placeholder} value={value ?? ''} onChange={e => set({ [field.key]: e.target.value })} />;

    case 'url':
      return <input className={inp} type="url" placeholder={field.placeholder ?? 'https://…'} value={value ?? ''} onChange={e => set({ [field.key]: e.target.value })} />;

    case 'textarea':
      return <textarea className={ta} rows={field.rows} maxLength={field.maxLength ? Math.max(field.maxLength, 5000) : undefined} placeholder={field.placeholder} value={value ?? ''} onChange={e => set({ [field.key]: e.target.value })} />;

    // Shopify-style rich text: paragraphs, headings, bold/italic, lists, links. Stored as HTML; the storefront sanitises it when it draws it.
    case 'richtext':
      return <ProductRichEditor value={value ?? ''} onChange={html => set({ [field.key]: html })} label={field.label} placeholder={field.placeholder} minHeight={field.rows ? field.rows * 24 : 140} />;

    case 'number': {
      const span = field.min !== undefined && field.max !== undefined ? field.max - field.min : Infinity;
      const range: [number, number] | null = field.slide ?? (span <= 400 && field.min !== undefined && field.max !== undefined ? [field.min, field.max] : null);
      const numeric = typeof value === 'number' && Number.isFinite(value);
      const step = field.step ?? 1;
      return (
        <div className="flex flex-col gap-1.5">
          {range && (
            <div className="flex items-center gap-2">
              <input type="range" aria-label={field.label} className="flex-1 accent-brand-orange" min={range[0]} max={range[1]} step={step}
                value={numeric ? Math.max(range[0], Math.min(range[1], value as number)) : range[0]}
                onChange={e => set({ [field.key]: Number(e.target.value) })} />
              {numeric && <button type="button" className="text-[11px] underline text-slate" onClick={() => set({ [field.key]: undefined })}>Reset</button>}
            </div>
          )}
          <input
            type="number" className={inp} min={field.min} max={field.max} step={step} placeholder={field.placeholder}
            value={value ?? ''}
            onChange={e => {
              if (e.target.value === '') return set({ [field.key]: undefined });
              let n = Number(e.target.value);
              if (field.max !== undefined) n = Math.min(field.max, n);
              set({ [field.key]: n });
            }}
            onBlur={e => {
              const n = Number(e.target.value);
              if (e.target.value !== '' && field.min !== undefined && n < field.min) set({ [field.key]: field.min });
            }}
          />
        </div>
      );
    }

    case 'socialIcon':
      return <SocialIconField settings={settings} set={set} storeId={storeId} prefix={field.iconPrefix} noLabelFill={field.noLabelFill} />;

    case 'select':
      return (
        <Select
          value={String(value ?? field.options?.[0]?.value ?? '')}
          onChange={e => set({ [field.key]: field.numeric ? Number(e.target.value) : e.target.value })}
          options={(field.options ?? []).map(o => ({ value: o.value, label: o.label, icon: o.socialIcon ? <SocialIcon platform={o.socialIcon} size={14} /> : undefined }))}
        />
      );

    case 'checkbox':
      return (
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-charcoal">{field.label}</span>
          <Toggle checked={field.defaultOff ? value === true : value !== false} onChange={v => set({ [field.key]: v })} />
        </div>
      );

    case 'shareNetworks':
      return <ShareNetworksField settings={settings} set={set} />;

    case 'reviewFields':
      return <ReviewFieldsEditor settings={settings} set={set} storeId={storeId} />;

    case 'formFields':
      return <FormFieldsEditor settings={settings} set={set} storeId={storeId} />;

    case 'focalPoint': {
      // 3×3 grid: which part of the image must stay visible when it is cropped (becomes CSS object-position).
      const current = value ?? 'center';
      return (
        <div role="radiogroup" aria-label={field.label} className="grid grid-cols-3 gap-1 w-[96px]">
          {FOCAL_POINTS.map(p => (
            <button
              key={p} type="button" role="radio" aria-checked={current === p} aria-label={p}
              title={p}
              onClick={() => set({ [field.key]: p })}
              className={`h-8 rounded-md border cursor-pointer ${current === p ? 'bg-brand-orange border-brand-orange' : 'bg-white border-bone hover:border-brand-orange'}`}
            />
          ))}
        </div>
      );
    }

    case 'color':
      // Empty = "use the theme's own colour"; the backend only accepts #RRGGBB.
      return (
        <div className="flex items-center gap-2">
          <ColorField compact aria-label={field.label} value={/^#[0-9a-fA-F]{6}$/.test(value ?? '') ? value : '#ffffff'} onChange={e => set({ [field.key]: e.target.value })} />
          <span className="text-[12px] text-slate">{value || 'Theme default'}</span>
          {value && (
            <button type="button" className="text-[12px] text-slate underline" onClick={() => set({ [field.key]: '' })}>Reset</button>
          )}
        </div>
      );

    case 'image':
      return <ImageUpload value={value ? [value] : []} onChange={urls => {
        const url = urls[0] ?? '';
        // Remember the picture's shape next to it so a storefront can reserve its height before it loads (no layout jump).
        if (field.key !== 'imageUrl') { set({ [field.key]: url }); return; }
        set({ [field.key]: url, imageRatio: null });
        if (!url) return;
        const probe = new Image();
        // One patch with both values: `set` spreads the settings it was rendered with, so a later partial patch would undo the picture.
        probe.onload = () => { if (probe.naturalWidth && probe.naturalHeight) set({ [field.key]: url, imageRatio: Math.round((probe.naturalWidth / probe.naturalHeight) * 1000) / 1000 }); };
        probe.src = url;
      }} maxFiles={1} storeId={storeId} />;

    case 'images':
      return <ImageUpload value={Array.isArray(value) ? value : []} onChange={urls => set({ [field.key]: urls.slice(0, field.max ?? 6) })} maxFiles={field.max ?? 6} storeId={storeId} />;

    case 'videoRange': {
      const url = (field.videoKeys ?? []).map(k => String(settings[k] ?? '')).find(Boolean) ?? '';
      return <VideoRangeBar url={url} start={Number(settings[field.key]) || 0} end={Number(settings[field.endKey ?? '']) || 0} onChange={r => set({ [field.key]: r.start || null, [field.endKey ?? 'videoEnd']: r.end || null })} />;
    }

    case 'video':
      return <VideoUploadField value={value} onChange={url => set({ [field.key]: url })} storeId={storeId} allowLink={field.allowLink} />;

    case 'link':
      return (
        <LinkTargetFields
          value={(value as LinkTarget) ?? { linkType: 'home' }}
          onChange={next => set({ [field.key]: next })}
          pageOptions={pageOptions}
          storeId={storeId}
        />
      );

    case 'datetime':
      return (
        <DateTimeField value={isoToLocalInput(value)} onChange={e => set({ [field.key]: fromStoreInput(e.target.value) })} />
      );

    case 'categoryPicker':
      return <EntityPickerField mode="categories" multiple={false} value={value} storeId={storeId} label="Choose a category" onPick={ids => set({ [field.key]: ids[0] })} />;

    case 'collectionPicker':
      return <EntityPickerField mode="collections" multiple={false} value={value} storeId={storeId} label="Choose a collection" onPick={ids => set({ [field.key]: ids[0] })} />;

    case 'categoryMultiPicker':
    case 'collectionMultiPicker': {
      // `legacyKey` = the older single-id setting: shown as a one-item list until the seller changes it, then cleared.
      const old = field.legacyKey ? settings[field.legacyKey] : undefined;
      const list = Array.isArray(value) && value.length ? value : (typeof old === 'string' && old ? [old] : []);
      const isCat = field.kind === 'categoryMultiPicker';
      return <EntityPickerField mode={isCat ? 'categories' : 'collections'} multiple value={list} storeId={storeId}
        label={isCat ? 'Choose categories' : 'Choose collections'}
        onPick={ids => set({ [field.key]: ids.slice(0, 12), ...(field.legacyKey ? { [field.legacyKey]: undefined } : {}) })} />;
    }

    case 'categoryTiles':
      return <CategoryTilesField categoryIds={Array.isArray(settings.categoryIds) ? settings.categoryIds : []} tiles={Array.isArray(value) ? value : []}
        onChange={next => set({ [field.key]: next })} storeId={storeId} pageOptions={pageOptions} />;

    case 'serviceMultiPicker':
      return <ServicePickerField value={value} storeId={storeId} onChange={ids => set({ [field.key]: ids })} />;

    case 'valueList':
      return <ValueListField value={value} source={field.listSource ?? 'tags'} storeId={storeId} onChange={next => set({ [field.key]: next })} />;

    case 'productRulesPreview':
      return <RulesPreviewField settings={settings} storeId={storeId} />;

    case 'productMultiPicker':
      return <EntityPickerField mode="products" multiple value={value} storeId={storeId} label="Choose products" onPick={ids => set({ [field.key]: ids })} />;

    case 'metaobjectTypePicker':
      return <MetaobjectTypePickerField value={value} storeId={storeId} onChange={type => set({ [field.key]: type })} />;

    case 'metafieldKeyPicker':
      // Real, previously-latent bug found via end-to-end testing: this only
      // ever wrote `dynamicSourceKey`, never the sibling `dynamicSourceNamespace`
      // the backend's `assertDynamicSource` requires set together (see
      // `section-settings.validator.ts`) — every save through this picker
      // was rejected with a 400 the moment it was actually exercised.
      // Namespace is always 'custom' (no UI to choose another — see
      // `MetafieldDefinition`'s own doc comment), so it's set as a fixed
      // pair with the key, and cleared together too.
      return <MetafieldKeyPickerField value={value} storeId={storeId} ownerResource={ownerResource} onChange={key => set({ [field.key]: key, dynamicSourceNamespace: key ? 'custom' : '' })} />;

    case 'itemList':
      return <ItemListField items={Array.isArray(value) ? value : []} onChange={next => set({ [field.key]: next })} max={field.max} />;

    default:
      return null;
  }
}

/** Generic renderer for any `FieldSchema[]` — powers both section settings and (non-recursive) block settings. */
export function SchemaForm({ schema, settings, onChange, storeId, pageOptions, ownerResource }: {
  schema: FieldSchema[];
  settings: Record<string, any>;
  onChange: (next: Record<string, any>) => void;
  storeId: string;
  pageOptions?: PageOption[];
  /** Phase 9 — Dynamic Sources: the real resource type whatever's currently
   *  being edited belongs to (see `MetafieldKeyPickerField`'s own doc
   *  comment). `undefined`/`null` for any caller that never has a
   *  `metafieldKeyPicker` field in its schema at all — harmless either way,
   *  since that field kind is the only thing that reads it. */
  ownerResource?: MetafieldOwnerResource | null;
}) {
  const set = (patch: Record<string, any>) => onChange({ ...settings, ...patch });
  // A custom-field picker with no real item to bind to is just a dead box, so hide it.
  const visible = schema.filter(f => (!f.showIf || f.showIf(settings)) && !(f.kind === 'metafieldKeyPicker' && !ownerResource && !settings[f.key]));
  // Phase 9 — a field currently overridden by a connected dynamic source
  // (see `FieldSchema.pairsWith`) — dimmed below so it's always visually
  // clear which value (the static one, or the connected custom field) is
  // actually in control, rather than showing two live-looking inputs.
  const boundAwayKeys = new Set(
    schema.filter(f => f.kind === 'metafieldKeyPicker' && f.pairsWith && !!settings[f.key]).map(f => f.pairsWith as string),
  );

  const rows: FieldSchema[][] = [];
  for (let i = 0; i < visible.length; i++) {
    const f = visible[i];
    if (f.half && visible[i + 1]?.half) { rows.push([f, visible[i + 1]]); i++; }
    else rows.push([f]);
  }

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <div key={row.map(f => f.key).join('+') || i} className={row.length === 2 ? 'grid grid-cols-2 gap-2' : undefined}>
          {row.map(field => {
            const dimmed = boundAwayKeys.has(field.key);
            return field.kind === 'checkbox' ? (
              <div key={field.key} className={dimmed ? 'opacity-50 pointer-events-none' : undefined}>{renderField(field, settings, set, storeId, pageOptions ?? [], ownerResource)}</div>
            ) : (
              <Field key={field.key} label={field.label} required={field.required} hint={dimmed ? 'Unused — a custom field is connected below.' : undefined}>
                <div className={dimmed ? 'opacity-50 pointer-events-none' : undefined}>
                  {renderField(field, settings, set, storeId, pageOptions ?? [], ownerResource)}
                </div>
              </Field>
            );
          })}
        </div>
      ))}
    </div>
  );
}
