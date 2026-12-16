/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { useContext } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { CollectionScopeContext } from './collectionScope';
import { FreshcartProductBrowser } from '../components/FreshcartProductBrowser';
import { FreshcartSectionShell } from './freshcartSectionsPort';
import { registerFreshcartSection } from './freshcartSectionRegistry';
import { showEyebrow } from '../../sectionCopy';
import { Eyebrow } from '../../Eyebrow';

/** The collection page's product list: the seller's collection template holds this section, Tech draws it with the filter sidebar. */
function CollectionGrid({ settings: s, colors }: { settings: Record<string, any>; colors: Parameters<typeof FreshcartSectionShell>[0]['colors'] }) {
  const { previewCollectionId } = useStorefront();
  const scope = useContext(CollectionScopeContext);
  const collectionId = scope?.collectionId ?? previewCollectionId ?? undefined;
  return (
    <FreshcartSectionShell colors={colors}>
      <FreshcartProductBrowser collectionId={collectionId} onProducts={scope?.onProducts} syncUrl={!!scope} defaultSort={s.defaultSort} showFilters={s.showFilters !== false} />
    </FreshcartSectionShell>
  );
}
registerFreshcartSection('category_product_grid', (section, _b, colors) => {
  const s = section.settings as Record<string, any>;
  return (
    <FreshcartSectionShell colors={colors}>
      <FreshcartProductBrowser defaultSort={s.defaultSort} columns={s.columns} showFilters={s.showFilters !== false} />
    </FreshcartSectionShell>
  );
});
registerFreshcartSection('collection_product_grid', (section, _b, colors) => <CollectionGrid settings={section.settings} colors={colors} />);

registerFreshcartSection('product_catalog', (section, _b, colors) => {
  const s = section.settings as Record<string, any>;
  const eyebrow = showEyebrow(s) && typeof s.eyebrow === 'string' && s.eyebrow.trim() ? s.eyebrow : '';
  return (
    <FreshcartSectionShell colors={colors}>
      <div id="shop">
        <FreshcartProductBrowser heading={s.heading || eyebrow ? (
          <div className="mb-5">
            {eyebrow && <Eyebrow className="m-0 mb-2 text-sm font-medium" style={{ color: colors.inkMuted }}>{eyebrow}</Eyebrow>}
            {s.heading && <h2 className="m-0 text-[clamp(20px,2.4vw,26px)] font-semibold">{s.heading}</h2>}
          </div>
        ) : undefined} categoryId={s.categoryId || undefined} collectionId={s.collectionId || undefined} defaultSort={s.defaultSort} showFilters={s.showFilters !== false} />
      </div>
    </FreshcartSectionShell>
  );
});
