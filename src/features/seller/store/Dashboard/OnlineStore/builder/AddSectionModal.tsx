import '@/features/storefront-themes/editorThemes';
import { useEffect, useState, type ReactNode } from 'react';
import { Plus, Search } from 'lucide-react';
import { Modal } from '@/components/comman/ui';
import { SECTION_META, SECTION_META_BY_TYPE } from './sectionRegistry';
import { customSectionsOf } from '@/features/storefront-themes/themeManifest';
import { DEFAULT_THEME_ID } from '@/features/storefront-themes/registry';
import type { ThemeCustomSectionPreset } from '@/features/storefront-themes/themeManifest';
import { metaForCustomDef, newCustomSection } from './themeSectionMeta';
import { SECTION_PRESETS, PRESET_CATEGORIES, PAGE_LAYOUTS, type PresetCategory, type PresetMock } from './sectionPresets';
import type { SectionType } from '@/api/services/storefrontTypes';
import type { SavedSectionEntry } from '@/api/services/savedSections';
import type { StoreSectionDef } from '@/api/services/storeSectionDefs';
import { storeDefToThemeDef } from '@/features/storefront-themes/storeSections/storeDefToThemeDef';
import { SavedSectionsPicker } from './SavedSectionParts';
import type { SavedSectionLibrary } from './useSavedSectionLibrary';

export interface PickedSection { type: SectionType; settings: Record<string, unknown>; blocks: { type: string; settings: Record<string, unknown> }[] }

const ACCENT = '#D97757';
const INK = '#3b3833';
const SOFT = '#e7e2d8';

const bar = (w: number | string, h = 4, color = INK, o = 1) => <span className="block rounded-full" style={{ width: w, height: h, background: color, opacity: o }} />;
const box = (h: number, children?: ReactNode, bg = SOFT) => <span className="flex items-center justify-center rounded-sm w-full" style={{ height: h, background: bg }}>{children}</span>;

