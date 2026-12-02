/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this file registers renderers, it exports none */
import { applyBlockStyle } from '../../blockStyle';
import { useState } from 'react';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { Download, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { renderRichText } from '@/utils/richText';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { featureIcon } from '../../featureIcons';
import { PreviewBlock } from '../../previewInspector';
import { FreshcartHeroCategoryBanner } from '../components/FreshcartHeroCategoryBanner';
import { FreshcartBox } from '../ui/freshcartUi';
import { baseTheme as t } from '../theme.base';
import { registerFreshcartSection, resolveFreshcartSection } from './freshcartSectionRegistry';
import { convertForeignSection, isForeignThemeKey } from '../../storeSections/foreignSection';
import { Bento, LinkOrDiv, Projects, Simulation, Stacked, Statement } from './freshcartSignature';
import { FreshcartSectionShell } from './freshcartSectionsPort';
import { renderStoreSection } from '../../storeSections/renderStoreSection';
import { Collage, ContactReveal, Districts, Mission, TimelineCarousel } from './freshcartSignature2';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');

/** Seller's own "link" setting -> an in-app or external anchor. */
function Cta({ label, link, className }: { label?: string; link?: any; className: string }) {
  const { resolveLink } = useStorefront();
  if (!label || !link) return null;
  const target = resolveLink(link);
  if (target.to) return <Link to={target.to} {...newTabProps(target)} className={className}>{label} <ArrowUpRight size={14} aria-hidden /></Link>;
  return <a href={target.href ?? '#'} className={className} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label} <ArrowUpRight size={14} aria-hidden /></a>;
}

const solidCta = 'inline-flex items-center gap-2 rounded-full bg-[var(--fc-accent)] px-6 py-3 text-sm font-medium text-white no-underline transition hover:bg-[var(--fc-accent-hover)]';

