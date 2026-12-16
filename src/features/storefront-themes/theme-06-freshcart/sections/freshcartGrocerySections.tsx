/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; renderers only, no component exports */
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Block } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { renderRichText } from '@/utils/richText';
import { featureIcon } from '../../featureIcons';
import { PreviewBlock } from '../../previewInspector';
import { FreshcartBox } from '../ui/freshcartUi';
import { baseTheme as t } from '../theme.base';
import { Eyebrow } from '../../Eyebrow';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Seller "link" setting -> in-app or external anchor. */
function useCta() {
  const { resolveLink } = useStorefront();
  return (link: any) => (link ? resolveLink(link) : null);
}

function CtaLink({ label, link, className, children }: { label?: string; link?: any; className: string; children?: ReactNode }) {
  const resolve = useCta();
  const target = resolve(link);
  if (!label && !children) return null;
  if (!target) return children ? <span className={className}>{children}</span> : null;
  if (target.to) return <Link to={target.to} {...newTabProps(target)} className={className}>{children ?? label}</Link>;
  return <a href={target.href ?? '#'} className={className} {...(target.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children ?? label}</a>;
}

const darkBtn = 'inline-flex items-center gap-2 rounded bg-gray-800 px-6 py-2.5 text-sm font-medium text-white no-underline transition hover:bg-gray-700';
const greenBtn = 'inline-flex items-center gap-2 rounded bg-green-600 px-5 py-2 text-sm font-medium text-white no-underline transition hover:bg-green-700';

function Head({ heading, eyebrow, center }: { heading?: string; eyebrow?: string; center?: boolean }) {
  if (!heading && !eyebrow) return null;
  return (
    <div className={center ? 'mb-8 text-center' : 'mb-8'}>
      {eyebrow && <Eyebrow as="span" className="text-xs font-semibold uppercase tracking-wider text-green-600">{eyebrow}</Eyebrow>}
      {heading && <h2 className="m-0 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl" style={{ fontFamily: t.fonts.display }}>{heading}</h2>}
    </div>
  );
}

// ── 1. Featured categories (grid / swiper / compact) ─────────────────────────
function FeaturedCategories({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  const style = str(settings.style) || 'grid';
  const cols = style === 'compact' ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';
  return (
    <section className="py-10">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} center />
        <div className={`grid ${cols} gap-4`}>
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            const card = (
              <div className="group h-full rounded-lg border border-gray-300 bg-white py-8 text-center transition hover:border-green-600 hover:shadow-md">
                {text(s.imageUrl) && <img src={text(s.imageUrl)} alt={text(s.title)} loading="lazy" className="mx-auto mb-3 h-20 w-20 object-cover" />}
                <span className="text-base text-gray-900">{text(s.title)}</span>
              </div>
            );
            return (
              <PreviewBlock key={id} blockId={id}>
                {s.link ? <CtaLink link={s.link} className="block no-underline">{card}</CtaLink> : card}
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 2. Promo banners (2-up / 3-up) ───────────────────────────────────────────
function PromoBanners({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  const cols = Number(settings.columns) === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2';
  return (
    <section className="py-2">
      <FreshcartBox padY={false}>
        <div className={`grid grid-cols-1 gap-6 ${cols}`}>
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <div className="relative overflow-hidden rounded-lg bg-gray-100 px-8 py-10" style={text(s.imageUrl) ? { backgroundImage: `url(${text(s.imageUrl)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
                  <div className="relative z-10 max-w-xs">
                    {text(s.heading) && <h2 className="m-0 text-xl font-bold text-gray-900">{text(s.heading)}</h2>}
                    {text(s.text) && <p className="mt-1 text-sm text-gray-600">{text(s.text)}</p>}
                    <CtaLink label={text(s.ctaText)} link={s.ctaLink} className={darkBtn + ' mt-4'} />
                  </div>
                </div>
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 3. Deal of the day (image + countdown + cta) ─────────────────────────────
function useCountdown(hours: number) {
  const [left, setLeft] = useState(() => Math.max(0, Math.floor(hours * 3600)));
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)} : ${pad(m)} : ${pad(s)}`;
}

function DealOfDay({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const hours = Number(settings.countdownHours) > 0 ? Number(settings.countdownHours) : 8;
  const clock = useCountdown(hours);
  const items = blocks.length > 0 ? blocks : [];
  return (
    <section className="py-10">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} center />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <div className="h-full overflow-hidden rounded-lg border border-gray-300 bg-white transition hover:shadow-md">
                  {text(s.imageUrl) && <img src={text(s.imageUrl)} alt={text(s.title)} loading="lazy" className="h-40 w-full object-cover" />}
                  <div className="p-4">
                    {text(s.title) && <h3 className="truncate text-base font-medium text-gray-900">{text(s.title)}</h3>}
                    <div className="mt-1 flex items-center gap-2">
                      {text(s.price) && <span className="font-semibold text-gray-900">{text(s.price)}</span>}
                      {text(s.compareAt) && <span className="text-sm text-gray-500 line-through">{text(s.compareAt)}</span>}
                    </div>
                    <div className="mt-3 rounded bg-gray-100 px-3 py-1.5 text-center text-sm font-semibold tabular-nums text-red-600">{clock}</div>
                    <CtaLink label={text(s.ctaText) || 'Shop now'} link={s.ctaLink} className={greenBtn + ' mt-3 w-full justify-center'} />
                  </div>
                </div>
              </PreviewBlock>
            );
          })}
        </div>
        {items.length === 0 && <p className="text-center text-sm text-gray-500">Add a deal product below.</p>}
      </FreshcartBox>
    </section>
  );
}

// ── 3b. Daily best sells (horizontal scroll: promo lead + product cards) ─────
function DailyBestSells({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const promoImage = text(settings.promoImageUrl);
  const promoHeading = text(settings.promoHeading);
  const promoText = text(settings.promoText);
  const hasPromo = promoImage || promoHeading || promoText;
  if (!hasPromo && blocks.length === 0) return null;
  return (
    <section className="py-2">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} />
        <div className="w-full overflow-x-auto pb-6">
          <div className="flex flex-nowrap items-stretch gap-4">
            {hasPromo && (
              <div
                className="flex h-[470px] w-[300px] shrink-0 flex-col rounded-lg bg-gray-800 bg-cover bg-center px-6 pt-8"
                style={promoImage ? { backgroundImage: `url(${promoImage})` } : undefined}
              >
                {promoHeading && <h3 className="m-0 text-lg font-semibold text-white">{promoHeading}</h3>}
                {promoText && <p className="mt-2 text-sm text-white/90">{renderRichText(promoText)}</p>}
                <CtaLink label={text(settings.promoCtaText) || 'Shop Now'} link={settings.promoCtaLink} className={greenBtn + ' mt-4 self-start'} />
              </div>
            )}
            {blocks.map((b, i) => {
              const s = (b.settings ?? {}) as Record<string, any>;
              const id = String(b._id ?? i);
              return (
                <PreviewBlock key={id} blockId={id}>
                  <div className="flex h-full w-[300px] shrink-0 flex-col rounded-lg border border-gray-300 bg-white p-4 transition hover:shadow-md">
                    {text(s.imageUrl) && <img src={text(s.imageUrl)} alt={text(s.title)} loading="lazy" className="mx-auto mb-3 h-40 w-full rounded object-cover" />}
                    {text(s.title) && <h3 className="truncate text-base font-medium text-gray-900">{text(s.title)}</h3>}
                    {(text(s.price) || text(s.compareAt)) && (
                      <div className="mt-1 flex items-center gap-2">
                        {text(s.price) && <span className="font-semibold text-gray-900">{text(s.price)}</span>}
                        {text(s.compareAt) && <span className="text-sm text-gray-500 line-through">{text(s.compareAt)}</span>}
                      </div>
                    )}
                    <CtaLink label={text(s.ctaText) || 'Add'} link={s.ctaLink} className={greenBtn + ' mt-3 w-full justify-center'} />
                  </div>
                </PreviewBlock>
              );
            })}
          </div>
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 4. Features strip (plain / bordered) ─────────────────────────────────────
function FeaturesStrip({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  const bordered = str(settings.style) === 'bordered';
  return (
    <section className={bordered ? 'border-y border-gray-200 bg-white py-8' : 'bg-gray-50 py-8'}>
      <FreshcartBox padY={false}>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            const Icon = featureIcon(s.icon);
            return (
              <PreviewBlock key={id} blockId={id}>
                <div className="flex items-start gap-3">
                  <Icon size={28} className="shrink-0 text-green-600" aria-hidden />
                  <div>
                    {text(s.title) && <h3 className="m-0 text-md font-semibold text-gray-900">{text(s.title)}</h3>}
                    {text(s.description) && <p className="mt-1 text-sm leading-relaxed text-gray-500">{renderRichText(s.description)}</p>}
                  </div>
                </div>
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 5. Testimonials ──────────────────────────────────────────────────────────
function Testimonials({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <section className="bg-gray-50 py-12">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} center />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <figure className="h-full rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="mb-3 text-yellow-400">★★★★★</div>
                  <blockquote className="m-0 text-sm leading-relaxed text-gray-600">{renderRichText(text(s.quote))}</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    {text(s.imageUrl) && <img src={text(s.imageUrl)} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />}
                    <div>
                      {text(s.author) && <div className="text-sm font-semibold text-gray-900">{text(s.author)}</div>}
                      {text(s.role) && <div className="text-xs text-gray-500">{text(s.role)}</div>}
                    </div>
                  </figcaption>
                </figure>
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 6. App download CTA (light / dark) ───────────────────────────────────────
function AppDownload({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const dark = str(settings.style) === 'dark';
  const b0 = (blocks[0]?.settings ?? {}) as Record<string, any>;
  const image = text(settings.imageUrl) || text(b0.imageUrl);
  return (
    <section className={dark ? 'bg-gray-900 py-14' : 'bg-gray-50 py-14'}>
      <FreshcartBox padY={false}>
        <div className="flex flex-col items-center gap-8 md:flex-row md:justify-between">
          <div className="max-w-lg">
            {text(settings.heading) && <h2 className={`m-0 text-2xl font-bold md:text-3xl ${dark ? 'text-white' : 'text-gray-900'}`} style={{ fontFamily: t.fonts.display }}>{text(settings.heading)}</h2>}
            {text(settings.text) && <p className={`mt-3 text-sm leading-relaxed ${dark ? 'text-gray-300' : 'text-gray-600'}`}>{renderRichText(text(settings.text))}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              {blocks.map((b, i) => {
                const s = (b.settings ?? {}) as Record<string, any>;
                const id = String(b._id ?? i);
                if (!text(s.title)) return null;
                return <CtaLink key={id} label={text(s.title)} link={s.link} className={darkBtn} />;
              })}
            </div>
          </div>
          {image && <img src={image} alt="" loading="lazy" className="w-56 rounded-2xl object-cover shadow-lg md:w-72" />}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 7. Newsletter ────────────────────────────────────────────────────────────
function Newsletter({ settings }: { settings: Record<string, any> }) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  return (
    <section className="bg-gray-900 py-12">
      <FreshcartBox padY={false}>
        <div className="mx-auto max-w-xl text-center">
          {text(settings.heading) && <h2 className="m-0 text-2xl font-bold text-white md:text-3xl" style={{ fontFamily: t.fonts.display }}>{text(settings.heading)}</h2>}
          {text(settings.text) && <p className="mt-2 text-sm text-gray-300">{renderRichText(text(settings.text))}</p>}
          <form className="mx-auto mt-6 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); if (email.trim()) setDone(true); }}>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={text(settings.placeholder) || 'Enter your email'} aria-label={text(settings.placeholder) || 'Enter your email'} className="min-w-0 flex-1 rounded border border-gray-600 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-green-500" />
            <button type="submit" className={greenBtn}>{done ? 'Subscribed' : text(settings.ctaText) || 'Subscribe'}</button>
          </form>
          {done && <p className="mt-3 text-sm text-green-400">Thanks for subscribing.</p>}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 8. Blog / recipes ────────────────────────────────────────────────────────
function BlogRecipes({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <section className="py-12">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} center />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            const card = (
              <article className="h-full overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-md">
                {text(s.imageUrl) && <img src={text(s.imageUrl)} alt={text(s.title)} loading="lazy" className="h-44 w-full object-cover" />}
                <div className="p-5">
                  {text(s.title) && <h3 className="m-0 text-lg font-semibold text-gray-900">{text(s.title)}</h3>}
                  {text(s.text) && <p className="mt-2 text-sm leading-relaxed text-gray-500">{renderRichText(text(s.text))}</p>}
                  <CtaLink label={text(s.ctaText) || 'Read more'} link={s.link} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-green-600 no-underline hover:underline" />
                </div>
              </article>
            );
            return <PreviewBlock key={id} blockId={id}>{card}</PreviewBlock>;
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 9. Stores in your area ───────────────────────────────────────────────────
function StoresArea({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <section className="bg-gray-50 py-12">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} center />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <div className="h-full overflow-hidden rounded-lg border border-gray-200 bg-white">
                  {text(s.imageUrl) && <img src={text(s.imageUrl)} alt={text(s.name)} loading="lazy" className="h-40 w-full object-cover" />}
                  <div className="p-5">
                    {text(s.name) && <h3 className="m-0 text-base font-semibold text-gray-900">{text(s.name)}</h3>}
                    {text(s.address) && <p className="mt-1 text-sm text-gray-500">{renderRichText(text(s.address))}</p>}
                    {text(s.phone) && <a href={`tel:${text(s.phone)}`} className="mt-2 inline-block text-sm font-medium text-green-600 no-underline hover:underline">{text(s.phone)}</a>}
                  </div>
                </div>
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── 10. Areas we deliver to (chips) ──────────────────────────────────────────
function AreasWeDeliver({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  if (blocks.length === 0) return null;
  return (
    <section className="py-10">
      <FreshcartBox padY={false}>
        <Head heading={text(settings.heading)} eyebrow={text(settings.eyebrow)} center />
        <div className="flex flex-wrap justify-center gap-2">
          {blocks.map((b, i) => {
            const s = (b.settings ?? {}) as Record<string, any>;
            const id = String(b._id ?? i);
            return (
              <PreviewBlock key={id} blockId={id}>
                <span className="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-sm text-gray-700">{text(s.title)}</span>
              </PreviewBlock>
            );
          })}
        </div>
      </FreshcartBox>
    </section>
  );
}

// ── Dispatch ─────────────────────────────────────────────────────────────────
/** Render a freshcart.* grocery section by key, or null when the key is not one of ours. */
export function renderFreshcartGrocerySection(key: string, sec: any, blocks: Block[]): ReactNode {
  const settings = (sec.settings ?? {}) as Record<string, any>;
  switch (key) {
    case 'freshcart.featured_categories': return <FeaturedCategories settings={settings} blocks={blocks} />;
    case 'freshcart.promo_banners': return <PromoBanners settings={settings} blocks={blocks} />;
    case 'freshcart.deal_of_day': return <DealOfDay settings={settings} blocks={blocks} />;
    case 'freshcart.daily_best_sells': return <DailyBestSells settings={settings} blocks={blocks} />;
    case 'freshcart.features_strip': return <FeaturesStrip settings={settings} blocks={blocks} />;
    case 'freshcart.testimonials': return <Testimonials settings={settings} blocks={blocks} />;
    case 'freshcart.app_download': return <AppDownload settings={settings} blocks={blocks} />;
    case 'freshcart.newsletter': return <Newsletter settings={settings} />;
    case 'freshcart.blog_recipes': return <BlogRecipes settings={settings} blocks={blocks} />;
    case 'freshcart.stores': return <StoresArea settings={settings} blocks={blocks} />;
    case 'freshcart.areas': return <AreasWeDeliver settings={settings} blocks={blocks} />;
    default: return null;
  }
}