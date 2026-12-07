/* eslint-disable react-refresh/only-export-components -- this module registers renderers as a side effect */
import { applyBlockStyle } from '../../blockStyle';
import { useState, type ReactNode } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLoad } from '../../core/pageHooks';
import type { BaseColors } from '../theme.base';
import { svcTheme as t } from '../theme.config';
import { SvcProductCard } from '../components/SvcProductCard';
import { BlockLink, SvcSectionShell, svcCustom } from './svcSections';

const text = (v: unknown) => (typeof v === 'string' ? v : '');


// ── Bento banner grid: tiles of different sizes, each a photo with a title (all typed / uploaded by the seller) ──
const BENTO_SPAN: Record<string, string> = { wide: 'md:col-span-2', tall: 'md:row-span-2', large: 'md:col-span-2 md:row-span-2', normal: '' };
svcCustom.set('svc.bento_grid', (section, blocks, colors) => {
  const tiles = blocks.filter(b => b.type === 'theme_block' && (text(b.settings.title) || text(b.settings.imageUrl)));
  if (tiles.length === 0) return null;
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <div className="grid auto-rows-[minmax(180px,1fr)] grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        {tiles.map((b, i) => applyBlockStyle((
          <BlockLink key={b._id ?? i} block={b} className={`group relative block overflow-hidden no-underline ${BENTO_SPAN[text(b.settings.size)] ?? ''}`} style={{ background: t.colors.dark, color: '#fff', borderRadius: 'var(--sv-r-lg)', minHeight: 200 }}>
            {text(b.settings.imageUrl) && <img src={text(b.settings.imageUrl)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />}
            <span className="absolute inset-x-3 bottom-3 flex flex-col gap-0.5 px-4 py-3" style={{ background: 'color-mix(in srgb, #fff 90%, transparent)', color: t.colors.ink, borderRadius: 'var(--sv-r-md)', backdropFilter: 'blur(8px)' }}>
              <span className="text-base font-bold" style={{ fontFamily: t.fonts.display }}>{text(b.settings.title)}</span>
              {text(b.settings.text) && <span className="text-sm" style={{ color: t.colors.inkMuted }}>{text(b.settings.text)}</span>}
            </span>
          </BlockLink>
        ), b.settings.style))}
      </div>
    </SvcSectionShell>
  );
});

// ── Image grid, Instagram-style: seller-chosen photos with optional captions and links. Never a live feed. ──────
const GRID_COLS: Record<number, string> = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6', 7: 'lg:grid-cols-7', 8: 'lg:grid-cols-8' };
svcCustom.set('svc.image_grid', (section, blocks, colors) => {
  const items = blocks.filter(b => b.type === 'theme_block' && text(b.settings.imageUrl));
  if (items.length === 0) return null;
  const cols = GRID_COLS[Number(section.settings.columns)] ?? GRID_COLS[6];
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <ul className={`m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 ${cols}`}>
        {items.map((b, i) => applyBlockStyle((
          <li key={b._id ?? i}>
            <BlockLink block={b} className="block no-underline" style={{ color: colors.ink }}>
              <img src={text(b.settings.imageUrl)} alt={text(b.settings.caption)} loading="lazy" className="sv-lift-img aspect-square w-full object-cover" style={{ borderRadius: 'var(--sv-r-md)' }} />
              {text(b.settings.caption) && <span className="mt-2 block text-xs leading-snug" style={{ color: colors.inkMuted }}>{text(b.settings.caption)}</span>}
            </BlockLink>
          </li>
        ), b.settings.style))}
      </ul>
    </SvcSectionShell>
  );
});

