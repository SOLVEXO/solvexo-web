import '@/features/storefront-themes/editorThemes';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Plus, Search } from 'lucide-react';
import { Modal } from '@/components/comman/ui';
import { SECTION_META, SECTION_META_BY_TYPE } from './sectionRegistry';
import { customSectionsOf } from '@/features/storefront-themes/themeManifest';
import { DEFAULT_THEME_ID } from '@/features/storefront-themes/registry';
import type { ThemeCustomSectionPreset } from '@/features/storefront-themes/themeManifest';
import { metaForCustomDef, newCustomSection } from './themeSectionMeta';
import { SECTION_PRESETS, PRESET_CATEGORIES, PAGE_LAYOUTS, type PresetCategory } from './sectionPresets';
import type { SectionType } from '@/api/services/storefrontTypes';
import type { SavedSectionEntry } from '@/api/services/savedSections';
import type { StoreSectionDef } from '@/api/services/storeSectionDefs';
import { storeDefToThemeDef } from '@/features/storefront-themes/storeSections/storeDefToThemeDef';
import { SavedSectionsPicker } from './SavedSectionParts';
import type { SavedSectionLibrary } from './useSavedSectionLibrary';
import type { StoreThemeData } from '@/api/services/storeTheme';
import { SectionPreviewCard, PreviewHost } from './SectionPreviewCard';
import { SECTION_CATALOGUE, CATALOGUE_GROUPS, NEEDS_SETUP, NO_LIVE_PREVIEW, suggestedTypesFor, type CatalogueGroup } from './sectionCatalogue';
import type { PreviewSectionInput } from './SectionPreviewCard';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { setPreviewSample } from '@/api/services/previewSample';

const RECENT_KEY = 'sx:recent-sections';
type Recent = { kind: 'preset' | 'type'; id: string; label: string };
function readRecent(): Recent[] { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((r: Recent) => r && typeof r.id === 'string').slice(0, 5) : []; } catch { return []; } }
function writeRecent(r: Recent) { try { localStorage.setItem(RECENT_KEY, JSON.stringify([r, ...readRecent().filter(x => !(x.kind === r.kind && x.id === r.id))].slice(0, 5))); } catch { /* storage full or blocked: not important */ } }


export interface PickedSection { type: SectionType; settings: Record<string, unknown>; blocks: { type: string; settings: Record<string, unknown> }[] }

const ACCENT = '#D97757';

