/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { WithSideBanner } from '../../WithSideBanner';
import { sideBannerLookFor } from '../../sideBannerLooks';
import { applyBlockStyle } from '../../blockStyle';
import { useRef, useState, type ReactNode } from 'react';
import { CardOverridesProvider } from '../../core/product/cardOverrides';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { featureIcon } from '../../featureIcons';
import { ts } from '@/utils/tStatic';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProductsParams } from '@/api/services/store';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLoad } from '../../core/pageHooks';
import { featuredProductsQuery, featuredViewAllPath } from '../../core/sectionProductQuery';
import { useViewAll } from '../../core/useViewAll';
import { copyText } from '../../sectionCopy';
import { EditableText } from '../../inlineEdit';
import type { BaseColors } from '../theme.base';
import { svcTheme as t } from '../theme.config';
import { SvcProductCard } from '../components/SvcProductCard';
import { registerSvcSection, resolveSvcSection } from './svcSectionRegistry';
import { convertForeignSection, isForeignThemeKey } from '../../storeSections/foreignSection';
import { renderStoreSection } from '../../storeSections/renderStoreSection';

const text = (v: unknown) => (typeof v === 'string' ? v : '');

/** Standard Svc section frame: centred box, heading on the left, an optional "See all" link on the right. */
export function SvcSectionShell({ colors, heading, link, children, padY = true }: { colors: BaseColors; heading?: string; link?: { to?: string; href?: string; newTab?: boolean; label: string }; children: ReactNode; padY?: boolean }) {
  return (
    <section style={{ padding: padY ? `clamp(40px, 6vw, 88px) ${t.layout.containerPadX}` : `0 ${t.layout.containerPadX}`, color: colors.ink, fontFamily: t.fonts.body }}>
      <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth }}>
        {(heading || link) && (
          <header className="sv-sec-head">
            {heading ? <h2 className="sv-sec-title" style={{ fontFamily: t.fonts.display }}><EditableText value={heading} settingKey="heading" /></h2> : <span />}
            {link && (link.href && !link.to
              ? <a href={link.href} {...newTabProps(link)} className="text-xs font-medium no-underline hover:underline" style={{ color: colors.accent }}>{link.label}</a>
              : <Link to={link.to ?? '/'} {...newTabProps(link)} className="text-xs font-medium no-underline hover:underline" style={{ color: colors.accent }}>{link.label}</Link>)}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}

// ── Product row (replaces the shared featured_products renderer) ────────────────────────────────────────
/** The products query of a Featured products section: one shared implementation (sources + rules), see core/sectionProductQuery.ts. */
const queryFor = (s: Record<string, unknown>): PublicStoreProductsParams => featuredProductsQuery(s, 10);

function ProductRow({ settings: s, colors }: { settings: Record<string, any>; colors: BaseColors }) {
  const { store } = useStorefront();
  const { currency } = useCurrencyPreference();
  const scroller = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(queryFor(s));
  const { data: items, error, retry } = useLoad(() => apiGetPublicStoreProducts(store.storeId, JSON.parse(key) as PublicStoreProductsParams).then(r => r.data?.products ?? []), [store.storeId, key], `products:${store.storeId}:${key}`);
  const viewAll = useViewAll(s, ts('pg.see_all', 'See all'), featuredViewAllPath(s));
  if (items && items.length === 0) return null;
  const nudge = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * (scroller.current.clientWidth * 0.8) * (document.dir === 'rtl' ? -1 : 1), behavior: 'smooth' });
  const arrow = 'absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 md:grid';
  return (
    <SvcSectionShell colors={colors} heading={s.heading} link={viewAll ?? undefined}>
      {error ? (
        <p role="alert" className="m-0 text-sm" style={{ color: colors.inkMuted }}>{ts('pg.we_couldn_t_load_these_products', "We couldn't load these products.")} <button type="button" onClick={retry} className="cursor-pointer border-0 bg-transparent p-0 underline" style={{ color: colors.ink }}>{ts('checkout.tryAgain', 'Try again')}</button></p>
      ) : (
        <div className="relative">
          <button type="button" aria-label={ts('pg.previous', 'Previous')} onClick={() => nudge(-1)} className={`${arrow} start-0 -translate-x-1/2`} style={{ background: colors.bgAlt, color: colors.ink }}><ChevronLeft size={18} className="sv-flip-rtl" /></button>
          <div ref={scroller} className="sv-hide-scroll flex snap-x gap-3 overflow-x-auto" aria-busy={items === null}>
            {items === null
              ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[340px] w-[200px] shrink-0 animate-pulse" style={{ background: colors.bgAlt, borderRadius: 'var(--sv-r-lg)' }} />)
              : items.map(p => <div key={p._id} className="w-[200px] shrink-0 snap-start sm:w-[220px]"><SvcProductCard product={p} currency={currency} /></div>)}
          </div>
          <button type="button" aria-label={ts('pg.next', 'Next')} onClick={() => nudge(1)} className={`${arrow} end-0 translate-x-1/2`} style={{ background: colors.bgAlt, color: colors.ink }}><ChevronRight size={18} className="sv-flip-rtl" /></button>
        </div>
      )}
    </SvcSectionShell>
  );
}
registerSvcSection('featured_products', (section, _b, colors) => <WithSideBanner settings={section.settings} colors={colors} look={sideBannerLookFor('service', t)} render={st => <CardOverridesProvider settings={st}><ProductRow settings={st} colors={colors} /></CardOverridesProvider>} />);

