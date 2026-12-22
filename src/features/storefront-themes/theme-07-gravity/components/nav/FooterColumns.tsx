import { logoSrc } from '@/utils/cloudinaryImage';
import { Link } from 'react-router-dom';
import { cased } from '../../../textCase';
import { EditableText, useInlineEditActive } from '../../../inlineEdit';
import { useTranslation } from 'react-i18next';
import { Fragment, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useContentLocale } from '@/features/storefront/storefrontMarket';
import { useStorefront, type StorefrontLinkSettings } from '@/features/storefront/StorefrontContext';
import { localizeMenuItemLabel } from '@/utils/localize';
import { apiSubscribeNewsletter } from '@/api/services/newsletter';
import type { Block } from '@/api/services/storefrontTypes';
import { NavAnchor } from '../../../navigation/NavAnchor';
import { applyBlockStyle } from '../../../blockStyle';
import { NavBadge } from '../../../navigation/NavBadge';
import { normalizeBadge } from '../../../navigation/megaNav';
import { useNavRuleContext } from '../../../navigation/useNavRuleContext';
import { sectionAllowed } from '../../../sectionRules';
import { socialHref, hasSocialTarget } from '../../../navigation/socialLinks';
import { readFooterOptions, footerHeadingFontSize, visibleFooterBlocks, footerColumnFlex, FOOTER_COLUMN_TYPES } from '../../../navigation/headerOptions';
import { FooterAppBlock } from '../../../storeSections/AppDownloadSection';
import { SocialIcon, FooterContact, socialBrandColor } from './FooterParts';
import { SocialGlyph } from '@/features/storefront/chrome/SocialGlyph';
import { socialLabel } from '@/features/storefront/chrome/iconPath';

/** Colors and fonts for the footer, resolved by the footer (the merchant can recolor the footer panel). */
export interface FooterColumnTokens {
  fontBody: string;
  fontDisplay: string;
  fg: string;
  muted: string;
  heading: CSSProperties;
  linkSize: string;
  brandWeight: number;
  input: CSSProperties;
  button: CSSProperties;
  doneColor: string;
  errorColor: string;
  idPrefix: string;
  newsletterHeading: string;
  blogLabel: string;
}

type SocialLook = 'plain' | 'circle' | 'square';

function NewsletterForm({ k, id, wide }: { k: FooterColumnTokens; id: string; wide?: boolean }) {
  const { t: tr } = useTranslation('storefront');
  const { store } = useStorefront();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [pendingConfirm, setPendingConfirm] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || status === 'loading') return;
    setStatus('loading');
    try {
      const res = await apiSubscribeNewsletter(email.trim(), { storeId: store.storeId, source: 'store_footer' });
      setPendingConfirm(!!res.data?.pendingConfirmation);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };
  if (status === 'done') {
    return <p role="status" className="m-0 text-sm" style={{ fontFamily: k.fontBody, color: k.doneColor }}>{pendingConfirm ? tr('footer.pendingConfirm', 'Almost done — check your inbox to confirm your subscription.') : tr('footer.subscribed', "Thank you — you're subscribed.")}</p>;
  }
  return (
    <form onSubmit={submit} className={wide ? 'flex w-full flex-col gap-2 sm:flex-row' : 'flex flex-col gap-2'}>
      <label htmlFor={id} className="sr-only">{tr('footer.yourEmail', 'Your email')}</label>
      <input id={id} type="email" required value={email} onChange={e => setEmail(e.target.value)}
        placeholder={tr('footer.yourEmail', 'Your email')} className={`bg-transparent outline-none ${wide ? 'min-w-0 flex-1' : ''}`} style={k.input} />
      <button type="submit" disabled={status === 'loading'} className="cursor-pointer border-0 transition-opacity hover:opacity-90 disabled:opacity-60" style={{ ...k.button, ...(wide ? { paddingLeft: 26, paddingRight: 26 } : {}) }}>
        {status === 'loading' ? tr('footer.submitting', 'Submitting…') : tr('footer.subscribe', 'Subscribe')}
      </button>
      {status === 'error' && <p role="alert" className="m-0 text-xs" style={{ color: k.errorColor }}>{tr('footer.error', 'Something went wrong — try again.')}</p>}
    </form>
  );
}

