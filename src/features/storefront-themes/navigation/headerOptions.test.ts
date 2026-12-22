import { describe, it, expect } from 'vitest';
import { readHeaderOptions, headerPaint, headerLogoChoice, logoImageProps, logoDeliveryWidth, readFooterOptions, expandCopyright, footerLayoutBlocks, headerNavCss, footerColumnFlex, footerHeadingFontSize } from './headerOptions';
import { resolveStorefrontLink } from '@/features/storefront/StorefrontContext';
import type { StorefrontHeader, StorefrontFooter } from '@/api/services/storeTheme';

describe('readHeaderOptions', () => {
  it('reads a header saved before these settings existed as exactly the old look', () => {
    expect(readHeaderOptions(undefined, 'Journal')).toEqual({
      logoWidth: null, mobileLogoWidth: null, sticky: false, showSearch: true, showAccount: true, showWishlist: true,
      showShopMenu: true, shopLabel: 'Shop', includePagesInNav: true, showDefaultBlogLink: true, blogLabel: 'Journal',
      headerStyle: 'standard', navAlignment: 'left', logoPosition: 'left', menuPosition: 'beside', bgColor: null, textColor: null, transparentLogoUrl: null, logoTone: 'original', transparentLogoTone: 'original', paddingDelta: 0, showDivider: true,
      stickyMode: 'off', transparentOnHome: false, transparentOnAllPages: false, transparentTextColor: '#ffffff', navFontSize: 'md', navUppercase: false,
      navHoverStyle: 'none', searchStyle: 'icon', searchPosition: 'icons', iconsPosition: null, ctaPosition: null, cta: null, topBar: null,
      menuOverflow: 'more', showCart: true, iconSet: null, iconSize: 'md', iconStroke: 'regular', iconTooltips: true, iconLabels: 'none',
      iconTipStyle: 'theme', iconTipPosition: 'below', iconTips: {}, dropdownBg: 'theme', dropdownRadius: 'theme', dropdownShadow: 'theme', dropdownHover: 'theme',
    });
    // the old sticky switch still works
    expect(readHeaderOptions({ sticky: true }, 'Journal').stickyMode).toBe('always');
    // a stored doc that only has the old fields behaves the same
    expect(readHeaderOptions({ logoSource: 'store', blocks: [], menuId: null } as Partial<StorefrontHeader>, 'Stories').sticky).toBe(false);
  });

  it('keeps retailer choices, clamping logo widths and trimming labels', () => {
    const o = readHeaderOptions({
      logoWidth: 9999, mobileLogoWidth: 2, sticky: true, showSearch: false, showAccount: false, showWishlist: false,
      showShopMenu: false, shopMenuLabel: '  Store  ', includePagesInNav: false, showDefaultBlogLink: false, blogLinkLabel: ' News ',
      headerStyle: 'centered', navAlignment: 'right',
    }, 'Journal');
    expect(o).toMatchObject({
      logoWidth: 400, mobileLogoWidth: 24, sticky: true, showSearch: false, showAccount: false, showWishlist: false,
      showShopMenu: false, shopLabel: 'Store', includePagesInNav: false, showDefaultBlogLink: false, blogLabel: 'News',
      headerStyle: 'centered', navAlignment: 'right',
    });
  });

  it('ignores junk values instead of breaking the header', () => {
    const o = readHeaderOptions({ logoWidth: 'wide' as unknown as number, headerStyle: 'weird' as never, navAlignment: 'diagonal' as never, shopMenuLabel: '   ' }, 'Journal');
    expect(o.logoWidth).toBeNull();
    expect(o.headerStyle).toBe('standard');
    expect(o.navAlignment).toBe('left');
    expect(o.shopLabel).toBe('Shop');
  });
});

describe('header icon settings', () => {
  it('reads the seller icon choices and ignores junk', () => {
    expect(readHeaderOptions({ showCart: false, iconSet: 'maison-soft', iconSize: 'lg', iconStroke: 'thin', iconTooltips: false, iconLabels: 'below' }, 'J'))
      .toMatchObject({ showCart: false, iconSet: 'maison-soft', iconSize: 'lg', iconStroke: 'thin', iconTooltips: false, iconLabels: 'below' });
    expect(readHeaderOptions({ iconSet: 'Bad Id!', iconSize: 'huge' as never, iconStroke: 'x' as never, iconLabels: 'side' as never }, 'J'))
      .toMatchObject({ iconSet: null, iconSize: 'md', iconStroke: 'regular', iconLabels: 'none' });
  });
});

