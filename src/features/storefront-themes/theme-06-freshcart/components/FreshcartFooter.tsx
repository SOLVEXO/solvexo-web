import { usePublicPages } from '../../core/hooks/usePublicLists';
import { Link } from 'react-router-dom';
import { handleOf } from '@/utils/activeStoreText';
import { ts, tsNodes } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { VerifiedBusinessBadge } from '../../VerifiedBusinessBadge';
import { PoweredBySolvexo } from '../../PoweredBySolvexo';
import { expandCopyright, readFooterOptions, visibleFooterBlocks } from '../../navigation/headerOptions';
import { BackToTop } from '../../navigation/HeaderExtras';
import { hasSocialTarget } from '../../navigation/socialLinks';
import { FooterColumns, FooterNewsletterStrip, SocialRow, type FooterColumnTokens } from './nav/FooterColumns';
import { PaymentBadges } from './nav/FooterParts';
import { freshcartTheme as t } from '../theme.config';
import { FreshcartSectionRenderer } from '../sections/FreshcartSectionRenderer';
import { splitAtBar } from '../../navigation/splitAtBar';

/** Deep green footer. Everything in it is the seller's: footer blocks (columns, contact, newsletter, social, payment icons), legal pages and copyright. */
export function FreshcartFooter() {
  const { store, theme } = useStorefront();
  const pages = usePublicPages(store.storeId);

  const opts = readFooterOptions(theme?.footer, ts('blog.label', 'Blog'));
  const fg = opts.textColor ?? (opts.bgColor ? t.colors.footerInk : '#1F2937');
  const muted = `color-mix(in srgb, ${fg} 70%, transparent)`;
  const line = `color-mix(in srgb, ${fg} 16%, transparent)`;
  const blocks = visibleFooterBlocks(theme?.footer);
  const copyright = blocks.find(b => b.type === 'copyright_text')?.settings.text as string | undefined;
  const bottomSocials = blocks.some(b => b.type === 'footer_brand') ? [] : blocks.filter(b => b.type === 'social_link' && hasSocialTarget(b));
  const paymentIcons = blocks.filter(b => b.type === 'footer_payment_icons').flatMap(b => (Array.isArray(b.settings?.icons) ? b.settings.icons as string[] : []));
  const legal = [...pages.filter(p => p.showInFooter && !p.policyType), ...(opts.showPolicyLinks ? pages.filter(p => p.policyType) : [])];

  const tokens: FooterColumnTokens = {
    fontBody: t.fonts.body, fontDisplay: t.fonts.display, fg, muted,
    heading: { fontFamily: t.fonts.body, fontSize: '16px', fontWeight: 600, color: fg, marginBottom: 10 },
    linkSize: '16px', brandWeight: 600,
    input: { fontFamily: t.fonts.body, fontSize: 14, color: fg, border: `1px solid ${line}`, padding: '12px 18px', borderRadius: 9999, background: 'transparent' },
    button: { fontFamily: t.fonts.body, fontSize: 14, fontWeight: 500, background: t.colors.accent, color: t.colors.accentInk, padding: '12px 24px', borderRadius: 9999 },
    doneColor: '#16A34A', errorColor: '#DC2626', idPrefix: 'ld',
    newsletterHeading: ts('pg.sign_up_to_our_newsletter', 'Sign up to our newsletter.'), blogLabel: opts.blogLabel,
  };

  const hasContent = blocks.length > 0 || (theme?.footer?.sections?.length ?? 0) > 0;

  // FreshCart's default footer: the "Get the FreshCart app" banner. The rich footer appears once the seller adds footer blocks.
  if (!hasContent) {
    return (
      <footer className="w-full bg-gray-200 p-5" style={{ fontFamily: t.fonts.body, color: t.colors.ink }}>
        <h4 className="m-0 text-base font-bold md:text-lg">{ts('pg.get_the_app', 'Get the {{app}} app', { app: ts('pg.freshcart', 'FreshCart') })}</h4>
        <p className="px-4 text-gray-500">{ts('pg.we_will_send_you_a_link', 'We will send you a link, open it in your phone to download the app.')}</p>
        <div className="my-2 flex flex-col md:flex-row md:items-center md:justify-between">
          <form className="my-2 w-full md:w-[70%]" onSubmit={e => e.preventDefault()}>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5">
                <svg className="h-4 w-4 text-gray-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 16"><path d="m10.036 8.278 9.258-7.79A1.979 1.979 0 0 0 18 0H2A1.987 1.987 0 0 0 .641.541l9.395 7.737Z" /><path d="M11.241 9.817c-.36.275-.801.425-1.255.427-.428 0-.845-.138-1.187-.395L0 2.6V14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V2.5l-8.759 7.317Z" /></svg>
              </div>
              <input type="text" aria-label={ts('auth.email', 'Email')} className="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 ps-10 text-sm text-gray-900 focus:border-green-600 focus:ring-green-600" placeholder="name@mail.com" />
            </div>
          </form>
          <button type="button" className="rounded-xl bg-green-600 px-3 py-2 text-center text-white">{ts('pg.share_app_link', 'Share App Link')}</button>
        </div>
      </footer>
    );
  }

  return (
    <>
      {splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').above.length > 0 && <FreshcartSectionRenderer sections={splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').above} />}
      <footer className="w-full pt-16" style={{ fontFamily: t.fonts.body }}>
        <div className="bg-gray-200" data-fc-dark style={{ color: fg, ...(opts.bgColor ? { background: opts.bgColor } : {}) }}>
          {t.footerVideo && <video src={t.footerVideo} autoPlay muted loop playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-70" />}
          <div className="relative mx-auto max-w-[1440px] px-6 pb-6 pt-16 sm:px-10 lg:px-[115px] lg:pt-[110px]">
            {!blocks.some(b => b.type === 'footer_brand') && <h2 className="m-0 mb-[72px] text-[clamp(30px,4vw,56px)] font-light leading-[1.15]"><bdi>{store.tagline?.trim() || store.name}</bdi></h2>}
            <FooterNewsletterStrip tokens={tokens} maxWidth="100%" padX="0px" line={line} />
            <div className="flex flex-wrap gap-x-12 gap-y-10 pb-14 pt-8">
              <FooterColumns tokens={tokens} />
            </div>
            <div className="flex flex-col items-start gap-3 pt-6 text-[13px] font-medium md:flex-row md:items-center md:justify-start md:gap-10" style={{ borderTop: `1px solid ${line}`, color: fg }}>
              <p className="m-0">{copyright ? expandCopyright(copyright) : tsNodes('pg.year_store_all_rights_reserved', '© {{year}} {{store}}. All rights reserved.', { store: <bdi>{store.name}</bdi> }, { year: new Date().getFullYear() })}<VerifiedBusinessBadge badges={store.badges} className="ms-2" /></p>
              {bottomSocials.length > 0 && <div className="[&>div]:mt-0"><SocialRow socials={bottomSocials} k={{ fg, muted }} look={opts.socialStyle} color={opts.socialColor} customColor={opts.socialCustomColor} filled={opts.socialFilled} size={opts.socialSize} /></div>}
              {paymentIcons.length > 0 && <PaymentBadges icons={[...new Set(paymentIcons)]} tokens={{ fontFamily: t.fonts.body, color: fg, muted, fontSize: '12px' }} border={line} />}
              <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1" aria-label={ts('pg.legal', 'Legal')}>
                {legal.map(p => <Link key={p._id} to={`/${handleOf(p)}`} className="no-underline hover:underline" style={{ color: muted }}>{p.title}</Link>)}
                <PoweredBySolvexo show={opts.showPoweredBy} text={opts.poweredByText} url={opts.poweredByUrl} />
                {opts.showBackToTop && <BackToTop color={muted} fontFamily={t.fonts.body} />}
              </nav>
            </div>
          </div>
        </div>
      </footer>
      {splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').below.length > 0 && <FreshcartSectionRenderer sections={splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').below} />}
    </>
  );
}
