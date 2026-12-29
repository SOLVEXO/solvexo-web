import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { GravityBackToTop } from '../components/GravityBackToTop';
import { GravityAgeGate } from '../components/GravityAgeGate';
import { GravityPromoPopup } from '../components/GravityPromoPopup';
import { gravityCfg, gravitySettingsCss } from '../gravitySettings';
import { GravityPageBanner, hasPageBanner } from '../components/GravityPageBanner';
import { GravityPageTitleProvider } from '../ui/gravityPageTitle';
import { baseTypographyCss, baseTheme } from '../theme.base';
import { pageBackgroundCss, cardBorderCss } from '../../pageBackground';
import { PageBgLayer } from '../../PageBgLayer';
import { GravityNavbar } from '../components/GravityNavbar';
import { GravityFooter } from '../components/GravityFooter';
import { GravityCartProvider } from '../components/GravityCart';
import { GravityToaster } from '../components/GravityToaster';
import { gravityTheme as t, applyMerchantThemeOverrides } from '../theme.config';
import { SkipToContent } from '../../core/SkipToContent';
import { gravityCssVars } from '../ui/gravityStyle';
import '../gravity.css';
import { gravityCssVars as txCssVars } from '../ui/gravityStylePort';
import '../gravity-base.css';
import '../gravity-signature.css';

export function GravityLayout({ children }: { children: ReactNode }) {
  const { theme } = useStorefront();
  const { pathname } = useLocation();
  const isHome = pathname === '/' || pathname === '';
  const banner = hasPageBanner(pathname);
  applyMerchantThemeOverrides(theme?.theme ?? null);

  const vars = gravityCssVars();
  // Panels that render outside this wrapper (cookie banner, sign-in pop-up, password page) read the same colours from the page root.
  useEffect(() => {
    const root = document.documentElement;
    const keys = Object.keys(vars);
    for (const k of keys) root.style.setProperty(k, String((vars as Record<string, unknown>)[k]));
    return () => { for (const k of keys) root.style.removeProperty(k); };
  });

  return (
    <GravityCartProvider>
      <div
        className="gv-root lb-root flex min-h-screen flex-col"
        style={{
          ...gravityCssVars(),
          ...txCssVars(),
          ...pageBackgroundCss(t.colors.bg, baseTheme.pageBg),
          color: t.colors.ink,
          fontFamily: t.fonts.body,
        }}
      >
        <SkipToContent background={t.colors.ink} color={t.colors.bg} radius={t.buttonRadiusPx} />
        <PageBgLayer bg={t.colors.bg} p={baseTheme.pageBg} />
        <style>{gravitySettingsCss(gravityCfg)}{baseTypographyCss('main')}{cardBorderCss('.gv-product-card', baseTheme.cardBorder, t.colors.border)}</style>
        <GravityPageTitleProvider>
          <GravityNavbar />
          <GravityPageBanner />
          {/* The header floats over the page: the home page starts with its hero and inner pages with the banner; checkout and the password page need room for the bar. */}
          <main id="main-content" tabIndex={-1} className={isHome ? 'min-h-[100svh] w-full flex-1' : `min-h-[100svh] mx-auto w-full max-w-[1720px] flex-1 [--gx-box-padx:0px] px-[50px] pb-16 max-[1299px]:px-[30px] max-[640px]:px-[15px] ${banner ? 'pt-10' : 'pt-[140px]'}`}>{children}</main>
        </GravityPageTitleProvider>
        <GravityFooter />
      </div>
      <GravityBackToTop />
      <GravityAgeGate />
      <GravityPromoPopup />
      <GravityToaster />
    </GravityCartProvider>
  );
}