describe('logoImageProps', () => {
  it('keeps the theme\'s own 40px cap until a width is set', () => {
    expect(logoImageProps({ logoWidth: null, mobileLogoWidth: null })).toEqual({ className: 'h-10 w-auto max-w-[180px] object-contain' });
  });
  it('uses the retailer width on desktop and a separate (or capped) width on mobile, never distorting', () => {
    const both = logoImageProps({ logoWidth: 220, mobileLogoWidth: 90 });
    expect(both.style).toMatchObject({ '--logo-w': '220px', '--logo-w-m': '90px' });
    expect(both.className).toContain('h-auto');
    expect(logoImageProps({ logoWidth: 300, mobileLogoWidth: null }).style).toMatchObject({ '--logo-w': '300px', '--logo-w-m': '180px' });
    expect(logoImageProps({ logoWidth: 100, mobileLogoWidth: null }).style).toMatchObject({ '--logo-w-m': '100px' });
    expect(logoImageProps({ logoWidth: null, mobileLogoWidth: 80 }).style).toMatchObject({ '--logo-w': '180px', '--logo-w-m': '80px' });
  });
});

describe('readFooterOptions / expandCopyright', () => {
  it('defaults to the footer as it was before the settings existed', () => {
    expect(readFooterOptions(undefined, 'Stories')).toEqual({
      logoSource: 'none', logoUrl: null, logoWidth: 140, showNewsletter: true, newsletterHeading: null, newsletterText: null,
      showDefaultColumns: true, shopColumnHeading: 'Shop', accountColumnHeading: 'Account', blogLabel: 'Stories',
      bgColor: null, textColor: null, padding: { columns: 56, compact: 32 }, bgImageUrl: null, bgOverlay: 50, align: 'left',
      headingUppercase: true, socialStyle: null, socialColor: null, socialCustomColor: null, socialFilled: false, socialSize: null,
      newsletterTop: false, mobileAccordion: true, showPolicyLinks: true,
      showCurrency: false, showBackToTop: false, showPoweredBy: true, poweredByText: null, poweredByUrl: null,
      footerShape: null, wordmarkSource: 'none', wordmarkUrl: null, wordmarkWidth: 60, bottomLayout: 'classic',
      headingSize: null, headingSizeMobile: null, headingWeight: null, linkSize: null, linkGap: null, linkHover: 'fade',
      colGap: 40, rowGap: 40, justify: null, valign: null,
    });
  });
  it('reads the footer shape, the big bottom logo and the bottom bar layout', () => {
    const o = (f: Partial<StorefrontFooter>) => readFooterOptions(f, 'Journal');
    expect(o({ footerShape: 'full' }).footerShape).toBe('full');
    expect(o({ footerShape: 'round' as never }).footerShape).toBeNull();
    expect(o({ wordmarkSource: 'custom', wordmarkUrl: 'https://x.com/logo.png', wordmarkWidth: 80 })).toMatchObject({ wordmarkSource: 'custom', wordmarkUrl: 'https://x.com/logo.png', wordmarkWidth: 80 });
    expect(o({ wordmarkUrl: 'http://x.com/logo.png' }).wordmarkUrl).toBeNull();
    expect(o({ wordmarkWidth: 500 }).wordmarkWidth).toBe(100);
    expect(o({ wordmarkWidth: 2 }).wordmarkWidth).toBe(20);
    expect(o({ bottomLayout: 'stacked' }).bottomLayout).toBe('stacked');
    expect(o({ bottomLayout: 'weird' as never }).bottomLayout).toBe('classic');
  });
  it('reads the social icon colour and size, clamping the size to 24–72 px', () => {
    const o = (f: Partial<StorefrontFooter>) => readFooterOptions(f, 'Journal');
    expect(o({ socialColor: 'brand', socialSize: 56 })).toMatchObject({ socialColor: 'brand', socialSize: 56 });
    expect(o({ socialColor: 'custom', socialCustomColor: '#aa5500' })).toMatchObject({ socialColor: 'custom', socialCustomColor: '#aa5500' });
    expect(o({ socialSize: 500 }).socialSize).toBe(72);
    expect(o({ socialSize: 3 }).socialSize).toBe(24);
    expect(o({ socialColor: 'weird' as never, socialCustomColor: 'red' }).socialColor).toBeNull();
    expect(o({ socialCustomColor: 'red' }).socialCustomColor).toBeNull();
  });
  it('reads the premium footer settings and ignores unsafe images', () => {
    const o = readFooterOptions({ paddingY: 'spacious', bgImageUrl: 'http://x/y.png', bgOverlay: 200, align: 'center', socialStyle: 'square' } as Partial<StorefrontFooter>, 'Journal');
    expect(o).toMatchObject({ padding: { columns: 80, compact: 48 }, bgImageUrl: null, bgOverlay: 85, align: 'center', socialStyle: 'square' });
    expect(footerColumnFlex('half')).toBe('0 0 calc(50.000% - 20.00px)');
    expect(footerColumnFlex(undefined)).toBe('1 1 180px');
  });
  it('reads retailer choices', () => {
    const o = readFooterOptions({
      logoSource: 'custom', logoUrl: ' https://x/y.png ', logoWidth: 500, showNewsletter: false, newsletterHeading: 'Join us',
      showDefaultColumns: false, shopColumnHeading: 'Browse', accountColumnHeading: 'Me', blogLinkLabel: 'News',
    } as Partial<StorefrontFooter>, 'Journal');
    expect(o).toMatchObject({ logoSource: 'custom', logoUrl: 'https://x/y.png', logoWidth: 400, showNewsletter: false, newsletterHeading: 'Join us', showDefaultColumns: false, shopColumnHeading: 'Browse', accountColumnHeading: 'Me', blogLabel: 'News' });
  });
  it('turns an older footer into the same-looking block list, and keeps a block-layout footer as saved', () => {
    const legacy = footerLayoutBlocks({
      blocks: [
        { type: 'footer_contact', settings: { email: 'a@b.c' } },
        { type: 'footer_text', settings: { text: 'About us' } },
        { type: 'footer_column', settings: { heading: 'Help', links: [] } },
      ],
      newsletterHeading: 'Join',
    } as Partial<StorefrontFooter>);
    expect(legacy.map(b => b.type)).toEqual(['footer_brand', 'footer_column', 'footer_contact', 'footer_newsletter']);
    expect(legacy[0].settings.text).toBe('About us');
    expect(legacy[3].settings.heading).toBe('Join');
    expect(footerLayoutBlocks({ showNewsletter: false, blocks: [] } as Partial<StorefrontFooter>).map(b => b.type)).toEqual(['footer_brand']);
    const saved = [{ type: 'footer_newsletter', settings: {} }, { type: 'footer_column', settings: { heading: 'A', links: [] } }];
    expect(footerLayoutBlocks({ blockLayout: true, blocks: saved } as Partial<StorefrontFooter>)).toBe(saved);
  });
  it('reads the premium header settings and drops unsafe or empty ones', () => {
    const o = readHeaderOptions({
      headerStyle: 'split', stickyMode: 'scroll-up', transparentOnHome: true, ctaLabel: 'Sale', ctaLink: 'javascript:alert(1)',
      topBarEnabled: true, topBarText: '  Hi  ', navHoverStyle: 'pill',
    }, 'Journal');
    expect(o).toMatchObject({ headerStyle: 'split', stickyMode: 'scroll-up', transparentOnHome: true, cta: null, navHoverStyle: 'pill' });
    expect(o.topBar).toMatchObject({ text: 'Hi', phone: null });
    expect(readHeaderOptions({ ctaLabel: 'Sale', ctaLink: '/collections/sale' }, 'Journal').cta).toEqual({ label: 'Sale', link: '/collections/sale' });
    expect(readHeaderOptions({ topBarEnabled: true }, 'Journal').topBar).toBeNull();
  });
  it('builds scoped menu CSS only for the chosen options', () => {
    expect(headerNavCss('x', { navFontSize: 'md', navUppercase: false, navHoverStyle: 'none' })).toBe('');
    expect(headerNavCss('x', { navFontSize: 'lg', navUppercase: true, navHoverStyle: 'underline' })).toContain('[data-sx-header="x"] nav a{font-size:16px!important}');
  });
  it('reads header colours and spacing, ignoring junk', () => {
    expect(readHeaderOptions({ bgColor: '#112233', textColor: 'red', paddingY: 'spacious', showDivider: false }, 'Journal'))
      .toMatchObject({ bgColor: '#112233', textColor: null, paddingDelta: 10, showDivider: false });
  });
  it('expands {year} in the copyright text', () => {
    expect(expandCopyright('© {year} Acme. {YEAR}', new Date('2031-05-01'))).toBe('© 2031 Acme. 2031');
    expect(expandCopyright('No token')).toBe('No token');
  });
});

