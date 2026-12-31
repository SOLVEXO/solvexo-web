import { logoSrc } from '@/utils/cloudinaryImage';
import { Link } from 'react-router-dom';
import { usePublicPages } from '../../core/hooks/usePublicLists';
import { handleOf } from '@/utils/activeStoreText';
import { ts, tsNodes } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { VerifiedBusinessBadge } from '../../VerifiedBusinessBadge';
import { PoweredBySolvexo } from '../../PoweredBySolvexo';
import { expandCopyright, readFooterOptions, visibleFooterBlocks } from '../../navigation/headerOptions';
import { hasSocialTarget } from '../../navigation/socialLinks';
import { gravityCfg } from '../gravitySettings';
import { FitWordmark } from './FitWordmark';
import { GravityCountrySwitcher, GravityLanguageSwitcher } from './GravityLocaleControls';
import { FooterColumns, FooterNewsletterStrip, SocialRow, type FooterColumnTokens } from './nav/FooterColumns';
import { PaymentBadges } from './nav/FooterParts';
import { gravityTheme as t } from '../theme.config';
import { GravitySectionRenderer } from '../sections/GravitySectionRenderer';
import { splitAtBar } from '../../navigation/splitAtBar';
import '../gravity-chrome.css';

/**
 * Gravity footer: a charcoal band holding a top row (menu links left, "Get in touch" + social icons right),
 * a white card with the logo, the link columns and a dark newsletter box, a bottom row (copyright, payment icons, legal)
 * and a giant grey wordmark. Everything is the seller's: footer blocks, pages, social links and copyright.
 */
