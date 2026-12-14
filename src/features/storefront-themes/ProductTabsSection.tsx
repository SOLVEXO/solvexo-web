/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON; the theme shell takes its own palette type */
import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import type { Block, Section } from '@/api/services/storefrontTypes';
import type { PublicStoreProduct, PublicStoreProductsParams } from '@/api/services/store';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { columnCount, sectionGridColumnsClass } from '@/features/storefront/browse/gridLayout';
import { ts } from '@/utils/tStatic';
import { useLoad } from './core/pageHooks';
import { featuredProductsQuery } from './core/sectionProductQuery';
import { eyebrowText } from './sectionCopy';
import { PreviewBlock } from './previewInspector';

export interface TabsColors { ink: string; inkMuted: string; border: string; bg: string; bgAlt: string; accent: string; accentInk?: string }

/** The theme's own section frame (heading + spacing) and product card: this component only adds the tab bar and the loading. */
interface Props {
  section: Section;
  blocks: Block[];
  colors: TabsColors;
  Shell: ComponentType<{ colors: any; heading?: string; eyebrow?: string; children: ReactNode }>;
  renderCard: (product: PublicStoreProduct, currency: string) => ReactNode;
  fonts?: { body?: string };
}

function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** One tab's products. Mounted per tab so each loads only when first opened. */
function TabPanel({ query, columns, colors, renderCard }: { query: PublicStoreProductsParams; columns: unknown; colors: TabsColors; renderCard: Props['renderCard'] }) {
  const { store } = useStorefront();
  const { currency } = useCurrencyPreference();
  const key = JSON.stringify(query);
  const { data: items, error, retry } = useLoad(
    () => apiGetPublicStoreProducts(store.storeId, JSON.parse(key) as PublicStoreProductsParams).then(r => r.data?.products ?? []),
    [store.storeId, key],
    `products:${store.storeId}:${key}`,
  );
  const cols = sectionGridColumnsClass(columnCount(columns, 4));
  if (error) {
    return (
      <p className="m-0 text-sm" role="alert" style={{ color: colors.inkMuted }}>
        {ts('pg.we_couldn_t_load_these_products', 'We couldn\'t load these products.')}{' '}
        <button type="button" onClick={retry} className="cursor-pointer border-0 bg-transparent p-0 underline" style={{ color: colors.ink }}>{ts('checkout.tryAgain', 'Try again')}</button>
      </p>
    );
  }
  if (items === null) {
    return (
      <div className={`grid gap-6 ${cols}`} aria-busy="true">
        {Array.from({ length: columnCount(columns, 4) }).map((_, i) => <div key={i} className="animate-pulse" style={{ aspectRatio: '3 / 4', background: colors.bgAlt, borderRadius: 12 }} />)}
      </div>
    );
  }
  if (items.length === 0) return <p className="m-0 text-sm" style={{ color: colors.inkMuted }}>{ts('pg.no_products_here_yet', 'No products here yet.')}</p>;
  return <div className={`grid gap-6 ${cols}`}>{items.map(p => renderCard(p, currency))}</div>;
}

/** "Product tabs": a row of tabs, each one showing a collection / category / best sellers / hand-picked products.
 *  Shared by every theme: the theme passes its own section frame and product card, so it looks native everywhere. */
export function ProductTabsSection({ section, blocks, colors, Shell, renderCard, fonts }: Props) {
  const s = section.settings as Record<string, any>;
  const tabs = useMemo(() => blocks.filter(b => b.type === 'collection_column' && b.enabled !== false), [blocks]);
  const [active, setActive] = useState(0);
  if (tabs.length === 0) return null;
  const current = tabs[Math.min(active, tabs.length - 1)];
  const underline = s.tabStyle === 'underline';
  const accentInk = colors.accentInk ?? (luminance(colors.accent) < 0.5 ? '#FFFFFF' : '#09090B');
  const query = featuredProductsQuery({ ...(current.settings ?? {}), limit: (current.settings as any)?.limit ?? s.limit }, 8);

  const bar = (
    <div role="tablist" aria-label={s.heading || ts('pg.product_tabs', 'Product tabs')} className="flex flex-wrap items-center gap-2"
      style={{ justifyContent: s.tabAlign === 'center' ? 'center' : s.tabAlign === 'right' ? 'flex-end' : 'flex-start', marginBottom: 28, ...(underline ? { borderBottom: `1px solid ${colors.border}`, gap: 24 } : {}) }}>
      {tabs.map((b, i) => {
        const on = i === Math.min(active, tabs.length - 1);
        const label = String((b.settings as any)?.heading ?? '').trim() || `${ts('pg.tab', 'Tab')} ${i + 1}`;
        return (
          <PreviewBlock key={String(b._id ?? i)} blockId={String(b._id ?? i)}>
            <button type="button" role="tab" aria-selected={on} onClick={() => setActive(i)}
              style={{
                cursor: 'pointer', fontFamily: fonts?.body, fontSize: 15, fontWeight: 600, border: 0, transition: 'background-color .2s, color .2s',
                ...(underline
                  ? { background: 'transparent', color: on ? colors.ink : colors.inkMuted, padding: '10px 2px', marginBottom: -1, borderBottom: `2px solid ${on ? colors.accent : 'transparent'}` }
                  : { borderRadius: 999, padding: '10px 18px', background: on ? colors.accent : colors.bgAlt, color: on ? accentInk : colors.ink }),
              }}>
              {label}
            </button>
          </PreviewBlock>
        );
      })}
    </div>
  );

  return (
    <Shell colors={colors} heading={s.heading} eyebrow={eyebrowText(s)}>
      {bar}
      <div role="tabpanel">
        <TabPanel key={String(current._id ?? active)} query={query} columns={s.columns} colors={colors} renderCard={renderCard} />
      </div>
    </Shell>
  );
}