describe('resolveStorefrontLink — new link types', () => {
  it('resolves cart, account, email and phone', () => {
    expect(resolveStorefrontLink({ linkType: 'cart' })).toEqual({ to: '/cart' });
    expect(resolveStorefrontLink({ linkType: 'account' })).toEqual({ to: '/account' });
    expect(resolveStorefrontLink({ linkType: 'email', url: 'hi@shop.com' })).toEqual({ href: 'mailto:hi@shop.com' });
    expect(resolveStorefrontLink({ linkType: 'phone', url: '+92 300-123 4567' })).toEqual({ href: 'tel:+923001234567' });
  });
  it('carries newTab and leaves the old types untouched', () => {
    expect(resolveStorefrontLink({ linkType: 'external', url: 'https://a.b', newTab: true })).toEqual({ href: 'https://a.b', newTab: true });
    expect(resolveStorefrontLink({ linkType: 'page', pageSlug: 'about' })).toEqual({ to: '/about' });
    expect(resolveStorefrontLink({ linkType: 'home' })).toEqual({ to: '/' });
  });
});

describe('logoDeliveryWidth', () => {
  it('default logo box (180 px) is delivered at 540 px', () => {
    expect(logoDeliveryWidth({ logoWidth: null, mobileLogoWidth: null })).toBe(540);
  });
  it('follows the width the seller chose, and is capped', () => {
    expect(logoDeliveryWidth({ logoWidth: 100, mobileLogoWidth: null })).toBe(300);
    expect(logoDeliveryWidth({ logoWidth: 400, mobileLogoWidth: null })).toBe(1200);
    expect(logoDeliveryWidth({ logoWidth: 40, mobileLogoWidth: 40 })).toBe(240);
  });
});