/** Wide email sign-up card above the footer columns (when the retailer picks "sign-up on top"). */
export function FooterNewsletterStrip({ tokens: k, maxWidth, padX, line }: { tokens: FooterColumnTokens; maxWidth: string; padX: string; line: string }) {
  const { theme } = useStorefront();
  const opts = readFooterOptions(theme?.footer, k.blogLabel);
  const block = visibleFooterBlocks(theme?.footer).find(b => b.type === 'footer_newsletter');
  if (!block) return null;
  const s = block.settings;
  return (
    <div style={{ borderBottom: `1px solid ${line}` }}>
      <div className="mx-auto flex flex-col gap-5 md:flex-row md:items-center md:gap-10" style={{ maxWidth, padding: `40px ${padX}`, textAlign: opts.align }}>
        <div className="min-w-0 md:flex-1">
          <p className="m-0 text-[clamp(22px,2.6vw,30px)] font-medium leading-tight tracking-tight" style={{ fontFamily: k.fontDisplay, color: k.fg, marginBottom: s.text ? 8 : 0 }}>{s.heading || k.newsletterHeading}</p>
          {s.text && <p className="m-0 text-sm leading-relaxed" style={{ fontFamily: k.fontBody, color: k.muted }}>{s.text}</p>}
        </div>
        <div className="min-w-0 md:max-w-[480px] md:flex-1"><NewsletterForm k={k} id={`${k.idPrefix}-footer-newsletter-top`} wide /></div>
      </div>
    </div>
  );
}

/** Instagram's real brand fill. */
const INSTAGRAM_GRADIENT = 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)';

/** White or near-black, whichever reads on this #rrggbb background. */
function readableOn(bg: string | null): string {
  const m = /^#([0-9a-f]{6})$/i.exec(bg ?? '');
  if (!m) return '#fff';
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#111' : '#fff';
}

