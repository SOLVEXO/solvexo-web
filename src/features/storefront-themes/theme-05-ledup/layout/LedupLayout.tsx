import { useEffect, type ReactNode } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { baseTypographyCss, baseTheme } from '../theme.base';
import { pageBackgroundCss, cardBorderCss } from '../../pageBackground';
import { PageBgLayer } from '../../PageBgLayer';
import { LedupNavbar } from '../components/LedupNavbar';
import { LedupAnnouncementBar } from '../components/LedupAnnouncementBar';
import { LedupFooter } from '../components/LedupFooter';
import { LedupCartProvider } from '../components/LedupCart';
import { LedupPreloader } from '../components/LedupPreloader';
import { LedupToaster } from '../components/LedupToaster';
import { ledupTheme as t, applyMerchantThemeOverrides } from '../theme.config';
import { SkipToContent } from '../../core/SkipToContent';
import { ledupCssVars } from '../ui/ledupStyle';
import '../ledup.css';
import { ledupCssVars as txCssVars } from '../ui/ledupStylePort';
import '../ledup-base.css';
import '../ledup-signature.css';

export function LedupLayout({ children }: { children: ReactNode }) {
  const { store, theme } = useStorefront();
  applyMerchantThemeOverrides(theme?.theme ?? null);

  const vars = ledupCssVars();
  // Panels that render outside this wrapper (cookie banner, sign-in pop-up, password page) read the same colours from the page root.
  useEffect(() => {
    const root = document.documentElement;
    const keys = Object.keys(vars);
    for (const k of keys) root.style.setProperty(k, String((vars as Record<string, unknown>)[k]));
    return () => { for (const k of keys) root.style.removeProperty(k); };
  });

  return (
    <LedupCartProvider>
      <div
        className="ld-root lb-root flex min-h-screen flex-col"
        style={{
          ...ledupCssVars(),
          ...txCssVars(),
          ...pageBackgroundCss(t.colors.bg, baseTheme.pageBg),
          color: t.colors.ink,
          fontFamily: t.fonts.body,
        }}
      >
        <SkipToContent background={t.colors.ink} color={t.colors.bg} radius={t.buttonRadiusPx} />
        <PageBgLayer bg={t.colors.bg} p={baseTheme.pageBg} />
        <style>{baseTypographyCss('main')}{cardBorderCss('.ld-product-card', baseTheme.cardBorder, t.colors.border)}</style>
        <LedupPreloader />
        {store.announcementBar?.message && store.announcementBar.placement === 'above' && <LedupAnnouncementBar {...store.announcementBar} storeId={store.storeId} />}
        <LedupNavbar />
        {store.announcementBar?.message && store.announcementBar.placement !== 'above' && <div className="ld-annbelow"><LedupAnnouncementBar {...store.announcementBar} storeId={store.storeId} /></div>}
        <main id="main-content" tabIndex={-1} className="min-h-[100svh] flex-1 w-full">{children}</main>
        <LedupFooter />
      </div>
      <LedupToaster />
    </LedupCartProvider>
  );
}
