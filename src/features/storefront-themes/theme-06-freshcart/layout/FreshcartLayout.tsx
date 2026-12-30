import { useEffect, type ReactNode } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { baseTypographyCss, baseTheme } from '../theme.base';
import { pageBackgroundCss, cardBorderCss } from '../../pageBackground';
import { PageBgLayer } from '../../PageBgLayer';
import { FreshcartNavbar } from '../components/FreshcartNavbar';
import { FreshcartAnnouncementBar } from '../components/FreshcartAnnouncementBar';
import { FreshcartFooter } from '../components/FreshcartFooter';
import { FreshcartCartProvider } from '../components/FreshcartCart';
import { FreshcartPreloader } from '../components/FreshcartPreloader';
import { FreshcartToaster } from '../components/FreshcartToaster';
import { freshcartTheme as t, applyMerchantThemeOverrides } from '../theme.config';
import { SkipToContent } from '../../core/SkipToContent';
import { freshcartCssVars } from '../ui/freshcartStyle';
import '../freshcart.css';
import '../freshcart-base.css';

export function FreshcartLayout({ children }: { children: ReactNode }) {
  const { store, theme } = useStorefront();
  applyMerchantThemeOverrides(theme?.theme ?? null);

  const vars = freshcartCssVars();
  // Panels that render outside this wrapper (cookie banner, sign-in pop-up, password page) read the same colours from the page root.
  useEffect(() => {
    const root = document.documentElement;
    const keys = Object.keys(vars);
    for (const k of keys) root.style.setProperty(k, String((vars as Record<string, unknown>)[k]));
    return () => { for (const k of keys) root.style.removeProperty(k); };
  });

  return (
    <FreshcartCartProvider>
      <div
        className="fc-root lb-root flex min-h-screen flex-col"
        style={{
          ...freshcartCssVars(),
          ...pageBackgroundCss(t.colors.bg, baseTheme.pageBg),
          color: t.colors.ink,
          fontFamily: t.fonts.body,
        }}
      >
        <SkipToContent background={t.colors.ink} color={t.colors.bg} radius={t.buttonRadiusPx} />
        <PageBgLayer bg={t.colors.bg} p={baseTheme.pageBg} />
        <style>{baseTypographyCss('main')}{cardBorderCss('.fc-product-card', baseTheme.cardBorder, t.colors.border)}</style>
        <FreshcartPreloader />
        {store.announcementBar?.message && store.announcementBar.placement === 'above' && <FreshcartAnnouncementBar {...store.announcementBar} storeId={store.storeId} />}
        <FreshcartNavbar />
        {store.announcementBar?.message && store.announcementBar.placement !== 'above' && <FreshcartAnnouncementBar {...store.announcementBar} storeId={store.storeId} />}
        <main id="main-content" tabIndex={-1} className="min-h-[100svh] mx-auto my-8 w-full max-w-screen-xl flex-1">{children}</main>
        <FreshcartFooter />
      </div>
      <FreshcartToaster />
    </FreshcartCartProvider>
  );
}