// ── Rich text ───────────────────────────────────────────────────────────────
function RichText({ settings, blocks, dynamic }: { settings: Record<string, any>; blocks: Block[]; dynamic: Record<string, string> }) {
  const align = settings.alignment === 'center' || settings.alignment === 'right' ? settings.alignment : 'left';
  const heading = (settings.dynamicSourceKey && dynamic[settings.dynamicSourceKey]) || text(settings.heading);
  const parts = blocks.map((b, i) => {
    const bs = (b.settings ?? {}) as Record<string, any>;
    const body = String((bs.dynamicSourceKey && dynamic[bs.dynamicSourceKey]) || bs.text || '');
    if (!body) return null;
    const id = String(b._id ?? i);
    if (b.type === 'heading') {
      const Tag = bs.level === 'h2' ? 'h2' : bs.level === 'h4' ? 'h4' : 'h3';
      return <PreviewBlock key={id} blockId={id}><Tag className="m-0 mt-4 text-2xl font-bold text-gray-900">{body}</Tag></PreviewBlock>;
    }
    if (b.type === 'paragraph' || b.type === 'text') {
      return <PreviewBlock key={id} blockId={id}><p className="m-0 whitespace-pre-line text-base leading-8 text-gray-600">{renderRichText(body)}</p></PreviewBlock>;
    }
    if (b.type === 'button') return <PreviewBlock key={id} blockId={id}><div><Cta label={text(bs.label) || body} link={bs.link} className={solidCta} /></div></PreviewBlock>;
    return null;
  }).filter(Boolean);
  const intro = text(settings.text);
  if (!heading && !intro && parts.length === 0) return null;
  return (
    <section className="border-y border-stone-100 bg-white py-16">
      <FreshcartBox narrow padY={false}>
        <div className="flex flex-col gap-4" style={{ textAlign: align }}>
          {heading && <h2 className="m-0 text-3xl font-light tracking-tight text-gray-900 md:text-4xl" style={{ fontFamily: t.fonts.display }}>{heading}</h2>}
          {intro && <p className="m-0 whitespace-pre-line text-base leading-8 text-gray-600">{renderRichText(intro)}</p>}
          {parts}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── Feature list / highlights ───────────────────────────────────────────────
function FeatureList({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  const heading = text(settings.heading);
  const eyebrow = text(settings.eyebrow);
  return (
    <section className="bg-[#F9FAFB] py-16">
      <FreshcartBox padY={false}>
        {(heading || eyebrow) && (
          <div className="mx-auto mb-10 max-w-2xl text-center">
            {eyebrow && <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fc-accent)]">{eyebrow}</span>}
            {heading && <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-4xl" style={{ fontFamily: t.fonts.display }}>{heading}</h2>}
            {text(settings.text) && <p className="mt-3 text-sm leading-relaxed text-gray-600">{text(settings.text)}</p>}
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const Icon = featureIcon(s.icon);
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <div className="h-full rounded-3xl border border-stone-200/60 bg-white p-8 shadow-sm transition hover:shadow-md">
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--fc-accent)]/10 text-[var(--fc-accent)]"><Icon size={24} aria-hidden /></div>
                  {text(s.title) && <h3 className="mb-2 text-lg font-bold text-gray-900">{s.title}</h3>}
                  {text(s.description) && <p className="mb-4 text-sm leading-relaxed text-gray-500">{renderRichText(s.description)}</p>}
                  <Cta label={text(s.linkText)} link={s.link} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fc-accent)] no-underline hover:underline" />
                </div>
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── Photo switcher: one big photo with toggle buttons ──
function Switcher({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const [on, setOn] = useState(0);
  if (blocks.length === 0) return null;
  const cur = Math.min(on, blocks.length - 1);
  return (
    <section className="lds" style={{ padding: '40px 0' }}>
      <div className="fcs-sim-frame" style={{ borderRadius: 50 }}>
        <div className="fcs-sim-scene" style={{ width: '100%', borderRadius: 0, aspectRatio: '16 / 8' }}>
          {blocks.map((b, i) => {
            const img = text(((b.settings ?? {}) as Record<string, any>).imageUrl);
            return img ? <img key={String(b._id ?? i)} src={img} alt="" loading="lazy" style={{ opacity: i === cur ? 1 : 0, transition: 'opacity .7s ease' }} /> : null;
          })}
        </div>
        {text(settings.label) && <p className="fcs-sim-label">{text(settings.label)}</p>}
        <div className="fcs-sim-row">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <button type="button" aria-pressed={i === cur} onClick={() => setOn(i)} className="fcs-pill" style={i === cur ? { background: '#1F2937', color: '#fff' } : undefined}>{text(s.title) || String(i + 1)}</button>
              </PreviewBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ── Documents: brochure cards (photo + circle arrow) and a searchable datasheet table ──
function Documents({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const { resolveLink } = useStorefront();
  const [q, setQ] = useState('');
  if (blocks.length === 0) return null;
  const cards = blocks.filter(b => text((b.settings as any)?.imageUrl));
  const rows = blocks.filter(b => !text((b.settings as any)?.imageUrl)).filter(b => {
    const s = (b.settings ?? {}) as Record<string, any>;
    return `${text(s.title)} ${text(s.kind)}`.toLowerCase().includes(q.trim().toLowerCase());
  });
  const hrefOf = (s: Record<string, any>) => { const target = s.link ? resolveLink(s.link) : null; return { href: target?.href ?? target?.to ?? '#', blank: target?.newTab !== false }; };
  return (
    <section className="lds" style={{ padding: '110px 0 40px' }}>
      <div className="fcs-wrap" style={{ maxWidth: 1430 }}>
        <div style={{ background: '#fff', borderRadius: 50, padding: '40px 44px 56px' }}>
          {text(settings.heading) && <h2 className="fcs-h2" style={{ marginBottom: 40 }}>{text(settings.heading)}</h2>}
          {cards.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 28 }}>
              {cards.map((b, i) => {
                const s = (b.settings ?? {}) as Record<string, any>;
                const id = String(b._id ?? i);
                return (
                  <PreviewBlock key={id} blockId={id}>
                    <LinkOrDiv link={s.link} className="fcs-tile fcs-tile--photo" style={{ height: 260, gridColumn: 'auto' }}>
                      <img src={text(s.imageUrl)} alt="" loading="lazy" />
                      <div className="fcs-tile-foot"><span className="fcs-tile-title" style={{ fontSize: 18 }}>{text(s.title)}</span><span className="fcs-circ" aria-hidden><ArrowUpRight size={22} strokeWidth={1.4} /></span></div>
                    </LinkOrDiv>
                  </PreviewBlock>
                );
              })}
            </div>
          )}
          {blocks.length > cards.length && (
            <div style={{ marginTop: cards.length ? 64 : 0 }}>
              <label className="fcs-search" style={{ marginBottom: 28 }}>
                <input value={q} onChange={e => setQ(e.target.value)} placeholder={text(settings.searchPlaceholder) || 'Search by name or reference'} aria-label={text(settings.searchPlaceholder) || 'Search by name or reference'} />
                <Search size={18} color="#6B7280" aria-hidden />
              </label>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead><tr style={{ textAlign: 'left', color: '#1F2937' }}><th style={{ padding: '14px 8px', fontWeight: 400, background: 'transparent' }}>{text(settings.nameLabel) || 'Name'}</th><th style={{ padding: '14px 8px', fontWeight: 400, background: 'transparent', textAlign: 'center' }}>{text(settings.refLabel) || 'Reference'}</th><th style={{ background: 'transparent' }} /></tr></thead>
                <tbody>
                  {rows.map((b, i) => {
                    const s = (b.settings ?? {}) as Record<string, any>;
                    const id = String(b._id ?? i);
                    const h = hrefOf(s);
                    return (
                      applyBlockStyle(<tr key={id} style={{ borderTop: '1px solid #1F2937' }}>
                          <td style={{ padding: '14px 8px' }}>{text(s.title)}</td>
                          <td style={{ padding: '14px 8px', textAlign: 'center' }}><bdi>{text(s.kind)}</bdi></td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <a href={h.href} {...(h.blank ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="fcs-pill fcs-pill--solid" style={{ padding: '6px 18px', marginRight: 8 }}>Download <Download size={14} aria-hidden /></a>
                          </td>
                        </tr>, s.style)
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ── Registration ────────────────────────────────────────────────────────────
const categoryTabs = () => <section className="pb-6 pt-2"><FreshcartHeroCategoryBanner /></section>;

registerFreshcartSection('hero_banner', categoryTabs);

// Theme-defined sections (namespace `freshcart.`): the same renderers, driven by the seller's own fields.
registerFreshcartSection('theme_section', (sec, blocks, col, dynamic) => {
  const key = String(sec.settings?.sectionKey || '');
  if (key === 'freshcart.category_tabs') return categoryTabs();
  if (key === 'freshcart.projects') return <Projects settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.switcher') return <Switcher settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.stacked') return <Stacked settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.bento') return <Bento settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.simulation') return <Simulation settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.timeline') return <TimelineCarousel settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.documents') return <Documents settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.highlights') return <FeatureList settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.statement') return <Statement settings={sec.settings} />;
  if (key === 'freshcart.collage') return <Collage settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.mission') return <Mission settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.districts') return <Districts settings={sec.settings} blocks={blocks} />;
  if (key === 'freshcart.contact') return <ContactReveal section={sec} />;
  // another theme's section: shown through this theme's own matching section instead of being dropped
  if (isForeignThemeKey(key, 'freshcart.')) {
    const c = convertForeignSection(sec, blocks);
    return c ? resolveFreshcartSection(c.section.type)?.(c.section, c.blocks, col, dynamic) ?? null : null;
  }
  // not one of the theme's own: a section the seller built in the Section builder (`my.*`) is drawn from its layout
  return renderStoreSection(sec, blocks, col, FreshcartSectionShell);
});

// kept for sections that still render rich text through this module
export { RichText };
