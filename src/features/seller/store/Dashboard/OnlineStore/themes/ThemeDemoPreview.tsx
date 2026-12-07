import { useState, useEffect } from 'react';
import '@/features/storefront-themes/editorThemes';
import { useParams } from 'react-router-dom';
import { StorefrontProvider, resolveStorefrontCfg, resolveStorefrontLink, type StorefrontContextValue } from '@/features/storefront/StorefrontContext';
import type { PublicStoreData } from '@/api/services/store';
import { getThemeDemoPreview, type ThemeDemoPreviewData } from '@/features/storefront-themes/themeDemoPreview';
import { getThemePreviewComponents } from '@/features/storefront-themes/themePreviewComponents';
import { DEFAULT_THEME_ID } from '@/features/storefront-themes/registry';
import { fashionTheme } from '@/features/storefront-themes/theme-03-fashion/theme.config';
import type { StorefrontColors } from '@/api/services/storeTheme';
import '@/features/storefront-themes/theme-03-fashion/fashion.css';
import { DemoCollectionPage, DemoProductPage, DemoCartPage, DemoBlogPage, DemoFaqPage } from '../../../../../storefront-themes/theme-03-fashion/demo/FashionDemoPages';
import { installDemoMock, uninstallDemoMock } from '../../../../../storefront-themes/theme-03-fashion/demo/demoApiInterceptor';

function applyDemoColors(themeId: string, colors: Partial<StorefrontColors> | null | undefined) {
  getThemePreviewComponents(themeId, DEFAULT_THEME_ID).applyMerchantThemeOverrides(colors ?? null);
}

function buildDemoContextValue(demoStore: ThemeDemoPreviewData['demoStore']): StorefrontContextValue {
  const demoStoreData: PublicStoreData = {
    storeId: 'demo', sellerId: 'demo', name: demoStore.name, slug: 'demo',
    logo: null, description: demoStore.description, tagline: demoStore.tagline,
    contactEmail: null, contactPhone: null, categoryId: null, followersCount: 0, averageRating: 0, reviewCount: 0,
    builderConfig: null, baseCurrency: 'USD', enabledCurrencies: null, sellerType: null, badges: [], createdAt: new Date().toISOString(),
    announcementBar: null, privacyMode: 'public', faviconUrl: null,
    cookieBannerEnabled: false, cookieBannerMessage: null, cookieBannerPosition: 'bottom_bar', cookieBannerColorMode: 'dark', showDoNotSellLink: false, guestCheckoutEnabled: false,
    primaryDomain: null, canonicalHost: null,
  };
  return {
    store: demoStoreData,
    theme: null,
    cfg: resolveStorefrontCfg(null),
    resolveLink: resolveStorefrontLink,
  };
}

const PAGES = [
  { key: 'home', label: 'Home' },
  { key: 'collection', label: 'Collection' },
  { key: 'product', label: 'Product' },
  { key: 'cart', label: 'Cart' },
  { key: 'blog', label: 'Blog' },
  { key: 'faq', label: 'FAQ' },
];

export function ThemeDemoPreview() {
  const { themeId = '' } = useParams<{ themeId: string }>();
  const preview = getThemeDemoPreview(themeId);

  useEffect(() => {
    installDemoMock();
    return () => uninstallDemoMock();
  }, []);

  if (!preview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F5] px-6 text-center">
        <p className="text-[14px] text-slate">This theme doesn't have a preview available.</p>
      </div>
    );
  }

  applyDemoColors(themeId, null);
  const { demoStore, demoSections, SectionRenderer, Chrome } = preview;
  const contextValue = buildDemoContextValue(demoStore);

  const [page, setPage] = useState('home');

  const pageNav = (
    <div style={{ position: 'sticky', top: 0, zIndex: 50, background: fashionTheme.colors.bg, borderBottom: `1px solid ${fashionTheme.colors.border}`, padding: '8px 16px', display: 'flex', gap: 8, overflowX: 'auto' }}>
      {PAGES.map(p => (
        <button key={p.key} onClick={() => setPage(p.key)} style={{
          padding: '6px 14px', borderRadius: fashionTheme.buttonRadiusPx, border: `1px solid ${fashionTheme.colors.border}`,
          background: page === p.key ? fashionTheme.colors.accent : fashionTheme.colors.bg, color: page === p.key ? fashionTheme.colors.accentInk : fashionTheme.colors.ink,
          fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: fashionTheme.fonts.body,
        }}>
          {p.label}
        </button>
      ))}
    </div>
  );

  const renderPage = () => {
    switch (page) {
      case 'home':
        return Chrome ? <Chrome><SectionRenderer sections={demoSections} /></Chrome> : <SectionRenderer sections={demoSections} />;
      case 'collection':
        return <DemoCollectionPage />;
      case 'product':
        return <DemoProductPage />;
      case 'cart':
        return <DemoCartPage />;
      case 'blog':
        return <DemoBlogPage />;
      case 'faq':
        return <DemoFaqPage />;
      default:
        return null;
    }
  };

  return (
    <StorefrontProvider value={contextValue}>
      <div style={{ background: fashionTheme.colors.bg, minHeight: '100vh' }}>
        {pageNav}
        {renderPage()}
      </div>
    </StorefrontProvider>
  );
}

export function ThemeThumbnail({ themeId, className, colors }: {
  themeId: string;
  className?: string;
  colors?: Partial<StorefrontColors> | null;
}) {
  const preview = getThemeDemoPreview(themeId);

  if (!preview) {
    return <div className={className} style={{ aspectRatio: '4 / 3', background: '#F1EDE5' }} />;
  }
  applyDemoColors(themeId, colors);

  const { demoStore, demoSections, SectionRenderer, theme: t, Chrome } = preview;
  const contextValue = buildDemoContextValue(demoStore);

  return (
    <div className={className} style={{ position: 'relative', overflow: 'hidden', aspectRatio: '4 / 3', background: t.colors.bg }}>
      <StorefrontProvider value={contextValue}>
        <div
          aria-hidden="true"
          style={{
            width: '400%',
            transform: 'scale(0.25)',
            transformOrigin: 'top left',
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none',
          }}
        >
          {Chrome ? <Chrome><SectionRenderer sections={demoSections} /></Chrome> : <SectionRenderer sections={demoSections} />}
        </div>
      </StorefrontProvider>
    </div>
  );
}