/** A new section starts with a few example items (like Shopify's sample rows), so it is never an invisible empty section. */
const SAMPLE_BLOCKS: Record<string, { type: string; settings: Record<string, unknown> }[]> = {
  faq: [
    { type: 'faq_item', settings: { question: 'How long does delivery take?', answer: 'Most orders arrive in 2–5 working days.' } },
    { type: 'faq_item', settings: { question: 'What is your return policy?', answer: 'You can return unused items within 7 days of delivery.' } },
  ],
  feature_list: [
    { type: 'feature_item', settings: { icon: 'truck', title: 'Fast delivery', description: 'Orders leave our shop within 24 hours.' } },
    { type: 'feature_item', settings: { icon: 'shield', title: 'Secure payment', description: 'Pay online safely or on delivery.' } },
    { type: 'feature_item', settings: { icon: 'refresh', title: 'Easy returns', description: 'Changed your mind? Return within 7 days.' } },
  ],
  multicolumn: [
    { type: 'multicolumn_column', settings: { heading: 'Choose', body: 'Browse and add what you love to your cart.' } },
    { type: 'multicolumn_column', settings: { heading: 'Order', body: 'Pay online or choose cash on delivery.' } },
    { type: 'multicolumn_column', settings: { heading: 'Enjoy', body: 'We deliver to your door in a few days.' } },
  ],
  testimonials: [
    { type: 'testimonial', settings: { quote: 'Great quality and fast delivery. I will order again.', author: 'A happy customer' } },
    { type: 'testimonial', settings: { quote: 'Exactly as described. Friendly support too.', author: 'Another customer' } },
  ],
  trust_badges: [
    { type: 'trust_badge_item', settings: { icon: 'truck', text: 'Free delivery' } },
    { type: 'trust_badge_item', settings: { icon: 'shield', text: 'Secure payment' } },
    { type: 'trust_badge_item', settings: { icon: 'refresh', text: 'Easy returns' } },
  ],
  stats_counter: [
    { type: 'stat_item', settings: { value: '1,000+', label: 'Happy customers' } },
    { type: 'stat_item', settings: { value: '4.8', label: 'Average rating' } },
    { type: 'stat_item', settings: { value: '24h', label: 'Dispatch time' } },
  ],
  marquee: [
    { type: 'marquee_item', settings: { text: 'Free delivery over a set amount' } },
    { type: 'marquee_item', settings: { text: 'Easy 7-day returns' } },
  ],
  multirow: [
    { type: 'multirow_row', settings: { heading: 'Designed with care', body: 'Tell your story here: what you make and why it matters.' } },
  ],
  hero: [
    { type: 'hero_slide', settings: { imageUrl: '', heading: 'Welcome to our store', subheading: 'The new collection just arrived.', ctaText: 'Shop now', ctaLink: { linkType: 'home' }, focalPoint: 'center' } },
    { type: 'hero_slide', settings: { imageUrl: '', heading: 'Made with care', subheading: 'Quality you can feel in every detail.', ctaText: 'Explore', ctaLink: { linkType: 'home' }, focalPoint: 'center' } },
    { type: 'hero_slide', settings: { imageUrl: '', heading: 'This season’s offers', subheading: 'Free delivery on orders over a set amount.', ctaText: 'See offers', ctaLink: { linkType: 'home' }, focalPoint: 'center' } },
  ],
  rich_text: [
    { type: 'heading', settings: { text: 'Welcome to our store', level: 'h2' } },
    { type: 'paragraph', settings: { text: 'We make quality products with care and love.' } },
  ],
  image_with_text: [
    { type: 'image_text_pair', settings: { imageUrl: '', heading: 'About us', body: 'We design and make everything ourselves, right here.', ctaText: 'Read more', imagePosition: 'left' } },
  ],
  promo_cards: [
    { type: 'promo_card', settings: { imageUrl: '', eyebrow: 'New this season', heading: 'Summer Sale', body: 'Up to 40% off everything in the shop.', ctaText: 'Shop now', ctaStyle: 'solid' } },
  ],
  image_mosaic: [
    { type: 'mosaic_image', settings: { imageUrl: '', colSpan: 1, rowSpan: 1 } },
    { type: 'mosaic_image', settings: { imageUrl: '', colSpan: 1, rowSpan: 1 } },
    { type: 'mosaic_image', settings: { imageUrl: '', colSpan: 2, rowSpan: 1 } },
  ],
  collection_columns: [
    { type: 'collection_column', settings: { heading: 'Featured', source: 'newArrivals', limit: 3 } },
  ],
  product_tabs: [
    { type: 'collection_column', settings: { heading: 'New arrivals', source: 'newArrivals', limit: 8 } },
    { type: 'collection_column', settings: { heading: 'Best sellers', source: 'bestsellers', limit: 8 } },
    { type: 'collection_column', settings: { heading: 'On sale', source: 'onSale', limit: 8 } },
  ],
  logo_list: [
    { type: 'logo_item', settings: { imageUrl: '', alt: 'Brand logo' } },
    { type: 'logo_item', settings: { imageUrl: '', alt: 'Brand logo' } },
  ],
  collection_list: [
    { type: 'collection_item', settings: { title: 'Summer Collection', description: '', ctaText: 'Shop collection' } },
    { type: 'collection_item', settings: { title: 'New Arrivals', description: '', ctaText: 'Shop collection' } },
  ],
  collage: [
    { type: 'collage_item', settings: { imageUrl: '', heading: 'Featured look', link: { linkType: 'home' } } },
    { type: 'collage_item', settings: { imageUrl: '', heading: '', link: { linkType: 'home' } } },
  ],
  hero_split: [
    { type: 'hero_slide', settings: { imageUrl: '', heading: 'Fresh deals every day', subheading: 'Add your own picture and text.', ctaText: 'Shop now', ctaLink: { linkType: 'home' }, focalPoint: 'center' } },
    { type: 'hero_slide', settings: { imageUrl: '', heading: 'New arrivals', subheading: 'Second slide.', ctaText: 'Shop now', ctaLink: { linkType: 'home' }, focalPoint: 'center' } },
    { type: 'promo_card', settings: { slot: 'auto', imageUrl: '', heading: 'Side banner 1', ctaText: 'Shop now', ctaLink: { linkType: 'home' } } },
    { type: 'promo_card', settings: { slot: 'auto', imageUrl: '', heading: 'Side banner 2', ctaText: 'Shop now', ctaLink: { linkType: 'home' } } },
  ],
  layout_grid: [
    { type: 'layout_item', settings: { kind: 'heading', column: 1, text: 'Welcome', headingTag: 'h2' } },
    { type: 'layout_item', settings: { kind: 'text', column: 1, text: 'Your store, your way.' } },
  ],
  team_grid: [
    { type: 'team_member', settings: { imageUrl: '', name: 'Jane Doe', role: 'Founder', bio: 'Made it all happen.' } },
    { type: 'team_member', settings: { imageUrl: '', name: 'Ali Khan', role: 'Designer', bio: 'Every stitch tells a story.' } },
  ],
  contact_info: [
    { type: 'info_item', settings: { kind: 'address', label: '', value: '101, Business Plaza, Internet City' } },
    { type: 'info_item', settings: { kind: 'phone', label: '', value: '+92 300 1234 567' } },
    { type: 'info_item', settings: { kind: 'email', label: '', value: 'info@yourstore.com' } },
  ],
  store_locations: [
    { type: 'location_item', settings: { name: 'Main Shop', address: '123 Market Street', phone: '+92 300 0000000', email: 'hello@shop.com', hours: 'Mon–Sat, 10am–8pm', mapUrl: '' } },
  ],
};
/** Settings a new section of this type starts with besides its defaults (a countdown needs an end date or it shows nothing). */
const typeStart = (type: string): Record<string, unknown> => (type === 'drop_countdown' ? { heading: 'Big sale ends soon', subheading: 'While stocks last', targetDate: new Date(Date.now() + 7 * 86_400_000).toISOString(), ctaText: 'Shop the sale', ctaLink: { linkType: 'home' }, endedText: 'The sale has ended' } : {});
const sampleBlocks = (type: string) => (SAMPLE_BLOCKS[type] ?? []).map(b => ({ ...b, settings: { ...b.settings } }));
/** A ready design that ships no items of its own (e.g. a slideshow) starts with example ones, so it is never an empty box. */
const blocksOrSample = (type: string, blocks: { type: string; settings: Record<string, unknown> }[]) => (blocks.length ? blocks : sampleBlocks(type));