export function SocialRow({ socials, k, look, center, color, customColor, filled, size }: {
  socials: Block[]; k: Pick<FooterColumnTokens, 'fg' | 'muted'>; look?: SocialLook | null; center?: boolean;
  /** null/undefined = the theme's own colour; 'brand' = each platform's real colour; 'custom' = `customColor`. */
  color?: 'brand' | 'custom' | null; customColor?: string | null;
  /** The button is filled with the full colour (icon white/dark) instead of a soft tint. Needs a button style (not plain). */
  filled?: boolean;
  /** Width and height of one icon button in px; null/undefined = the theme's own size. */
  size?: number | null;
}) {
  const style = look ?? 'circle';
  const boxSize = size ?? (style === 'plain' ? undefined : 40);
  // The glyph is a bit less than half the button; defaults keep the original 18 (plain) / 17 (button) px.
  const glyph = size ? Math.max(12, Math.round(size * 0.45)) : style === 'plain' ? 18 : 17;
  const toneOf = (platform: string) => {
    if (color === 'custom' && customColor) return customColor;
    if (color === 'brand') return socialBrandColor(platform, k.fg);
    return null;
  };
  return (
    <div className={`mt-5 flex flex-wrap items-center gap-2.5 ${center ? 'justify-center' : ''}`}>
      {socials.map((b, i) => {
        const platform = b.settings.platform as string;
        const tone = toneOf(platform);
        const radius = style === 'circle' ? 9999 : Math.round((boxSize ?? 40) * 0.3);
        // Solid: the platform's real button (X and TikTok are black, so they get a thin light edge to stay visible on a dark footer).
        const solid = !!tone && !!filled && style !== 'plain';
        const brandBlack = color === 'brand' && tone === k.fg;
        const box: CSSProperties = style === 'plain'
          ? { color: tone ?? k.muted, ...(boxSize ? { width: boxSize, height: boxSize } : {}) }
          : solid
            ? {
              color: brandBlack ? '#fff' : readableOn(tone),
              width: boxSize, height: boxSize, borderRadius: radius,
              background: brandBlack ? '#000' : color === 'brand' && platform === 'instagram' ? INSTAGRAM_GRADIENT : tone,
              ...(brandBlack ? { boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${k.fg} 35%, transparent)` } : {}),
            }
            : { color: tone ?? k.fg, width: boxSize, height: boxSize, borderRadius: radius, background: `color-mix(in srgb, ${tone ?? k.fg} ${tone ? 16 : 10}%, transparent)` };
        return (
          <a key={b._id ?? i} href={socialHref(b.settings) ?? undefined} target="_blank" rel="noopener noreferrer" aria-label={socialLabel(b.settings)}
            className="grid place-items-center transition-opacity hover:opacity-70" style={box}>
            <SocialGlyph settings={b.settings} size={glyph}><SocialIcon platform={platform} size={glyph} /></SocialGlyph>
          </a>
        );
      })}
    </div>
  );
}

/** The footer's column area: every column-type block in the order the retailer arranged it. */
export function FooterColumns({ tokens: k }: { tokens: FooterColumnTokens }) {
  const { store, theme, resolveLink } = useStorefront();
  const { t: tr } = useTranslation('storefront');
  const locale = useContentLocale();
  const ruleCtx = useNavRuleContext(false);
  const editing = useInlineEditActive();
  const [openCols, setOpenCols] = useState<string[]>([]);
  const footer = theme?.footer;
  const opts = { ...readFooterOptions(footer, k.blogLabel), mobileAccordion: false };
  const blocks = visibleFooterBlocks(footer);
  const socials = blocks.filter(b => b.type === 'social_link' && hasSocialTarget(b));
  const hasColumnBlocks = blocks.some(b => b.type === 'footer_column');
  const footerLogo = logoSrc(opts.logoSource === 'store' ? store.logo : opts.logoSource === 'custom' ? opts.logoUrl : null);
  const center = opts.align === 'center';
  const body = { fontFamily: k.fontBody, fontSize: '14px', color: k.muted, lineHeight: 1.65, margin: 0 } as const;
  const link = { fontFamily: k.fontBody, fontSize: opts.linkSize ? `${opts.linkSize}px` : k.linkSize, color: k.fg } as const;
  const parts = { fontFamily: k.fontBody, color: k.fg, muted: k.muted, fontSize: '14px' };
  // the seller's "Text case → Footer headings" choice; unset = the old capital-letters switch
  const hMode = 'none' as 'none' | 'uppercase'; // Gravity footer headings are always sentence case
  const heading0: CSSProperties = hMode === 'uppercase'
    ? { ...k.heading, textTransform: 'none', letterSpacing: '.08em', fontSize: '13px' }
    : { ...k.heading, textTransform: 'none', letterSpacing: 'normal' };
  const headingFs = footerHeadingFontSize(opts.headingSize, opts.headingSizeMobile);
  const heading: CSSProperties = { ...heading0, ...(headingFs ? { fontSize: headingFs } : {}), ...(opts.headingWeight ? { fontWeight: opts.headingWeight } : {}) };

  /** Column heading; on phones (when the retailer allows it) it folds the column open/closed. */
  const fold = (id: string, rawTitle: ReactNode, children: ReactNode, key?: string) => {
    const title = typeof rawTitle === 'string' ? cased('footerHeading', rawTitle, hMode) : rawTitle;
    if (!opts.mobileAccordion || !title) return <Fragment key={key}>{title && <p style={heading}>{title}</p>}{children}</Fragment>;
    const open = openCols.includes(id);
    return (
      <Fragment key={key}>
        <p className="hidden sm:block" style={heading}>{title}</p>
        <button type="button" aria-expanded={open} onClick={() => setOpenCols(o => (open ? o.filter(x => x !== id) : [...o, id]))}
          className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-left sm:hidden" style={{ ...heading, marginBottom: open ? heading.marginBottom : 0 }}>
          {title}<ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s ease' }} />
        </button>
        <div className={open ? '' : 'hidden sm:block'}>{children}</div>
      </Fragment>
    );
  };

  const linkList = (items: ReactNode) => <div className={`flex flex-col gap-3 ${center ? 'items-center' : ''}`} style={opts.linkGap != null ? { gap: opts.linkGap } : undefined}>{items}</div>;
  const linkCls = opts.linkHover === 'underline' ? 'no-underline hover:underline' : opts.linkHover === 'none' ? 'no-underline' : 'no-underline transition-opacity hover:opacity-70';
  const defaultColumns: [string, ReactNode][] = [
    ['d-shop', fold('d-shop', opts.shopColumnHeading, linkList(<>
      <Link to="/#shop" className={linkCls} style={link}>{tr('footer.allProducts', 'All Products')}</Link>
      <Link to="/cart" className={linkCls} style={link}>{tr('footer.cart', 'Cart')}</Link>
      <Link to="/blog" className={linkCls} style={link}>{opts.blogLabel}</Link>
    </>))],
    ['d-account', fold('d-account', opts.accountColumnHeading, linkList(<>
      <Link to="/account" className={linkCls} style={link}>{tr('footer.myAccount', 'My Account')}</Link>
      <Link to="/login" className={linkCls} style={link}>{tr('footer.signIn', 'Sign In')}</Link>
      {store.contactEmail && <a href={`mailto:${store.contactEmail}`} className={linkCls} style={link}>{store.contactEmail}</a>}
      {store.contactPhone && <a href={`tel:${store.contactPhone}`} className={linkCls} style={link}>{store.contactPhone}</a>}
    </>))],
  ];

  const content = (b: Block, i: number): ReactNode => {
    const s = b.settings;
    const id = b._id ?? `${b.type}-${i}`;
    switch (b.type) {
      case 'footer_brand':
        return null;
      case 'footer_brand_unused':
        return (
          <>
            {footerLogo
              ? <NavAnchor link={resolveLink(footer?.logoLink ?? { linkType: 'home' })} className="block" style={{ width: opts.logoWidth, maxWidth: '100%', marginBottom: 14, marginInline: center ? 'auto' : undefined }}><img src={footerLogo} alt={store.name} style={{ width: '100%', height: 'auto', display: 'block' }} /></NavAnchor>
              : <p className="m-0 mb-3.5 text-2xl font-semibold tracking-tight" style={{ fontFamily: k.fontDisplay, color: k.fg }}>{store.name}</p>}
            {s.showTagline !== false && store.tagline && <p style={body}>{store.tagline}</p>}
            {s.text && <p style={{ ...body, marginTop: 10, whiteSpace: 'pre-line' }}>{s.text}</p>}
            {s.showSocial !== false && socials.length > 0 && <SocialRow socials={socials} k={k} look={opts.socialStyle} center={center} color={opts.socialColor} customColor={opts.socialCustomColor} filled={opts.socialFilled} size={opts.socialSize} />}
          </>
        );
      case 'footer_column':
        return fold(id, b._id && s.heading && !opts.mobileAccordion ? <EditableText value={s.heading} settingKey="heading" blockId={b._id} /> : s.heading, linkList((s.links ?? []).filter((l: Record<string, unknown>) => editing || sectionAllowed(l, ruleCtx)).map((l: StorefrontLinkSettings & { label: string; labelTranslations?: Record<string, string | undefined> | null }, j: number) => (
          <NavAnchor key={j} link={resolveLink(l)} navStyle={(l as { style?: unknown }).style} className={linkCls} style={link}>{cased('footerLink', localizeMenuItemLabel(l, locale))}<NavBadge badge={normalizeBadge(l as never)} fallbackBg={k.fg} fallbackInk={k.heading.color as string ?? '#ffffff'} /></NavAnchor>
        ))));
      case 'footer_text':
        return fold(id, b._id && s.heading && !opts.mobileAccordion ? <EditableText value={s.heading} settingKey="heading" blockId={b._id} /> : s.heading, <p style={{ ...body, whiteSpace: 'pre-line' }}>{s.text}</p>);
      case 'footer_contact':
        return fold(id, s.heading || 'Contact', <FooterContact settings={s} tokens={parts} />);
      case 'footer_app':
        return (<>{s.heading && <p style={heading}>{s.heading}</p>}<FooterAppBlock settings={s} center={center} /></>);
      case 'footer_image': {
        if (!s.imageUrl) return null;
        const px = typeof s.imageWidth === 'number' ? s.imageWidth : typeof s.width === 'number' ? s.width : 160; // legacy blocks stored the pixel width in `width`
        return (
          <>
            {s.heading && <p style={heading}>{s.heading}</p>}
            <NavAnchor link={resolveLink(s.link ?? { linkType: 'home' })} className="block" style={{ width: px, maxWidth: '100%', marginInline: center ? 'auto' : undefined }}>
              <img src={s.imageUrl} alt={s.alt || ''} style={{ width: '100%', height: 'auto', borderRadius: 'var(--lb-card-r)', display: 'block' }} />
            </NavAnchor>
          </>
        );
      }
      case 'footer_newsletter':
        return null;
      case 'footer_newsletter_unused':
        return (
          <>
            <p style={heading}>{b._id && !opts.mobileAccordion ? <EditableText value={s.heading || k.newsletterHeading} settingKey="heading" blockId={b._id} /> : (s.heading || k.newsletterHeading)}</p>
            {s.text && <p style={{ ...body, marginBottom: 12 }}>{s.text}</p>}
            <NewsletterForm k={k} id={`${k.idPrefix}-footer-newsletter-${i}`} />
          </>
        );
      default:
        return null;
    }
  };

  const cell = (key: string, b: Block | null, width: unknown, node: ReactNode) => node == null ? null : applyBlockStyle(
    <div key={key} className="min-w-0 [flex:1_1_100%] sm:[flex:var(--fc)]" style={{ '--fc': footerColumnFlex(width, opts.colGap), textAlign: opts.align, ...(b?.settings.valign ? { alignSelf: ({ start: 'flex-start', end: 'flex-end', center: 'center' } as Record<string, string>)[b.settings.valign as string] } : {}) } as CSSProperties}>{node}</div>,
    b?.settings.style,
  );

  const columns = blocks.filter(b => FOOTER_COLUMN_TYPES.includes(b.type));
  // The built-in Shop/Account columns stand in for link columns until the retailer adds their own.
  const showDefaults = !hasColumnBlocks && opts.showDefaultColumns;
  const brandAt = columns.findIndex(b => b.type === 'footer_brand');
  // Rows: blocks that share a row number sit side by side; each row wraps on its own.
  const rows = new Map<number, ReactNode[]>();
  const put = (row: number, n: ReactNode) => { if (n != null) rows.set(row, [...(rows.get(row) ?? []), n]); };
  const rowOf = (b: Block) => { const r = Number(b.settings.row); return Number.isInteger(r) && r >= 1 && r <= 6 ? r : 1; };
  columns.forEach((b, i) => {
    put(rowOf(b), cell(b._id ?? `${b.type}-${i}`, b, b.settings.width, content(b, i)));
    if (showDefaults && i === Math.max(0, brandAt)) defaultColumns.forEach(([key, node]) => put(1, cell(key, null, 'auto', node)));
  });
  if (showDefaults && columns.length === 0) defaultColumns.forEach(([key, node]) => put(1, cell(key, null, 'auto', node)));
  const justify = opts.justify ? ({ start: 'flex-start', end: 'flex-end', center: 'center', between: 'space-between' } as Record<string, string>)[opts.justify] : undefined;
  const align = opts.valign ? ({ start: 'flex-start', end: 'flex-end', center: 'center', stretch: 'stretch' } as Record<string, string>)[opts.valign] : undefined;
  return (
    <div className="flex min-w-0 flex-col [flex:1_1_100%]" style={{ rowGap: opts.rowGap }}>
      {[...rows.keys()].sort((a, b) => a - b).map(r => (
        <div key={r} className="flex flex-wrap" style={{ columnGap: opts.colGap, rowGap: opts.rowGap, justifyContent: justify, alignItems: align }}>{rows.get(r)}</div>
      ))}
    </div>
  );
}
