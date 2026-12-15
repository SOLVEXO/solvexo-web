import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import type { StoreThemeData } from '@/api/services/storeTheme';
import { ThemeLivePreview } from '../themes/ThemeLivePreview';

/** The width the section is drawn at (a normal laptop screen); the card scales it down to fit. */
const VIRTUAL_WIDTH = 1280;
/** Only the top of a tall section is shown in a card: the full thing is seen after adding. */
const VIRTUAL_HEIGHT = 560;

/** Soft stand-in photo, used only inside previews (never saved to the store). */
const SAMPLE_PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8c7b2"/><stop offset="1" stop-color="#8d7b66"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="560" cy="190" r="70" fill="#ffffff55"/><path d="M0 600 L260 330 L430 480 L560 380 L800 600Z" fill="#ffffff33"/></svg>')}`;
const fillPhotos = (settings: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, /(image|photo|picture)(url)?$/i.test(k) && (v === '' || v == null) ? SAMPLE_PHOTO : v]));

/** Sections whose items are picture tiles: an item with no photo yet still shows a sample one in the preview. */
const PICTURE_SECTIONS = new Set(['collection_list', 'gallery_grid', 'image_mosaic', 'collage', 'logo_list', 'team_grid', 'multirow', 'image_with_text', 'promo_cards', 'featured_category_grid', 'hero', 'theme_section']);

/** Settings a preview needs so the section is not blank (nothing here is saved to the store). */
function withPreviewDefaults(type: string, settings: Record<string, unknown>): Record<string, unknown> {
  if (type === 'featured_product' && !(Array.isArray(settings.productIds) && settings.productIds.length)) return { ...settings, productIds: ['sample-0'] };
  if (type === 'featured_products' && settings.sideBannerOn && !settings.sideBannerImage) return { ...settings, sideBannerImage: SAMPLE_PHOTO };
  return settings;
}

export interface PreviewSectionInput { type: Section['type']; settings: Record<string, unknown>; blocks: { type: string; settings: Record<string, unknown> }[] }

/** The store theme's own section drawer, handed to every card inside one <PreviewHost>. */
const SectionRendererContext = createContext<ComponentType<{ sections: Section[] }> | null>(null);

/** ONE small page (not one per card) holding every card: the theme's styles load once, so all previews appear together and at once. */
export function PreviewHost({ theme, themeId, children, height }: { theme?: StoreThemeData | null; themeId?: string; children: ReactNode; height: string }) {
  const fontFamily = typeof document !== 'undefined' ? getComputedStyle(document.body).fontFamily : undefined;
  if (!theme) return <>{children}</>;
  return (
    <div style={{ height }} className="rounded-lg overflow-hidden">
      <ThemeLivePreview fill showChrome={false} sections={[]} draftTheme={theme} themeIdOverride={themeId}
        renderBody={SectionRenderer => (
          <SectionRendererContext.Provider value={SectionRenderer as ComponentType<{ sections: Section[] }>}>
            {/* plain white page with the dashboard's own font, so the card captions look like the rest of the picker */}
            <div style={{ background: '#fff', color: '#161412', fontFamily, padding: '2px 2px 24px', minHeight: '100%' }}>{children}</div>
          </SectionRendererContext.Provider>
        )} />
    </div>
  );
}

/** The real section, drawn by the store's own theme at a small size, so the seller sees what they will get. Drawn only while near the screen. */
export function SectionPreviewCard({ sections, fallback, virtualWidth = VIRTUAL_WIDTH, virtualHeight = VIRTUAL_HEIGHT }: {
  sections: PreviewSectionInput[];
  /** Shown while the preview is not drawn. */
  fallback: ReactNode;
  virtualWidth?: number;
  virtualHeight?: number;
}) {
  const SectionRenderer = useContext(SectionRendererContext);
  const hostRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(virtualHeight);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return undefined;
    // the card lives in the preview page, so its own window provides the observers
    const win = (el.ownerDocument.defaultView ?? window) as Window & typeof globalThis;
    setWidth(el.clientWidth);
    // very old browsers / test environments have no observers: the card then simply stays on its placeholder
    if (typeof win.ResizeObserver !== 'function' || typeof win.IntersectionObserver !== 'function') return undefined;
    const ro = new win.ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    const io = new win.IntersectionObserver(entries => setNear(entries.some(e => e.isIntersecting)), { rootMargin: '900px 0px' });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  const built = useMemo<Section[]>(() => sections.map((s, i) => ({
    _id: `add-preview-${i}`,
    type: s.type,
    settings: fillPhotos(withPreviewDefaults(s.type, s.settings)),
    blocks: s.blocks.map((b, j) => ({ _id: `add-preview-${i}-${j}`, type: b.type, settings: fillPhotos(PICTURE_SECTIONS.has(s.type) && !('imageUrl' in b.settings) && b.type !== 'faq_item' ? { ...b.settings, imageUrl: '' } : b.settings), enabled: true })),
    enabled: true,
  })), [sections]);

  const scale = width > 0 ? Math.min(1, width / virtualWidth) : 0.3;
  const ready = near && width > 0 && !!SectionRenderer;
  // a short section (a slim strip) gets a short card; a tall one shows its top
  useEffect(() => {
    const el = innerRef.current;
    if (!el || !ready) return undefined;
    const win = (el.ownerDocument.defaultView ?? window) as Window & typeof globalThis;
    if (typeof win.ResizeObserver !== 'function' || typeof win.MutationObserver !== 'function') return undefined;
    const kids = () => Array.from(el.children).filter(c => c.tagName !== 'STYLE' && c.tagName !== 'SCRIPT') as HTMLElement[];
    const measure = () => {
      const bottom = kids().reduce((m, c) => Math.max(m, c.offsetTop + c.offsetHeight), 0);
      setContentHeight(bottom > 0 ? Math.max(60, Math.min(virtualHeight, bottom)) : virtualHeight);
    };
    measure();
    const ro = new win.ResizeObserver(measure);
    kids().forEach(c => ro.observe(c));
    // sections draw in after their data arrives: watch for new children and for changes inside them
    const mo = new win.MutationObserver(() => { ro.disconnect(); kids().forEach(c => ro.observe(c)); measure(); });
    mo.observe(el, { childList: true, subtree: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [ready, virtualHeight]);
  const shownHeight = ready ? contentHeight : virtualHeight;
  return (
    <div ref={hostRef} className="relative w-full overflow-hidden rounded-md border border-bone bg-white" style={{ height: Math.max(48, Math.round(shownHeight * scale)) }}>
      {ready && SectionRenderer ? (
        <div ref={innerRef} aria-hidden className="pointer-events-none absolute top-0 origin-top-left overflow-hidden" style={{ width: virtualWidth, height: shownHeight, transform: `scale(${scale})`, left: Math.max(0, (width - virtualWidth * scale) / 2) }}>
          <SectionRenderer sections={built} />
        </div>
      ) : <div className="absolute inset-0 flex items-center">{fallback}</div>}
    </div>
  );
}