/** Shown while a preview is being drawn (no wireframe drawings: the picture is always the real section). */
function LoadingNote() { return <span role="status" aria-label="Loading preview" className="block h-full w-full animate-pulse rounded-md bg-[#efeae0]" />; }

/** Every card in the picker shows its preview in a box of the same size (a tall section is cut off, a short one sits at the top). */
const CARD_PREVIEW_RATIO = '16 / 10';
const CARD_BTN = "group relative flex h-full w-full flex-col gap-2 p-2 rounded-xl border border-bone bg-[#faf8f4] text-left cursor-pointer transition-colors hover:border-brand-orange/50 focus-visible:outline-2 focus-visible:outline-brand-orange "
  + "after:content-['+_Add'] after:absolute after:top-4 after:right-4 after:rounded-full after:bg-[#161412] after:px-2.5 after:py-1 after:text-[11.5px] after:font-semibold after:text-white after:pointer-events-none after:opacity-0 after:transition-opacity "
  + "group-hover:after:opacity-100 group-focus-visible:after:opacity-100 [@media(hover:none)]:after:opacity-100";
/** Category chips: one scrolling line on a phone, wrapping on a wide screen. */
const CHIP_ROW = 'flex gap-1.5 mb-3 overflow-x-auto sm:flex-wrap sm:overflow-visible [scrollbar-width:none]';
function PreviewFrame({ children }: { children: ReactNode }) {
  return <div className="w-full shrink-0 overflow-hidden rounded-md bg-white" style={{ aspectRatio: CARD_PREVIEW_RATIO }}>{children}</div>;
}

