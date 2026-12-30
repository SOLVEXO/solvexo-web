import { lazy, Suspense, type ComponentType } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import { ErrorBoundary } from '@/components/comman/ErrorBoundary';
import { CartProvider } from '@/contexts/CartContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { usePageTemplateSections } from '@/features/storefront-themes/usePageTemplateSections';

type Renderer = ComponentType<{ sections: Section[] }>;

const RENDERERS: Record<string, Renderer> = {
  'theme-03-fashion': lazy(() => import('@/features/storefront-themes/theme-03-fashion/sections').then(m => ({ default: m.FashionSectionRenderer }))),
  'theme-04-tech': lazy(() => import('@/features/storefront-themes/theme-04-tech/sections').then(m => ({ default: m.TechSectionRenderer }))),
  'theme-05-ledup': lazy(() => import('@/features/storefront-themes/theme-05-ledup/sections').then(m => ({ default: m.LedupSectionRenderer }))),
  'theme-06-freshcart': lazy(() => import('@/features/storefront-themes/theme-06-freshcart/sections').then(m => ({ default: m.FreshcartSectionRenderer }))),
  'theme-07-gravity': lazy(() => import('@/features/storefront-themes/theme-07-gravity/sections').then(m => ({ default: m.GravitySectionRenderer }))),
  'theme-08-service': lazy(() => import('@/features/storefront-themes/theme-08-service/sections').then(m => ({ default: m.SvcSectionRenderer }))),
};

/** What the seller added to "Password page" in Customize, shown under the theme's password card. */
export function GatePageSections({ storeId, themeId }: { storeId: string; themeId: string }) {
  const sections = usePageTemplateSections(storeId, 'password');
  if (sections.length === 0) return null;
  const Render = RENDERERS[themeId] ?? RENDERERS['theme-03-fashion'];
  // A section that cannot draw on a locked store is left out; the password form above must never break.
  return (
    <ErrorBoundary fallback={() => null}>
      <CartProvider storeId={storeId}>
        <WishlistProvider storeId={storeId}>
          <Suspense fallback={null}><Render sections={sections} /></Suspense>
        </WishlistProvider>
      </CartProvider>
    </ErrorBoundary>
  );
}
