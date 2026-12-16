/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this file registers renderers, it exports none */
import { newTabProps } from '@/features/storefront-themes/linkTarget';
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
import { AppDownloadSection, APP_DOWNLOAD_KEY } from '../../storeSections/AppDownloadSection';
import { FreshcartSectionShell } from './freshcartSectionsPort';
import { renderStoreSection } from '../../storeSections/renderStoreSection';
import { renderFreshcartGrocerySection } from './freshcartGrocerySections';
import { Eyebrow } from '../../Eyebrow';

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
            {eyebrow && <Eyebrow as="span" className="text-xs font-semibold uppercase tracking-wider text-[var(--fc-accent)]">{eyebrow}</Eyebrow>}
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

// ── Registration ────────────────────────────────────────────────────────────
const categoryTabs = () => <section className="pb-6 pt-2"><FreshcartHeroCategoryBanner /></section>;

registerFreshcartSection('hero_banner', categoryTabs);

// Theme-defined sections (namespace `freshcart.`): the same renderers, driven by the seller's own fields.
registerFreshcartSection('theme_section', (sec, blocks, col, dynamic) => {
  const key = String(sec.settings?.sectionKey || '');
  if (key === APP_DOWNLOAD_KEY) return <AppDownloadSection settings={sec.settings} />;
  if (key === 'freshcart.category_tabs') return categoryTabs();
  if (key === 'freshcart.highlights') return <FeatureList settings={sec.settings} blocks={blocks} />;
  const grocery = renderFreshcartGrocerySection(key, sec, blocks);
  if (grocery) return grocery;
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