// ── Showroom / store info card: everything is typed by the seller ──────────────────────────────────────────────
svcCustom.set('svc.showroom', (section, _blocks, colors: BaseColors) => {
  const s = section.settings;
  const address = text(s.address).trim(), hours = text(s.hours).trim(), phone = text(s.phone).trim(), email = text(s.email).trim();
  const map = /^https:\/\//i.test(text(s.mapLink)) ? text(s.mapLink) : '';
  if (!address && !hours && !phone && !email) return null;
  const row = (icon: ReactNode, body: ReactNode) => <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center" style={{ background: t.colors.highlight, color: t.colors.highlightInk, borderRadius: 14 }}>{icon}</span><div className="min-w-0 text-sm leading-relaxed">{body}</div></div>;
  return (
    <SvcSectionShell colors={colors}>
      <div className="grid gap-8 p-7 md:grid-cols-[1fr_2fr] md:p-10" style={{ background: t.colors.dark, color: '#fff', borderRadius: 'var(--sv-r-lg)' }}>
        <div>
          <h2 className="m-0 text-2xl font-extrabold" style={{ fontFamily: t.fonts.display }}>{text(s.heading) || ts('tx.showroom.title', 'Visit our showroom')}</h2>
          {text(s.note) && <p className="m-0 mt-3 text-sm" style={{ opacity: .75 }}>{text(s.note)}</p>}
          {map && <a href={map} target="_blank" rel="noopener noreferrer" className="sv-book mt-5 no-underline">{text(s.directionsLabel) || ts('tx.showroom.directions', 'Get directions')}</a>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {address && row(<MapPin size={18} aria-hidden />, <p className="m-0 whitespace-pre-line">{address}</p>)}
          {hours && row(<Clock size={18} aria-hidden />, <p className="m-0 whitespace-pre-line">{hours}</p>)}
          {phone && row(<Phone size={18} aria-hidden />, <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="no-underline hover:underline" style={{ color: 'inherit' }}><bdi>{phone}</bdi></a>)}
          {email && row(<Mail size={18} aria-hidden />, <a href={`mailto:${email}`} className="no-underline hover:underline" style={{ color: 'inherit' }}><bdi>{email}</bdi></a>)}
        </div>
      </div>
    </SvcSectionShell>
  );
});

// ── Featured products with tabs: one tab per seller-chosen collection ─────────────────────────────────────────
function TabbedProducts({ section, blocks, colors }: { section: Section; blocks: Block[]; colors: BaseColors }) {
  const { store } = useStorefront();
  const { currency } = useCurrencyPreference();
  const tabs = blocks.filter(b => b.type === 'theme_block' && text(b.settings.label));
  const [active, setActive] = useState(0);
  const tab = tabs[Math.min(active, Math.max(0, tabs.length - 1))];
  const collectionId = tab ? text(tab.settings.collectionId) || undefined : undefined;
  const limit = Math.min(10, Math.max(2, Number(section.settings.limit) || 5));
  const { data, error, retry } = useLoad(
    () => (tab ? apiGetPublicStoreProducts(store.storeId, { limit, collectionId, sort: 'newest' }).then(r => r.data?.products ?? []) : Promise.resolve([])),
    [store.storeId, collectionId, limit, tab?._id],
  );
  if (tabs.length === 0) return null;
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <div role="tablist" aria-label={text(section.settings.heading) || ts('pg.products', 'Products')} className="sv-hide-scroll mb-6 flex gap-2 overflow-x-auto">
        {tabs.map((b, i) => applyBlockStyle((
          <button key={b._id ?? i} type="button" role="tab" aria-selected={i === active} onClick={() => setActive(i)} className="cursor-pointer whitespace-nowrap border-0 px-5 py-2.5 text-sm font-bold"
            style={{ background: i === active ? t.colors.highlight : t.colors.bgAlt, color: i === active ? t.colors.highlightInk : t.colors.ink, borderRadius: 9999 }}>{text(b.settings.label)}</button>
        ), b.settings.style))}
      </div>
      {error ? <p role="alert" className="m-0 text-sm" style={{ color: colors.inkMuted }}>{ts('pg.we_couldn_t_load_these_products', "We couldn't load these products.")} <button type="button" onClick={retry} className="cursor-pointer border-0 bg-transparent p-0 underline" style={{ color: colors.ink }}>{ts('checkout.tryAgain', 'Try again')}</button></p>
        : (
          <div role="tabpanel" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5" aria-busy={data === null}>
            {data === null ? Array.from({ length: limit }).map((_, i) => <div key={i} className="h-[320px] animate-pulse" style={{ background: colors.bgAlt, borderRadius: 'var(--sv-r-lg)' }} />) : data.map(p => <SvcProductCard key={p._id} product={p} currency={currency} />)}
          </div>
        )}
    </SvcSectionShell>
  );
}
svcCustom.set('svc.featured_tabs', (section, blocks, colors) => <TabbedProducts section={section} blocks={blocks} colors={colors} />);