/** Real preview of a preset in the store's theme. */
function PresetPreview({ preset, frame = true }: { preset: (typeof SECTION_PRESETS)[number]; frame?: boolean }) {
  const sections = useMemo(() => {
    const built = preset.build();
    return [{ type: preset.type, settings: { ...SECTION_META_BY_TYPE[preset.type].defaultSettings, ...built.settings }, blocks: blocksOrSample(preset.type, built.blocks) }];
  }, [preset]);
  const card = <SectionPreviewCard sections={sections} fallback={<LoadingNote />} />;
  return frame ? <PreviewFrame>{card}</PreviewFrame> : card;
}

export function AddSectionModal({
  onPick, onClose, supportedTypes, layoutThemeId, layoutScope, library, onPickSaved, storeSections, builderPath, onRefreshMine, returnTo, previewTheme,
}: {
  /** The store's theme (draft): when given, every card draws the real section in it instead of a wireframe. */
  previewTheme?: StoreThemeData | null;
  /** Sections the seller designed in the Section builder; offered as their own tab. `builderPath` links to where they are made. */
  storeSections?: StoreSectionDef[] | null;
  builderPath?: string;
  /** Re-reads the store's own sections. Called when the picker opens and when this tab is shown again (the Section builder is opened in a new tab). */
  onRefreshMine?: () => void;
  /** Where the Section builder's "Back to editor" button returns to (this editor's own path). */
  returnTo?: string;
  /** The store's saved (global) sections: offered as their own tab; picking one places a reference to it. */
  library?: SavedSectionLibrary;
  onPickSaved?: (entry: SavedSectionEntry) => void;
  /** Active theme id and template scope: theme-specific whole-page layouts are offered only to their own theme/template. */
  layoutThemeId?: string;
  layoutScope?: string;
  /** One section, or several in order (a whole-page layout). */
  onPick: (sections: PickedSection[]) => void;
  onClose: () => void;
  /** The active store's real theme only — when passed, the picker is filtered to the section types that theme's
   *  renderer actually has registered (a type the theme can't draw would otherwise render as nothing). */
  supportedTypes?: SectionType[];
}) {
  const [tab, setTab] = useState<'designs' | 'layouts' | 'all' | 'saved' | 'mine'>('designs');
  const [category, setCategory] = useState<PresetCategory | 'all'>('all');
  const [allGroup, setAllGroup] = useState<CatalogueGroup | 'all' | 'theme'>('all');
  // previews show made-up products and collections for as long as this picker is open
  useEffect(() => { setPreviewSample(true); return () => setPreviewSample(false); }, []);
  const [recent] = useState<Recent[]>(readRecent);
  const workspace = useStoreWorkspaceOptional();
  const suggested = suggestedTypesFor((workspace?.store as { productTypes?: string[] } | undefined)?.productTypes);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const layouts = PAGE_LAYOUTS.filter(l => (!l.themeId || l.themeId === layoutThemeId) && (l.scope === 'product' ? layoutScope === 'product' : layoutScope !== 'product'));
  const typeOk = (type: SectionType) => !supportedTypes || supportedTypes.includes(type);
  const productOnly = (id: string) => id.startsWith('related-');
  const presets = SECTION_PRESETS.filter(p => typeOk(p.type) && (layoutScope === 'product' || !productOnly(p.id)) && (category === 'all' || p.category === category)
    && (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
  const groupOf = (type: SectionType): CatalogueGroup => SECTION_CATALOGUE[type]?.group ?? 'advanced';
  const pickable = SECTION_META.filter(meta => !meta.hidden && typeOk(meta.type) && (layoutScope === 'product' || meta.type !== 'related_products')
    && (allGroup === 'all' || (allGroup !== 'theme' && groupOf(meta.type) === allGroup))
    && (!q || meta.label.toLowerCase().includes(q) || meta.description.toLowerCase().includes(q) || meta.type.replace(/_/g, ' ').includes(q)
      || (SECTION_CATALOGUE[meta.type] && `${SECTION_CATALOGUE[meta.type]!.name} ${SECTION_CATALOGUE[meta.type]!.when} ${SECTION_CATALOGUE[meta.type]!.words ?? ''}`.toLowerCase().includes(q))))
    .sort((a, b) => CATALOGUE_GROUPS.findIndex(g => g.id === groupOf(a.type)) - CATALOGUE_GROUPS.findIndex(g => g.id === groupOf(b.type)));

  const customDefs = customSectionsOf(layoutThemeId, DEFAULT_THEME_ID).filter(d => typeOk('theme_section')
    && (!q || d.label.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)));

  const buildPreset = (id: string): PickedSection | null => {
    const preset = SECTION_PRESETS.find(p => p.id === id);
    if (!preset || !typeOk(preset.type)) return null;
    const built = preset.build();
    return { type: preset.type, settings: { ...SECTION_META_BY_TYPE[preset.type].defaultSettings, ...built.settings }, blocks: blocksOrSample(preset.type, built.blocks) };
  };
  const pickPreset = (id: string) => {
    const built = buildPreset(id);
    if (built) { onPick([built]); const p = SECTION_PRESETS.find(x => x.id === id); if (p) writeRecent({ kind: 'preset', id, label: p.name }); }
    onClose();
  };
  const pickType = (type: SectionType) => {
    // A new section starts with a few example items (like Shopify's sample rows) so it is never an invisible empty section.
    const meta = SECTION_META_BY_TYPE[type];
    onPick([{ type, settings: { ...meta.defaultSettings, ...typeStart(type) }, blocks: sampleBlocks(type) } as never]);
    writeRecent({ kind: 'type', id: type, label: SECTION_CATALOGUE[type]?.name ?? meta.label });
    onClose();
  };
  const quickRow = (title: string, items: { key: string; label: string; run: () => void }[]) => items.length === 0 || q ? null : (
    <div className="flex flex-wrap items-center gap-1.5 mb-3">
      <span className="text-[11.5px] font-semibold text-slate mr-1">{title}</span>
      {items.map(i => <button key={i.key} type="button" onClick={i.run} className="px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer border border-bone bg-white text-charcoal hover:border-brand-orange/50">{i.label}</button>)}
    </div>
  );
  const recentRow = quickRow('Recently used', recent.filter(r => r.kind === 'preset' ? SECTION_PRESETS.some(p => p.id === r.id && typeOk(p.type)) : !!SECTION_META_BY_TYPE[r.id as SectionType] && typeOk(r.id as SectionType))
    .map(r => ({ key: `${r.kind}:${r.id}`, label: r.label, run: () => (r.kind === 'preset' ? pickPreset(r.id) : pickType(r.id as SectionType)) })));
  const suggestedRow = quickRow('For your store', suggested.filter(t => typeOk(t) && !SECTION_META_BY_TYPE[t]?.hidden).map(t => ({ key: t, label: SECTION_CATALOGUE[t]?.name ?? SECTION_META_BY_TYPE[t].label, run: () => pickType(t) })));
  const pickLayout = (ids: string[]) => {
    onPick(ids.map(buildPreset).filter((s): s is PickedSection => !!s));
    onClose();
  };
  const tabBtn = (id: 'designs' | 'layouts' | 'all' | 'saved' | 'mine', label: string) => (
    <button type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
      className="shrink-0 px-3 py-2 text-[13px] font-semibold bg-transparent border-0 border-b-2 cursor-pointer"
      style={{ borderColor: tab === id ? ACCENT : 'transparent', color: tab === id ? '#161412' : '#77736b' }}>{label}</button>
  );

  // The Section builder opens in a NEW tab (nothing typed in this editor is lost); when the seller comes back, the list is read again.
  useEffect(() => {
    if (!onRefreshMine) return undefined;
    onRefreshMine();
    const again = () => { if (document.visibilityState === 'visible') onRefreshMine(); };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => { window.removeEventListener('focus', again); document.removeEventListener('visibilitychange', again); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open
  }, []);
  const builderHref = builderPath ? `${builderPath}?new=1${returnTo ? `&return=${encodeURIComponent(returnTo)}` : ''}` : undefined;
  const builderLink = 'inline-flex items-center gap-1.5 text-brand-orange font-semibold hover:underline';

  return (
    <Modal title="Add a section" width={1200} onClose={onClose}>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2 border-b border-bone -mt-1 mb-3">
      <div role="tablist" className="flex gap-2 max-w-full overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        {tabBtn('designs', 'Ready designs')}
        {tabBtn('layouts', 'Whole page layouts')}
        {tabBtn('all', 'All section types')}
        {storeSections && tabBtn('mine', 'My sections')}
        {library && onPickSaved && tabBtn('saved', 'Saved sections')}
      </div>
      <div className="relative mb-1.5 ml-auto w-full sm:w-[260px]">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" aria-hidden />
        <input
          type="search" value={query} onChange={e => setQuery(e.target.value)}
          aria-label="Search sections" placeholder={tab === 'designs' ? 'Search designs' : tab === 'saved' ? 'Search saved sections' : tab === 'mine' ? 'Search my sections' : 'Search sections'}
          className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-bone text-[13px] bg-white"
        />
      </div>
      </div>

      {tab === 'mine' && storeSections && builderHref && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="m-0 text-[12px] text-slate">Sections you designed yourself, without any code.</p>
          <span className="flex items-center gap-3 text-[12.5px]">
            <a href={builderPath} target="_blank" rel="noopener noreferrer" className="text-slate font-medium hover:underline">Manage my sections</a>
            <a href={builderHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-orange px-3 py-1.5 font-semibold text-white no-underline hover:opacity-90"><Plus size={13} aria-hidden /> New section</a>
          </span>
        </div>
      )}
      {tab === 'mine' && storeSections ? (
        storeSections.length === 0 ? (
          <p role="status" className="text-[13px] text-slate py-8 text-center max-w-[440px] mx-auto leading-relaxed">
            You have not designed any sections yet. {builderPath ? <>Open the <a href={builderHref} target="_blank" rel="noopener noreferrer" className="text-brand-orange font-semibold hover:underline">Section builder</a> to make one without code.</> : 'Use the Section builder to make one without code.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {storeSections.filter(d => !q || d.name.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)).map(def => (
              <button key={def._id} type="button" onClick={() => { onPick([newCustomSection(storeDefToThemeDef(def))]); onClose(); }}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-bone bg-white text-left cursor-pointer transition-colors hover:border-brand-orange/50">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${def.color ?? '#0D9488'}18` }}>
                  <span className="text-[16px]" style={{ color: def.color ?? '#0D9488' }} aria-hidden>▦</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-charcoal truncate">{def.name}</p>
                  <p className="text-[11.5px] text-slate leading-snug mt-[2px]">{def.description || 'Your own section'}</p>
                </div>
              </button>
            ))}
          </div>
        )
      ) : tab === 'saved' && library && onPickSaved ? (
        <SavedSectionsPicker library={library} supportedTypes={supportedTypes} query={query} onPick={entry => { onPickSaved(entry); onClose(); }} />
      ) : tab === 'designs' ? (
        <>
          <div className={CHIP_ROW}>
            {[{ id: 'all' as const, label: 'All' }, ...PRESET_CATEGORIES].map(c => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}
                className="shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer border"
                style={category === c.id ? { background: '#161412', color: '#fff', borderColor: '#161412' } : { background: '#fff', color: '#3b3833', borderColor: '#e9e5dc' }}>
                {c.label}
              </button>
            ))}
          </div>
          {category === 'all' && recentRow}
          {presets.length === 0 && <p role="status" className="text-[13px] text-slate py-6 text-center">No designs match.</p>}
          <PreviewHost theme={previewTheme} themeId={layoutThemeId} height="max(340px, min(760px, calc(100vh - 330px)))">
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
            {presets.map(p => (
              <div key={p.id} className="relative h-full">
              <button type="button" onClick={() => pickPreset(p.id)}
                className={CARD_BTN}>
                <PresetPreview preset={p} />
                <span className="px-0.5">
                  <span className="block text-[13px] font-bold text-charcoal">{p.name}</span>
                  <span className="block text-[11.5px] text-slate leading-snug">{p.description}</span>
                </span>
              </button>
              </div>
            ))}
          </div>
          </PreviewHost>
          <p className="text-[11px] text-slate mt-3">Designs come with sample text — change every word, image and colour after adding.</p>
        </>
      ) : tab === 'layouts' ? (
        <>
          <p className="text-[12px] text-slate mb-3">Adds a full set of sections for your kind of store, in a good order. Your current sections stay — remove or reorder anything afterwards.</p>
          <PreviewHost theme={previewTheme} themeId={layoutThemeId} height="max(340px, min(760px, calc(100vh - 330px)))">
          <div className="flex flex-col gap-3">
            {layouts.map(l => {
              const kinds = l.presets.map(id => SECTION_PRESETS.find(p => p.id === id)).filter(p => p && typeOk(p.type));
              return (
                <div key={l.id} className="relative">
                <button type="button" onClick={() => { if (l.build) { onPick(l.build() as PickedSection[]); onClose(); } else pickLayout(l.presets); }}
                  className="flex w-full flex-col gap-2 p-3 rounded-xl border border-bone bg-[#faf8f4] text-left cursor-pointer transition-colors hover:border-brand-orange/50">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-charcoal">{l.name}</span>
                    <span className="text-[11px] text-slate shrink-0">{l.build ? l.build().length : kinds.length} sections</span>
                  </span>
                  <span className="text-[11.5px] text-slate leading-snug">{l.description}</span>
                  <span className="grid grid-cols-2 gap-2">{kinds.slice(0, 4).map((p, i) => <PresetPreview key={i} preset={p!} frame={false} />)}</span>
                </button>
                </div>
              );
            })}
          </div>
          </PreviewHost>
        </>
      ) : (
        <>
          <div className={CHIP_ROW}>
            {[{ id: 'all' as const, label: 'All' }, ...(customDefs.length ? [{ id: 'theme' as const, label: 'Made for this theme' }] : []), ...CATALOGUE_GROUPS].map(c => (
              <button key={c.id} type="button" aria-pressed={allGroup === c.id} onClick={() => setAllGroup(c.id)}
                className="shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer border"
                style={allGroup === c.id ? { background: '#161412', color: '#fff', borderColor: '#161412' } : { background: '#fff', color: '#3b3833', borderColor: '#e9e5dc' }}>
                {c.label}
              </button>
            ))}
          </div>
          {allGroup === 'all' && <>{recentRow}{suggestedRow}</>}
          {pickable.length === 0 && customDefs.length === 0 && <p role="status" className="text-[13px] text-slate py-6 text-center">No sections match &ldquo;{query}&rdquo;.</p>}
          <PreviewHost theme={previewTheme} themeId={layoutThemeId} height="max(340px, min(760px, calc(100vh - 330px)))">
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
            {(allGroup === 'all' || allGroup === 'theme') && customDefs.flatMap(def => [
              // a section that ships ready-made designs is offered through them: the bare version would start as a blank box
              ...((def.presets?.length ? [] : [{ def, preset: undefined as ThemeCustomSectionPreset | undefined }])),
              ...(def.presets ?? []).map(preset => ({ def, preset })),
            ]).map(({ def, preset }) => {
              const meta = metaForCustomDef(def);
              const title = preset ? `${meta.label} · ${preset.name}` : meta.label;
              const built = newCustomSection(def, preset);
              const input: PreviewSectionInput[] = [{ type: built.type, settings: built.settings, blocks: built.blocks as PreviewSectionInput['blocks'] }];
              const add = () => { onPick([newCustomSection(def, preset)]); onClose(); };
              return (
                <div key={preset ? `${def.key}:${preset.id}` : def.key} className="relative h-full">
                  <button type="button" onClick={add}
                    className={CARD_BTN}>
                    {previewTheme
                      ? <PreviewFrame><SectionPreviewCard sections={input} fallback={<LoadingNote />} /></PreviewFrame>
                      : <span className="flex items-center gap-2 rounded-md border border-bone bg-white px-3" style={{ aspectRatio: CARD_PREVIEW_RATIO }}><meta.Icon size={18} style={{ color: meta.color }} /><span className="text-[11px] text-slate">{title}</span></span>}
                    <span className="px-0.5">
                      <span className="block text-[13px] font-bold text-charcoal">{title}</span>
                      <span className="block text-[11.5px] text-slate leading-snug">{preset ? preset.description : meta.description}</span>
                    </span>
                  </button>
                </div>
              );
            })}
            {pickable.map(meta => {
              const cat = SECTION_CATALOGUE[meta.type];
              const setup = NEEDS_SETUP[meta.type];
              const mini = <LoadingNote />;
              const noLive = NO_LIVE_PREVIEW[meta.type];
              const input: PreviewSectionInput[] = [{ type: meta.type, settings: { ...meta.defaultSettings, ...typeStart(meta.type) }, blocks: sampleBlocks(meta.type) }];
              return (
                <div key={meta.type} className="relative h-full">
                <button
                  type="button"
                  onClick={() => pickType(meta.type)}
                  className={CARD_BTN}
                >
                  {noLive ? <span className="flex items-center gap-2 rounded-md border border-bone bg-white px-3 text-[11.5px] text-slate leading-snug" style={{ aspectRatio: CARD_PREVIEW_RATIO }}><meta.Icon size={18} style={{ color: meta.color }} className="shrink-0" />{noLive}</span>
                    : previewTheme
                    ? <PreviewFrame><SectionPreviewCard sections={input} fallback={mini} /></PreviewFrame>
                    : <span className="flex items-center bg-white rounded-md border border-bone" style={{ aspectRatio: CARD_PREVIEW_RATIO }}>{mini}</span>}
                  <span className="px-0.5">
                    <span className="block text-[13px] font-bold text-charcoal">{cat?.name ?? meta.label}</span>
                    <span className="block text-[11.5px] text-slate leading-snug">{cat?.when ?? meta.description}</span>
                    {setup && <span className="block text-[11px] font-semibold mt-1" style={{ color: '#8a4f38' }}>{setup}</span>}
                  </span>
                </button>
                </div>
              );
            })}
          </div>
          </PreviewHost>
        </>
      )}
      {builderHref && tab !== 'mine' && (
        <p className="m-0 mt-4 border-t border-bone pt-3 text-[12px] text-slate">
          Want something that is not here? <a href={builderHref} target="_blank" rel="noopener noreferrer" className={builderLink}><Plus size={12} aria-hidden /> Design your own section</a> in the Section builder (opens in a new tab).
        </p>
      )}
    </Modal>
  );
}
