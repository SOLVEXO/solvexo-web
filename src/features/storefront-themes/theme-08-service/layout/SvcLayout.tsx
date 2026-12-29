import type { ReactNode } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { baseTypographyCss, baseTheme } from '../theme.base';
import { pageBackgroundCss, cardBorderCss } from '../../pageBackground';
import { PageBgLayer } from '../../PageBgLayer';
import { SvcToaster } from '../components/SvcToaster';
import { SvcAnnouncementBar } from '../components/SvcAnnouncementBar';
import { SvcCartProvider } from '../components/SvcCart';
import { SvcNavbar } from '../components/SvcNavbar';
import { SvcFooter } from '../components/SvcFooter';
import { SvcCompareBar } from '../components/SvcCompare';
import { svcTheme as t, applyMerchantThemeOverrides } from '../theme.config';
import { SkipToContent } from '../../core/SkipToContent';
import { svcCssVars } from '../ui/svcStyle';
import '../svc.css';

/** Root chrome for stores on the Svc Store theme: top bar, header, page, footer, mini cart, toasts. */
export function SvcLayout({ children }: { children: ReactNode }) {
  const { store, theme } = useStorefront();
  // Published merchant customization (never the unsaved draft) goes into the theme singleton before children read it.
  applyMerchantThemeOverrides(theme?.theme ?? null);
  const bar = store.announcementBar;
  const above = bar?.placement === 'above';
  const announcement = bar?.message ? <SvcAnnouncementBar {...bar} storeId={store.storeId} /> : null;
  return (
    <SvcCartProvider>
      <div className="sv-root flex min-h-screen flex-col" style={{ ...svcCssVars(), ...pageBackgroundCss(t.colors.bg, baseTheme.pageBg), color: t.colors.ink, fontFamily: t.fonts.body }}>
        <SkipToContent background={t.colors.ink} color={t.colors.bg} radius={t.buttonRadiusPx} />
        <PageBgLayer bg={t.colors.bg} p={baseTheme.pageBg} />
        <style>{baseTypographyCss('main')}{cardBorderCss('.sv-card', baseTheme.cardBorder, t.colors.border)}</style>
        {above && announcement}
        <SvcNavbar />
        {!above && announcement}
        <main id="main-content" tabIndex={-1} className="min-h-[100svh] flex-1">{children}</main>
        <SvcFooter />
        {t.compare && <SvcCompareBar />}
      </div>
      <SvcToaster />
    </SvcCartProvider>
  );
}