/** Small drawing of what the section will look like. */
function Mock({ kind }: { kind: PresetMock }) {
  const content = (() => {
    switch (kind) {
      case 'banner': return box(62, <span className="flex flex-col items-center gap-1.5">{bar(54, 5, '#fff')}{bar(34, 3, '#fff', 0.8)}<span className="block rounded-full mt-0.5" style={{ width: 22, height: 7, background: '#fff' }} /></span>, '#8d7b66');
      case 'banner-left': return box(62, <span className="flex flex-col gap-1.5 w-full pl-3">{bar(46, 5, '#fff')}{bar(30, 3, '#fff', 0.8)}<span className="block rounded-full" style={{ width: 20, height: 7, background: '#fff' }} /></span>, '#7a8a8f');
      case 'strip': return box(26, <span className="flex items-center gap-2">{bar(60, 4, '#fff')}<span className="block rounded-full" style={{ width: 18, height: 7, background: '#fff' }} /></span>, '#a07c62');
      case 'slides': return box(62, <span className="flex flex-col items-center gap-1.5">{bar(46, 5, '#fff')}<span className="flex gap-1 mt-1">{[1, 0.5, 0.5].map((o, i) => <span key={i} className="block rounded-full" style={{ width: 5, height: 5, background: '#fff', opacity: o }} />)}</span></span>, '#6f7d68');
      case 'countdown': return box(62, <span className="flex flex-col items-center gap-1.5">{bar(48, 4, '#fff')}<span className="flex gap-1">{[0, 1, 2, 3].map(i => <span key={i} className="block rounded-sm" style={{ width: 12, height: 12, background: '#ffffff33', border: '1px solid #ffffff88' }} />)}</span></span>, '#b0413e');
      case 'products': case 'products-3': {
        const n = kind === 'products' ? 4 : 3;
        return <span className="flex flex-col gap-1.5 w-full">{bar(40)}<span className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>{Array.from({ length: n }, (_, i) => <span key={i} className="flex flex-col gap-1">{box(kind === 'products' ? 30 : 38)}{bar('70%', 3, INK, 0.6)}{bar('40%', 3, INK, 0.35)}</span>)}</span></span>;
      }
      case 'products-banner': case 'products-banner-right': {
        const side = box(70, <span className="flex flex-col gap-1.5 w-full pl-2">{bar(34, 4, '#fff')}<span className="block rounded-full" style={{ width: 20, height: 6, background: '#fff' }} /></span>, '#5f7584');
        const grid = <span className="grid grid-cols-3 gap-1.5 w-full">{Array.from({ length: 6 }, (_, i) => <span key={i} className="flex flex-col gap-1">{box(26)}{bar('70%', 3, INK, 0.6)}</span>)}</span>;
        return <span className="flex gap-1.5 w-full items-start">{kind === 'products-banner' ? <><span className="w-[28%]">{side}</span>{grid}</> : <>{grid}<span className="w-[28%]">{side}</span></>}</span>;
      }
      case 'products-banner-top': return <span className="flex flex-col gap-1.5 w-full">{box(26, <span className="flex items-center gap-2">{bar(50, 4, '#fff')}<span className="block rounded-full" style={{ width: 18, height: 6, background: '#fff' }} /></span>, '#5f7584')}<span className="grid grid-cols-4 gap-1.5">{[0, 1, 2, 3].map(i => <span key={i} className="flex flex-col gap-1">{box(28)}{bar('70%', 3, INK, 0.6)}</span>)}</span></span>;
      case 'spotlight': return <span className="grid grid-cols-2 gap-2 w-full items-center">{box(56)}<span className="flex flex-col gap-1.5">{bar('80%', 5)}{bar('40%', 4, INK, 0.6)}<span className="block rounded-full" style={{ width: 34, height: 9, background: INK }} /></span></span>;
      case 'tiles': return <span className="flex flex-col gap-1.5 w-full">{bar(44)}<span className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map(i => <span key={i} className="relative">{box(40)}<span className="absolute left-1 bottom-1">{bar(18, 3, '#fff')}</span></span>)}</span></span>;
      case 'badges': return <span className="grid grid-cols-4 gap-1.5 w-full">{[0, 1, 2, 3].map(i => <span key={i} className="flex flex-col items-center gap-1"><span className="block rounded-full" style={{ width: 13, height: 13, border: `1.5px solid ${INK}` }} />{bar('80%', 3, INK, 0.55)}</span>)}</span>;
      case 'columns': case 'steps': return <span className="flex flex-col items-center gap-2 w-full">{bar(46)}<span className="grid grid-cols-3 gap-2 w-full">{[1, 2, 3].map(i => <span key={i} className="flex flex-col items-center gap-1">{kind === 'steps' ? <span className="flex items-center justify-center rounded-full text-[7px] font-bold" style={{ width: 13, height: 13, background: INK, color: '#fff' }}>{i}</span> : <span className="block rounded-sm" style={{ width: 13, height: 13, background: SOFT }} />}{bar('70%', 3, INK, 0.7)}{bar('90%', 2, INK, 0.35)}</span>)}</span></span>;
      case 'rows': return <span className="flex flex-col gap-1.5 w-full">{[0, 1].map(i => <span key={i} className={`flex gap-2 items-center ${i ? 'flex-row-reverse' : ''}`}><span className="w-1/2">{box(24)}</span><span className="flex flex-col gap-1 w-1/2">{bar('80%', 3)}{bar('60%', 2, INK, 0.4)}</span></span>)}</span>;
      case 'text': return <span className="flex flex-col items-center gap-1.5 w-full py-1">{bar(50, 5)}{bar('85%', 3, INK, 0.4)}{bar('75%', 3, INK, 0.4)}{bar('55%', 3, INK, 0.4)}</span>;
      case 'quotes': return <span className="flex flex-col gap-1.5 w-full">{bar(44)}<span className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map(i => <span key={i} className="flex flex-col gap-1 rounded-sm p-1" style={{ border: `1px solid ${SOFT}` }}><span className="text-[7px] leading-none" style={{ color: '#d4a017' }}>★★★★★</span>{bar('90%', 2, INK, 0.45)}{bar('50%', 2, INK, 0.7)}</span>)}</span></span>;
      case 'gallery': return <span className="grid grid-cols-4 gap-1 w-full">{Array.from({ length: 8 }, (_, i) => <span key={i}>{box(18)}</span>)}</span>;
      case 'newsletter': return box(56, <span className="flex flex-col items-center gap-1.5">{bar(50, 4)}<span className="flex gap-1"><span className="block rounded-sm bg-white" style={{ width: 46, height: 10, border: `1px solid ${INK}44` }} /><span className="block rounded-sm" style={{ width: 20, height: 10, background: INK }} /></span></span>, '#efe9df');
      case 'marquee': return box(22, <span className="flex gap-3">{[0, 1, 2].map(i => <span key={i}>{bar(28, 3, '#fff')}</span>)}</span>, INK);
      case 'faq': return <span className="flex flex-col gap-1.5 w-full">{bar(44)}{[0, 1, 2].map(i => <span key={i} className="flex items-center justify-between pb-1" style={{ borderBottom: `1px solid ${SOFT}` }}>{bar('60%', 3, INK, 0.65)}<span className="text-[8px]" style={{ color: INK }}>+</span></span>)}</span>;
      case 'blog': return <span className="grid grid-cols-3 gap-1.5 w-full">{[0, 1, 2].map(i => <span key={i} className="flex flex-col gap-1">{box(26)}{bar('85%', 3)}{bar('50%', 2, INK, 0.4)}</span>)}</span>;
      case 'form': return <span className="flex flex-col gap-1.5 w-full">{bar(40, 5)}<span className="grid grid-cols-2 gap-1.5">{[0, 1].map(i => <span key={i} className="block rounded-sm bg-white" style={{ height: 11, border: `1px solid ${SOFT}` }} />)}</span><span className="block rounded-sm bg-white" style={{ height: 22, border: `1px solid ${SOFT}` }} /><span className="block rounded-full" style={{ width: 34, height: 8, background: INK }} /></span>;
      case 'video': return box(56, <span className="flex items-center justify-center rounded-full" style={{ width: 18, height: 18, background: '#fff' }}><span style={{ width: 0, height: 0, borderLeft: `6px solid ${INK}`, borderTop: '4px solid transparent', borderBottom: '4px solid transparent', marginLeft: 2 }} /></span>, '#4a4743');
    }
  })();
  return <span className="flex items-center bg-white rounded-md border border-bone p-2" style={{ minHeight: 78 }}>{content}</span>;
}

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
const sampleBlocks = (type: string) => (SAMPLE_BLOCKS[type] ?? []).map(b => ({ ...b, settings: { ...b.settings } }));