// ── Theme-defined sections (`theme_section` + `settings.sectionKey`) ────────────────────────────────────
type Custom = (section: Section, blocks: Block[], colors: BaseColors) => ReactNode;
const custom = new Map<string, Custom>();
/** The registry of theme-declared sections (also filled by svcMoreSections.tsx). */
export const svcCustom = custom;
// a key without code here is a section the seller built in the Section builder (`my.*`): drawn from its layout
registerSvcSection('theme_section', (section, blocks, colors, dynamic) => {
  const key = String(section.settings.sectionKey);
  const own = custom.get(key)?.(section, blocks, colors);
  if (own !== undefined) return own;
  // another theme's section: shown through this theme's own matching section instead of being dropped
  if (isForeignThemeKey(key, 'svc.')) {
    const c = convertForeignSection(section, blocks);
    return c ? resolveSvcSection(c.section.type)?.(c.section, c.blocks, colors, dynamic) ?? null : null;
  }
  return renderStoreSection(section, blocks, colors, SvcSectionShell);
});

export function BlockLink({ block, children, className, style }: { block: Block; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  const { resolveLink } = useStorefront();
  const link = block.settings.link ? resolveLink(block.settings.link) : null;
  if (link?.to) return <Link to={link.to} {...newTabProps(link)} className={className} style={style}>{children}</Link>;
  if (link?.href) return <a href={link.href} className={className} style={style} {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
  return <div className={className} style={style}>{children}</div>;
}

/** Category tiles: photo + name, each linking where the seller chose. */
custom.set('svc.category_tiles', (section, blocks, colors) => {
  const tiles = blocks.filter(b => b.type === 'theme_block' && text(b.settings.title));
  if (tiles.length === 0) return null;
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map((b, i) => applyBlockStyle((
          <BlockLink key={b._id ?? i} block={b} className="sv-lift group flex flex-col items-center gap-3 p-4 text-center no-underline" style={{ background: colors.bgAlt, color: colors.ink, borderRadius: 'var(--sv-r-lg)' }}>
            {text(b.settings.imageUrl) ? <img src={text(b.settings.imageUrl)} alt="" loading="lazy" className="h-24 w-full object-contain transition-transform group-hover:scale-105" /> : <span className="block h-24" />}
            <span className="text-sm font-bold" style={{ fontFamily: t.fonts.display }}>{text(b.settings.title)}</span>
          </BlockLink>
        ), b.settings.style))}
      </div>
    </SvcSectionShell>
  );
});