describe('header paint and logo choice (same in every theme)', () => {
  const base = { bgColor: null, textColor: null, transparentTextColor: '#ffffff' };
  it('see-through header: no background, the over-the-banner text colour', () => {
    expect(headerPaint(base, { bg: '#fff', ink: '#111' }, true)).toEqual({ bg: 'transparent', fg: '#ffffff' });
  });
  it('solid header: seller colours win, then the theme', () => {
    expect(headerPaint(base, { bg: '#fff', ink: '#111' }, false)).toEqual({ bg: '#fff', fg: '#111' });
    expect(headerPaint({ ...base, bgColor: '#112233', textColor: '#ff0000' }, { bg: '#fff', ink: '#111' }, false)).toEqual({ bg: '#112233', fg: '#ff0000' });
  });
  it('a seller background with no text colour gets a readable text colour', () => {
    expect(headerPaint({ ...base, bgColor: '#0b1b3a' }, { bg: '#fff', ink: '#111' }, false).fg).toBe('#ffffff');
    expect(headerPaint({ ...base, bgColor: '#f5f5f5' }, { bg: '#fff', ink: '#111' }, false).fg).toBe('#161412');
  });
  it('logo: own picture and colour per state, falls back to the normal logo', () => {
    const o = { transparentLogoUrl: 'https://x/white.png', logoTone: 'dark' as const, transparentLogoTone: 'original' as const };
    expect(headerLogoChoice(null, 'https://x/store.png', o, true)).toEqual({ raw: 'https://x/white.png', filter: undefined });
    expect(headerLogoChoice(null, 'https://x/store.png', o, false)).toEqual({ raw: 'https://x/store.png', filter: 'brightness(0)' });
    expect(headerLogoChoice(null, 'https://x/store.png', { ...o, transparentLogoUrl: null, transparentLogoTone: 'light' }, true)).toEqual({ raw: 'https://x/store.png', filter: 'brightness(0) invert(1)' });
  });
});

describe('footerHeadingFontSize', () => {
  it('is empty when the seller set nothing', () => {
    expect(footerHeadingFontSize(null, null)).toBeNull();
  });
  it('keeps the old responsive clamp when only the desktop size is set', () => {
    expect(footerHeadingFontSize(32, null)).toBe('clamp(26px, calc(25.6px + 0.35vw), 32px)');
  });
  it('glides between the phone and desktop size when both are set', () => {
    expect(footerHeadingFontSize(24, 14)).toBe('clamp(14px, calc(14px + 10 * (100vw - 375px) / 649), 24px)');
  });
  it('works when the phone size is larger than the desktop one', () => {
    expect(footerHeadingFontSize(14, 20)).toBe('clamp(14px, calc(20px + -6 * (100vw - 375px) / 649), 20px)');
  });
});
