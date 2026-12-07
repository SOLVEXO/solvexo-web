import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { SvcSectionRenderer } from '../sections';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { svcTheme as t } from '../theme.config';
import { useTemplateSections } from '../../core/pageHooks';

export function SvcNotFoundPage() {
  const { store } = useStorefront();
  const extra = useTemplateSections(store.storeId, 'page', 'not-found');
  useStorefrontSeo({ title: ts('notFound.title', 'Page not found'), noindex: true });
  return (
    <>
      <section className="grid place-items-center text-center" style={{ padding: `clamp(72px, 12vw, 160px) ${t.layout.containerPadX}` }}>
        <p className="m-0 rounded-full px-10 py-2 text-[clamp(64px,12vw,140px)] font-extrabold leading-none" style={{ fontFamily: t.fonts.display, background: t.colors.highlight, color: t.colors.highlightInk }}>404</p>
        <h1 className="sv-page-title m-0 mt-6">{ts('pg.this_page_has_gone_missing', 'This page has gone missing')}</h1>
        <p className="m-0 mb-8 mt-3 max-w-[460px] text-base" style={{ color: t.colors.inkMuted }}>{ts('pg.the_link_may_be_broken_or_the_page_may', "The link may be broken, or the page may have been moved. Let's get you back to shopping.")}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="sv-btn" style={{ background: t.colors.accent, color: t.colors.accentInk, borderRadius: t.buttonRadiusPx }}>{ts('pg.back_to_home', 'Back to home')}</Link>
          <Link to="/search" className="sv-btn" style={{ border: `1px solid ${t.colors.border}`, color: t.colors.ink, borderRadius: t.buttonRadiusPx }}>{ts('pg.browse_products', 'Browse products')}</Link>
        </div>
      </section>
      {extra.length > 0 && <SvcSectionRenderer sections={extra} />}
    </>
  );
}