/** Deal banner: a dark promo band with headline, text, button and an optional countdown date typed by the seller. */
function Countdown({ endsAt, labels }: { endsAt: string; colors?: BaseColors; labels?: { days?: string; hours?: string } }) {
  const end = new Date(endsAt).getTime();
  const [now] = useState(() => Date.now());
  const left = end - now;
  if (!Number.isFinite(end) || left <= 0) return null;
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const part = (n: number, label: string) => <span className="grid min-w-[64px] place-items-center px-3 py-2" style={{ background: t.colors.highlight, color: t.colors.highlightInk, borderRadius: 'var(--sv-r-md)' }}><b className="text-xl leading-none">{n}</b><span className="text-[11px]">{label}</span></span>;
  return <div className="mt-4 flex gap-2">{part(days, labels?.days || ts('pg.days', 'days'))}{part(hours, labels?.hours || ts('pg.hours', 'hours'))}</div>;
}
/** The deal banner's button: resolves the seller's own link setting (page, collection, product or external). */
export function DealButton({ label, link }: { label: string; link: any }) {
  const { resolveLink } = useStorefront();
  const target = resolveLink(link);
  if (target.to) return <Link to={target.to} className="sv-book no-underline" {...newTabProps(target)}>{label}</Link>;
  if (!target.href) return null;
  return <a href={target.href} className="sv-book no-underline" {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a>;
}
custom.set('svc.deal_banner', (section, _blocks, colors) => {
  const s = section.settings;
  if (!text(s.heading) && !text(s.imageUrl)) return null;
  return (
    <section style={{ fontFamily: t.fonts.body, padding: `clamp(24px,4vw,56px) ${t.layout.containerPadX}` }}>
      <div className="mx-auto grid items-center gap-8 md:grid-cols-2" style={{ maxWidth: t.layout.maxWidth, padding: 'clamp(28px,5vw,64px)', background: t.colors.dark, color: t.colors.darkInk, borderRadius: 'var(--sv-r-lg)' }}>
        <div>
          <h2 className="m-0 text-[clamp(26px,3.4vw,40px)] font-semibold leading-tight" style={{ fontFamily: t.fonts.display }}><EditableText value={text(s.heading)} settingKey="heading" /></h2>
          {text(s.text) && <p className="m-0 mt-4 text-base leading-relaxed opacity-80">{text(s.text)}</p>}
          {text(s.endsAt) && <Countdown endsAt={text(s.endsAt)} colors={colors} labels={{ days: text(s.daysLabel), hours: text(s.hoursLabel) }} />}
          {text(s.buttonLabel) && s.buttonLink && <div className="mt-6"><DealButton label={text(s.buttonLabel)} link={s.buttonLink} /></div>}
        </div>
        {text(s.imageUrl) && <img src={text(s.imageUrl)} alt="" loading="lazy" className="max-h-[360px] w-full object-cover" style={{ borderRadius: 'var(--sv-r-md)' }} />}
      </div>
    </section>
  );
});

/** Brand strip: seller-uploaded logos in a row (greyscale until hovered). */
custom.set('svc.brand_strip', (section, blocks, colors) => {
  const brands = blocks.filter(b => b.type === 'theme_block' && text(b.settings.imageUrl));
  if (brands.length === 0) return null;
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <ul className="m-0 flex list-none flex-wrap items-center justify-between gap-x-8 gap-y-4 p-0">
        {brands.map((b, i) => applyBlockStyle((
          <li key={b._id ?? i}><BlockLink block={b} className="block no-underline"><img src={text(b.settings.imageUrl)} alt={text(b.settings.title)} loading="lazy" className="h-10 max-w-[140px] object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" /></BlockLink></li>
        ), b.settings.style))}
      </ul>
    </SvcSectionShell>
  );
});