export function AddSectionModal({
  onPick, onClose, supportedTypes, layoutThemeId, layoutScope, library, onPickSaved, storeSections, builderPath, onRefreshMine, returnTo,
}: {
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
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const layouts = PAGE_LAYOUTS.filter(l => (!l.themeId || l.themeId === layoutThemeId) && (l.scope === 'product' ? layoutScope === 'product' : layoutScope !== 'product'));
  const typeOk = (type: SectionType) => !supportedTypes || supportedTypes.includes(type);
  const presets = SECTION_PRESETS.filter(p => typeOk(p.type) && (category === 'all' || p.category === category)
    && (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
  const pickable = SECTION_META.filter(meta => !meta.hidden && typeOk(meta.type)
    && (!q || meta.label.toLowerCase().includes(q) || meta.description.toLowerCase().includes(q) || meta.type.replace(/_/g, ' ').includes(q)));

  const customDefs = customSectionsOf(layoutThemeId, DEFAULT_THEME_ID).filter(d => typeOk('theme_section')
    && (!q || d.label.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)));

  const buildPreset = (id: string): PickedSection | null => {
    const preset = SECTION_PRESETS.find(p => p.id === id);
    if (!preset || !typeOk(preset.type)) return null;
    const built = preset.build();
    return { type: preset.type, settings: { ...SECTION_META_BY_TYPE[preset.type].defaultSettings, ...built.settings }, blocks: built.blocks };
  };
  const pickPreset = (id: string) => {
    const built = buildPreset(id);
    if (built) onPick([built]);
    onClose();
  };
  const pickLayout = (ids: string[]) => {
    onPick(ids.map(buildPreset).filter((s): s is PickedSection => !!s));
    onClose();
  };
  const tabBtn = (id: 'designs' | 'layouts' | 'all' | 'saved' | 'mine', label: string) => (
    <button type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
      className="px-3 py-2 text-[13px] font-semibold bg-transparent border-0 border-b-2 cursor-pointer"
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
    <Modal title="Add a section" width={1040} onClose={onClose}>
      <div role="tablist" className="flex gap-2 border-b border-bone -mt-1 mb-3">
        {tabBtn('designs', 'Ready designs')}
        {tabBtn('layouts', 'Whole page layouts')}
        {tabBtn('all', 'All section types')}
        {storeSections && tabBtn('mine', 'My sections')}
        {library && onPickSaved && tabBtn('saved', 'Saved sections')}
      </div>
      <div className="relative mb-3">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" aria-hidden />
        <input
          type="search" value={query} onChange={e => setQuery(e.target.value)}
          aria-label="Search sections" placeholder={tab === 'designs' ? 'Search designs' : tab === 'saved' ? 'Search saved sections' : tab === 'mine' ? 'Search my sections' : 'Search sections'}
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-bone text-[13px] bg-white"
        />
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
          <div className="flex gap-1.5 flex-wrap mb-3">
            {[{ id: 'all' as const, label: 'All' }, ...PRESET_CATEGORIES].map(c => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}
                className="px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer border"
                style={category === c.id ? { background: '#161412', color: '#fff', borderColor: '#161412' } : { background: '#fff', color: '#3b3833', borderColor: '#e9e5dc' }}>
                {c.label}
              </button>
            ))}
          </div>
          {presets.length === 0 && <p role="status" className="text-[13px] text-slate py-6 text-center">No designs match.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {presets.map(p => (
              <button key={p.id} type="button" onClick={() => pickPreset(p.id)}
                className="flex flex-col gap-2 p-2 rounded-xl border border-bone bg-[#faf8f4] text-left cursor-pointer transition-colors hover:border-brand-orange/50">
                <Mock kind={p.mock} />
                <span className="px-0.5">
                  <span className="block text-[13px] font-bold text-charcoal">{p.name}</span>
                  <span className="block text-[11.5px] text-slate leading-snug">{p.description}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate mt-3">Designs come with sample text — change every word, image and colour after adding.</p>
        </>
      ) : tab === 'layouts' ? (
        <>
          <p className="text-[12px] text-slate mb-3">Adds a full set of sections for your kind of store, in a good order. Your current sections stay — remove or reorder anything afterwards.</p>
          <div className="flex flex-col gap-3">
            {layouts.map(l => {
              const kinds = l.presets.map(id => SECTION_PRESETS.find(p => p.id === id)).filter(p => p && typeOk(p.type));
              return (
                <button key={l.id} type="button" onClick={() => pickLayout(l.presets)}
                  className="flex flex-col gap-2 p-3 rounded-xl border border-bone bg-[#faf8f4] text-left cursor-pointer transition-colors hover:border-brand-orange/50">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-charcoal">{l.name}</span>
                    <span className="text-[11px] text-slate shrink-0">{kinds.length} sections</span>
                  </span>
                  <span className="text-[11.5px] text-slate leading-snug">{l.description}</span>
                  <span className="grid grid-cols-4 gap-1.5">{kinds.slice(0, 4).map((p, i) => <Mock key={i} kind={p!.mock} />)}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {pickable.length === 0 && customDefs.length === 0 && <p role="status" className="text-[13px] text-slate py-6 text-center">No sections match &ldquo;{query}&rdquo;.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customDefs.flatMap(def => [
              { def, preset: undefined as ThemeCustomSectionPreset | undefined },
              ...(def.presets ?? []).map(preset => ({ def, preset })),
            ]).map(({ def, preset }) => {
              const meta = metaForCustomDef(def);
              return (
                <button
                  key={preset ? `${def.key}:${preset.id}` : def.key}
                  onClick={() => { onPick([newCustomSection(def, preset)]); onClose(); }}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-bone bg-white text-left cursor-pointer transition-colors hover:border-brand-orange/50"
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${meta.color}18` }}>
                    <meta.Icon size={18} style={{ color: meta.color }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-charcoal">{preset ? `${meta.label} · ${preset.name}` : meta.label}</p>
                    <p className="text-[11.5px] text-slate leading-snug mt-[2px]">{preset ? preset.description : meta.description}</p>
                  </div>
                </button>
              );
            })}
            {pickable.map(meta => (
              <button
                key={meta.type}
                onClick={() => {
                  // A new FAQ starts with sample questions (like Shopify's sample rows) so it is never an invisible empty section.
                  const sample = sampleBlocks(meta.type);
                  onPick([{ type: meta.type, settings: { ...meta.defaultSettings }, blocks: sample } as never]); onClose();
                }}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-bone bg-white text-left cursor-pointer transition-colors hover:border-brand-orange/50"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${meta.color}18` }}>
                  <meta.Icon size={18} style={{ color: meta.color }} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-charcoal">{meta.label}</p>
                  <p className="text-[11.5px] text-slate leading-snug mt-[2px]">{meta.description}</p>
                </div>
              </button>
            ))}
          </div>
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