export function GravityFooter() {
  const { store, theme } = useStorefront();
  const pages = usePublicPages(store.storeId);
  const opts = readFooterOptions(theme?.footer, ts('blog.label', 'Blog'));
  const blocks = visibleFooterBlocks(theme?.footer);
  const band = opts.bgColor ?? '#282828'; // Gravity's footer band is always charcoal unless the seller picks a colour in the footer editor
  const bandInk = opts.textColor ?? '#FFFFFF';
  const bandMuted = `color-mix(in srgb, ${bandInk} 70%, transparent)`;
  const cardInk = t.colors.ink;
  const cardMuted = t.colors.inkMuted;

  const copyright = blocks.find(b => b.type === 'copyright_text')?.settings.text as string | undefined;
  const ownSocials = blocks.filter(b => b.type === 'social_link' && hasSocialTarget(b));
  // Theme settings -> Social media: used only while the footer has no social links of its own.
  const fc = gravityCfg.footer;
  const socials = !fc.social ? [] : ownSocials.length > 0 ? ownSocials : gravityCfg.social.map(s => ({ _id: `gv-soc-${s.key}`, type: 'social_link', enabled: true, settings: { platform: s.key === 'twitter' ? 'x' : s.key, url: s.url } }) as unknown as typeof blocks[number]);
  const paymentIcons = blocks.filter(b => b.type === 'footer_payment_icons').flatMap(b => (Array.isArray(b.settings?.icons) ? b.settings.icons as string[] : []));
  const topLinks = pages.filter(p => p.showInFooter && !p.policyType);
  const legal = opts.showPolicyLinks ? pages.filter(p => p.policyType) : [];
  const logoUrl = logoSrc(opts.logoSource === 'custom' ? opts.logoUrl : store.logo);

  const cardTokens: FooterColumnTokens = {
    fontBody: t.fonts.body, fontDisplay: t.fonts.display, fg: cardInk, muted: cardMuted,
    heading: { fontFamily: t.fonts.body, fontSize: '20px', fontWeight: gravityCfg.footer.headingWeight, color: cardInk, marginBottom: 14 },
    linkSize: '14px', brandWeight: 600,
    input: { fontFamily: t.fonts.body, fontSize: 14, color: '#000', border: 0, padding: '14px 16px', borderRadius: 0, background: '#fff', width: '100%' },
    button: { fontFamily: t.fonts.body, fontSize: 14, fontWeight: 500, background: '#C9C9C9', color: '#252525', padding: '14px 28px', borderRadius: 0 },
    doneColor: '#16A34A', errorColor: '#E10600', idPrefix: 'gv',
    newsletterHeading: ts('gv.footerSubscribeHeading', 'Subscribe to get 10% off'), blogLabel: opts.blogLabel,
  };
  const darkTokens: FooterColumnTokens = { ...cardTokens, fg: '#fff', muted: 'rgba(255,255,255,.7)', heading: { ...cardTokens.heading, color: '#fff' }, doneColor: '#86EFAC', errorColor: '#FCA5A5' };

  return (
    <>
      {splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').above.length > 0 && <GravitySectionRenderer sections={splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').above} />}
      <footer className="gx-ft" style={{ background: fc.bgImage ? `linear-gradient(rgba(0,0,0,${fc.overlay / 100}),rgba(0,0,0,${fc.overlay / 100})), url(${fc.bgImage}) center / cover, ${band}` : band, color: bandInk, fontFamily: t.fonts.body }}>
        <div className="gx-ft-in">
          {(topLinks.length > 0 || socials.length > 0) && (
            <div className="gx-ft-top">
              <nav aria-label={ts('pg.footerMenu', 'Footer')} className="gx-ft-toplinks">
                {topLinks.map(p => <Link key={p._id} to={`/${handleOf(p)}`}>{p.title}</Link>)}
              </nav>
              {socials.length > 0 && (
                <div className="gx-ft-social">
                  <span>{ts('gv.getInTouch', 'Get in touch')}:</span>
                  <SocialRow socials={socials} k={{ fg: bandInk, muted: bandMuted }} look={opts.socialStyle} color={opts.socialColor} customColor={opts.socialCustomColor} filled={opts.socialFilled} size={opts.socialSize} />
                </div>
              )}
            </div>
          )}

          <div className="gx-ft-card">
            {fc.marquee
              ? <div className="gx-ft-marq" aria-label={fc.marquee}><div className="gx-ft-marq-track">{[0, 1, 2, 3].map(n => <span key={n} aria-hidden={n > 0}>{fc.marquee}</span>)}</div></div>
              : <div className="gx-ft-logo" style={{ justifyContent: fc.logoPos === 'left' ? 'flex-start' : fc.logoPos === 'right' ? 'flex-end' : 'center' }}>
                {logoUrl ? <img src={logoUrl} alt={store.name} style={{ width: fc.logoWidth, maxWidth: '100%' }} /> : <span><bdi>{store.name}</bdi></span>}
              </div>}
            <div className="gx-ft-grid">
              <div className="gx-ft-cols"><FooterColumns tokens={cardTokens} /></div>
              <div className="gx-ft-news" data-gv-dark><FooterNewsletterStrip tokens={darkTokens} maxWidth="100%" padX="0px" line="rgba(255,255,255,.18)" /></div>
            </div>
            <div className="gx-ft-bottom" style={{ borderTop: fc.border ? '1px solid #e5e5e5' : 'none' }}>
              <div className="gx-ft-locale"><GravityCountrySwitcher /><GravityLanguageSwitcher /></div>
              <p style={{ margin: 0 }}>
                {copyright ? expandCopyright(copyright) : tsNodes('pg.year_store_all_rights_reserved', '© {{year}} {{store}}. All rights reserved.', { store: <bdi>{store.name}</bdi> }, { year: new Date().getFullYear() })}
                <VerifiedBusinessBadge badges={store.badges} className="ms-2" />
              </p>
              {fc.payment && paymentIcons.length > 0 && <PaymentBadges icons={[...new Set(paymentIcons)]} tokens={{ fontFamily: t.fonts.body, color: cardInk, muted: cardMuted, fontSize: '12px' }} border="#e5e5e5" />}
              <nav aria-label={ts('pg.legal', 'Legal')} className="gx-ft-legal">
                {legal.map(p => <Link key={p._id} to={`/${handleOf(p)}`}>{p.title}</Link>)}
                <PoweredBySolvexo show={opts.showPoweredBy} text={opts.poweredByText} url={opts.poweredByUrl} />
              </nav>
            </div>
          </div>

        </div>
        <div className="gx-ft-mark" aria-hidden>{fc.bottomLogo ? <img src={fc.bottomLogo} alt="" style={{ width: '100%', maxWidth: 1600, display: 'block', margin: '0 auto' }} /> : <FitWordmark text={store.name} />}</div>
      </footer>
      {splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').below.length > 0 && <GravitySectionRenderer sections={splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').below} />}
    </>
  );
}