/** Trust / feature strip: three or more icon-less columns with a heading and a line each (support, warranty, savings...). */
custom.set('svc.feature_strip', (_section, blocks) => {
  const items = blocks.filter(b => b.type === 'theme_block' && text(b.settings.title));
  if (items.length === 0) return null;
  return (
    <section style={{ color: t.colors.ink, fontFamily: t.fonts.body, padding: `clamp(24px,4vw,56px) ${t.layout.containerPadX}` }}>
      <div className="mx-auto grid gap-4 text-center sm:grid-cols-3" style={{ maxWidth: t.layout.maxWidth }}>
        {items.map((b, i) => applyBlockStyle((
          <div key={b._id ?? i} className="sv-lift flex flex-col items-center gap-2 p-7" style={{ background: t.colors.bgAlt, borderRadius: 'var(--sv-r-lg)' }}>
            {text(b.settings.imageUrl) ? <img src={text(b.settings.imageUrl)} alt="" loading="lazy" className="size-14 rounded-full object-cover" /> : <span className="grid size-14 place-items-center rounded-full" style={{ background: 'var(--sv-lime, #C6F36B)', color: 'var(--sv-lime-ink, #0B1B3A)' }} aria-hidden>{(() => { const Icon = featureIcon(b.settings.icon); return <Icon size={24} />; })()}</span>}
            <p className="m-0 mt-1 text-base font-bold" style={{ fontFamily: t.fonts.display }}>{text(b.settings.title)}</p>
            {text(b.settings.text) && <p className="m-0 max-w-[260px] text-sm" style={{ color: t.colors.inkMuted }}>{text(b.settings.text)}</p>}
          </div>
        ), b.settings.style))}
      </div>
    </section>
  );
});

/** Spec highlights: big numbers on a dark band (battery hours, storage...). Values are typed by the seller. */
custom.set('svc.spec_highlights', (section, blocks) => {
  const items = blocks.filter(b => b.type === 'theme_block' && text(b.settings.value));
  if (items.length === 0) return null;
  return (
    <section style={{ fontFamily: t.fonts.body, padding: `clamp(24px,4vw,56px) ${t.layout.containerPadX}` }}>
      <div className="mx-auto text-center" style={{ maxWidth: t.layout.maxWidth, padding: 'clamp(32px,6vw,72px)', background: t.colors.dark, color: t.colors.darkInk, borderRadius: 'var(--sv-r-lg)' }}>
        {text(section.settings.heading) && <h2 className="sv-sec-title m-0 mb-3" style={{ fontFamily: t.fonts.display }}>{text(section.settings.heading)}</h2>}
        {text(section.settings.intro) && <p className="m-0 mx-auto mb-10 max-w-[560px] text-sm opacity-80">{text(section.settings.intro)}</p>}
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((b, i) => applyBlockStyle((
            <div key={b._id ?? i} className="flex flex-col items-center gap-2">
              <b className="text-[clamp(34px,4.4vw,54px)] font-extrabold leading-none" style={{ color: t.colors.highlight, fontFamily: t.fonts.display }}><bdi>{text(b.settings.value)}</bdi></b>
              <span className="text-sm font-semibold">{text(b.settings.title)}</span>
              {text(b.settings.text) && <span className="max-w-[220px] text-xs opacity-70">{text(b.settings.text)}</span>}
            </div>
          ), b.settings.style))}
        </div>
      </div>
    </section>
  );
});

/** Comparison table: one row per line, columns split with | (first line is the header). */
function parseRows(raw: string): string[][] {
  return raw.split('\n').map(line => line.split('|').map(c => c.trim())).filter(r => r.some(Boolean)).slice(0, 30);
}
custom.set('svc.comparison_table', (section, _b, colors) => {
  const rows = parseRows(text(section.settings.rows));
  if (rows.length < 2) return null;
  const [head, ...body] = rows;
  return (
    <SvcSectionShell colors={colors} heading={text(section.settings.heading)}>
      <div className="overflow-x-auto" style={{ border: `1px solid ${colors.border}`, borderRadius: 'var(--sv-r-lg)' }}>
        <table className="w-full border-collapse text-sm" style={{ color: colors.ink }}>
          <thead><tr style={{ background: t.colors.highlight, color: t.colors.highlightInk }}>{head.map((h, i) => <th key={i} scope="col" className="px-5 py-4 text-start font-bold">{h}</th>)}</tr></thead>
          <tbody>
            {body.map((r, ri) => (
              <tr key={ri} style={{ borderTop: `1px solid ${colors.border}`, background: 'transparent' }}>
                {head.map((_, ci) => ci === 0 ? <th key={ci} scope="row" className="px-5 py-3.5 text-start font-semibold">{r[ci]}</th> : <td key={ci} className="px-5 py-3.5">{r[ci] ?? ''}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {text(section.settings.note) && <p className="m-0 mt-3 text-xs" style={{ color: colors.inkMuted }}>{copyText(section.settings, 'note', '')}</p>}
    </SvcSectionShell>
  );
});
