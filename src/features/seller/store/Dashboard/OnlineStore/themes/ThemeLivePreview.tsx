import '@/features/storefront-themes/editorThemes';
import { globalTypographyCss } from '@/features/storefront-themes/globalTypography';
import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo, useDeferredValue, memo, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { UNSAFE_LocationContext as LocationContext } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { InlineEditProvider } from '@/features/storefront-themes/inlineEdit';
import { HeaderEditBar } from '@/features/storefront-themes/navigation/HeaderEditBar';
import { FooterEditBar } from '@/features/storefront-themes/navigation/FooterEditBar';
import { StorefrontProvider, resolveStorefrontCfg, resolveStorefrontLink, type StorefrontContextValue } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStore, type PublicStoreData, type StoreAnnouncementBar as StoreAnnouncementBarValue, type FloatingContactConfig } from '@/api/services/store';
import { FloatingContactBar } from '@/features/storefront/FloatingContactBar';
import type { StoreThemeData } from '@/api/services/storeTheme';
import { StoreAnnouncementBar } from '@/components/comman/ui';
import { CartProvider, type Cart } from '@/contexts/CartContext';

const SAMPLE_CART: Cart = {
  userId: 'preview', totalItems: 3, totalPrice: 6100,
  items: [
    { productId: 'p1', productVariantId: 'v1', name: 'Sample product', quantity: 1, unitPrice: 2500, price: 2500, itemTotal: 2500, type: 'physical', options: [{ name: 'Size', value: 'M' }], image: [] },
    { productId: 'p2', productVariantId: 'v2', name: 'Another product', quantity: 2, unitPrice: 1800, price: 1800, itemTotal: 3600, type: 'physical', options: [], image: [] },
  ],
};
import { useCurrencyPreferenceOptional } from '@/contexts/CurrencyPreferenceContext';
import type { Section, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import { apiListMenus, type Menu } from '@/api/services/menus';
import { getThemePreviewComponents } from '@/features/storefront-themes/themePreviewComponents';
import { DEFAULT_THEME_ID } from '@/features/storefront-themes/registry';
import { ROLE_SELECTORS, pickColorRole, roleFromElement, subscribeHoveredColorRole, type ColorRole } from './colorRoleBridge';

/** Render the preview in its own browsing context. Besides making responsive
 *  breakpoints use the selected device width (instead of the dashboard
 *  window), this prevents merchant custom CSS from restyling the editor UI. */
function ThemePreviewFrame({ children, fill }: { children: ReactNode; fill?: boolean }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    // Styles that the dashboard loads AFTER the frame was built (lazy theme / section chunks) must reach the frame too,
    // otherwise those sections render unstyled or invisible. Every stylesheet is mirrored one-to-one and kept in sync.
    const copies = new Map<Node, HTMLElement>();
    const isSheet = (n: Node): n is HTMLElement => n instanceof HTMLElement && (n.tagName === 'STYLE' || (n instanceof HTMLLinkElement && /\bstylesheet\b/i.test(n.rel)));
    const addCopy = (source: Element) => {
      const previewDocument = frame.contentDocument;
      if (!previewDocument || copies.has(source)) return;
      const copy = source.cloneNode(true) as HTMLElement;
      if (source instanceof HTMLLinkElement && copy instanceof HTMLLinkElement) copy.href = source.href;
      previewDocument.head.appendChild(copy);
      copies.set(source, copy);
    };
    const head = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach(n => { if (isSheet(n)) addCopy(n); });
          m.removedNodes.forEach(n => { const c = copies.get(n); if (c) { c.remove(); copies.delete(n); } });
        } else if (m.type === 'characterData') {
          const owner = m.target.parentNode;
          const c = owner ? copies.get(owner) : null;
          if (c) c.textContent = owner!.textContent;
        }
      }
    });
    head.observe(document.head, { childList: true, subtree: true, characterData: true });
    const syncDocument = () => {
      copies.clear();
      const previewDocument = frame.contentDocument;
      if (!previewDocument) return;
      previewDocument.documentElement.lang = document.documentElement.lang;
      const rootStyles = getComputedStyle(document.documentElement);
      for (let index = 0; index < rootStyles.length; index += 1) {
        const property = rootStyles.item(index);
        if (property.startsWith('--')) {
          previewDocument.documentElement.style.setProperty(property, rootStyles.getPropertyValue(property));
        }
      }
      previewDocument.head.replaceChildren();
      document.head.querySelectorAll('link[rel~="stylesheet"], style').forEach(addCopy);
      previewDocument.body.replaceChildren();
      previewDocument.body.style.margin = '0';
      previewDocument.body.style.minHeight = '100vh';
      const root = previewDocument.createElement('div');
      root.id = 'solvexo-theme-preview-root';
      previewDocument.body.appendChild(root);
      setMountNode(root);
    };
    frame.addEventListener('load', syncDocument);
    if (frame.contentDocument?.readyState === 'complete') syncDocument();
    return () => { frame.removeEventListener('load', syncDocument); head.disconnect(); };
  }, []);

  return (
    <>
      <iframe
        ref={frameRef}
        title="Storefront preview"
        sandbox="allow-same-origin"
        srcDoc={'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>'}
        className="block w-full border-0"
        style={fill ? { height: '100%', minHeight: 420 } : { height: 'calc(100vh - 260px)', minHeight: 600 }}
      />
      {mountNode ? createPortal(children, mountNode) : null}
    </>
  );
}

/** Shape of `PublicStoreData['announcementBar']` — repeated here (not
 *  imported) because that field is inline-typed on `PublicStoreData` rather
 *  than named, and this is the shape `announcementOverride` below accepts. */
/** Header-group / footer-group parts the editor can select in the preview. */
export type PreviewChromePart = 'announcement' | 'header' | 'footer';

const CHROME_LABEL: Record<PreviewChromePart, string> = { announcement: 'Announcement bar', header: 'Header', footer: 'Footer' };

/** Clickable wrapper for header/footer/announcement in the editor preview
 *  (capture phase, so links inside never navigate). */
/** The store-internal path of the link under a click ("/about", "/product/x"), or null when the click was not on a link
 *  or the link leaves the store (http(s)://, mailto:, tel:, #anchor). */
function internalLinkPath(target: EventTarget | null): string | null {
  const anchor = (target as Element | null)?.closest?.('a[href]');
  const href = anchor?.getAttribute('href')?.trim();
  if (!href || !href.startsWith('/') || href.startsWith('//')) return null;
  return href;
}

function ChromeTarget({ part, selected, onSelect, onNavigate, children }: { part: PreviewChromePart; selected: boolean; onSelect: (part: PreviewChromePart) => void; onNavigate?: (path: string) => void; children: ReactNode }) {
  return (
    <div
      data-editor-chrome={part}
      aria-label={`Edit ${CHROME_LABEL[part]}`}
      className={selected ? 'editor-chrome-target editor-chrome-selected' : 'editor-chrome-target'}
      style={{ pointerEvents: 'auto', position: 'relative' }}
      onClickCapture={e => {
        e.preventDefault(); e.stopPropagation();
        // a menu / footer link opens that page in the editor, exactly like clicking it on the live store
        const path = onNavigate ? internalLinkPath(e.target) : null;
        if (path && onNavigate) onNavigate(path); else onSelect(part);
      }}
    >
      {children}
    </div>
  );
}

const CHROME_CSS = '.editor-chrome-target{outline:2px solid transparent;outline-offset:-2px;cursor:pointer;transition:outline-color 120ms ease}'
  + '.editor-chrome-target:hover{outline-color:rgba(217,119,87,0.45)}'
  + '.editor-chrome-selected,.editor-chrome-selected:hover{outline-color:#D97757}'
  + '[data-editor-hover="1"]{outline:2px dashed rgba(217,119,87,0.8)!important;outline-offset:-2px}'
  // a section that renders nothing yet (no blocks / no content): show a placeholder, like Shopify, so it is never "missing"
  + '[data-sx-empty]::before{content:attr(data-sx-empty);display:flex;align-items:center;justify-content:center;text-align:center;min-height:140px;margin:10px 16px;padding:16px;'
  + 'border:2px dashed rgba(217,119,87,.55);border-radius:12px;background:rgba(217,119,87,.07);color:#8a4f38;font:600 13px/1.4 system-ui,sans-serif}'
  + '[data-inline-edit]{cursor:text;outline:1px dashed transparent;outline-offset:3px;border-radius:2px}'
  + '[data-inline-edit]:hover{outline-color:rgba(217,119,87,.7)}'
  + '[data-inline-edit]:focus{outline:2px solid #D97757;background:rgba(217,119,87,.08)}';

/** The preview must open instantly: the last public store + menus are kept in memory and shown at once,
 *  then refreshed quietly in the background. `prefetchPreviewData` warms them as soon as the editor opens. */
const storeCache = new Map<string, PublicStoreData>();
const menuCache = new Map<string, Menu[]>();
export function prefetchPreviewData(slug?: string | null) {
  if (!slug) return;
  apiGetPublicStore(slug).then(res => {
    storeCache.set(slug, res.data);
    apiListMenus(res.data.storeId).then(m => menuCache.set(res.data.storeId, m.data)).catch(() => undefined);
  }).catch(() => undefined);
}

export type AnnouncementBarPreviewValue = Omit<StoreAnnouncementBarValue, 'isActive' | 'startAt' | 'endAt' | 'preset'>;

/** A real, isolated `StorefrontProvider` for a live preview panel — built
 *  from the SAME real store data the public storefront uses (fetched once
 *  here, not synthetic/demo), so the ACTIVE theme's own section renderer
 *  renders through the identical runtime a buyer would see. The only thing
 *  that differs from the real storefront is which `sections`/`theme` are
 *  fed in: here it's the seller's unsaved draft, not the published document.
 *
 *  THEME-AGNOSTIC (fixed as part of the second-theme build): this component
 *  kept its original name/export/prop contract (`ThemeLivePreview`, same
 *  props) so `ThemeCustomizePage.tsx`/`ThemeHeaderFooterPage.tsx` needed
 *  no changes to keep using it — but internally it no longer imports any
 *  theme's section renderer/navbar/footer/theme.config by name. It resolves
 *  `draftTheme?.themeDefinitionId` (already threaded through by both
 *  callers, since `draftTheme`/`previewTheme` is always the real, currently-
 *  fetched `StoreThemeData`) against `THEME_PREVIEW_COMPONENTS` — see
 *  `themePreviewComponents.ts` for the full story on why this file needed
 *  fixing: before this, the live preview panel silently kept rendering
 *  MAISON'S chrome and sections even for a store whose active theme was
 *  a second theme — the one place a merchant checks "does my
 *  edit look right" was lying to them. This is now genuinely generic: a
 *  third theme needs zero changes here either, same as every other editor
 *  surface.
 *
 *  Shared by the Customize page (Home/Product/Collection/Search/Cart/Blog
 *  section editing) AND the Header & Footer page — both need "show me what
 *  this looks like before I publish," and both need the exact same real
 *  chrome/section-rendering, so this one component is the single source of
 *  truth for "what does a draft look like" rather than two hand-rolled
 *  previews that could silently drift apart.
 *
 *  `showChrome` renders the active theme's REAL `Navbar`/`Footer` around the
 *  section content — those already read `theme.header`/`theme.footer` from
 *  context, so passing the seller's real draft theme through `draftTheme`
 *  reflects UNSAVED header/footer edits live, not just section edits. This
 *  is what makes the Header & Footer editor's preview genuinely show its
 *  own changes instead of staying static.
 *
 *  `announcementOverride` — the announcement bar is `Store.announcementBar`,
 *  a plain field that saves and goes live IMMEDIATELY (no draft/publish step
 *  the way theme/header/footer have one), so there's no "draft" to fetch and
 *  show here the way `draftTheme` works. Instead, the Announcement tab passes
 *  its own in-progress form state through this prop so the seller sees their
 *  unsaved edits reflected live, exactly like every other tab. When omitted
 *  (`undefined`), this falls back to the real store's published, already
 *  schedule/active-gated `announcementBar` — so every OTHER scope's preview
 *  (Home/Product/Collection/Search/Cart/Blog, and Header/Footer's own
 *  preview) now honestly shows the real announcement bar in context too,
 *  instead of silently omitting it as before. Pass `null` explicitly to
 *  force "no bar" (e.g. while the seller has cleared the message field).
 *
 *  `interactive`/`selectedSectionId`/`onSelectSection` — click-to-select.
 *  The whole preview stays `pointer-events:none` by default (so chrome links/
 *  buttons/forms can never actually fire inside an editor page) EXCEPT the
 *  sections area, which is switched to `pointer-events:auto` only when
 *  `interactive` is on, and the active theme's own section renderer's
 *  capture-phase click guard (see its `selectable` prop — every theme's
 *  section renderer shares this contract) is what makes clicking inside a
 *  section safe even then — it intercepts before any real link/button/form
 *  in that section's markup can fire, and reports the section id instead. */
function ThemeLivePreviewImpl({
  sections, showChrome, draftTheme, announcementOverride, interactive, selectedSectionId, onSelectSection, themeIdOverride, previewContext, dynamicSourceValues,
  selectedBlockId, onSelectBlock, previewCollectionId, selectedChrome, onSelectChrome, hoverSectionId, onEditText, colorPick, floatingContact, fill, onNavigate, previewPath, renderBody,
}: {
  /** Draws this instead of the sections: given the theme's own section drawer, it can place many small previews on one page (the Add-section picker). */
  renderBody?: (SectionRenderer: ReturnType<typeof getThemePreviewComponents>['SectionRenderer']) => ReactNode;
  /** Address of the page being edited ("/" for Home, "/cart"...): what the header sees as the current page. Default "/". */
  previewPath?: string;
  /** Editor only: a link clicked in the header/footer (or Ctrl/Cmd+click on any link) opens that page in the editor. */
  onNavigate?: (path: string) => void;
  /** Fill the height of the parent (the Customize editor) instead of a fixed viewport-based height. */
  fill?: boolean;
  /** Theme Settings → Colors mode: hovering a color field outlines its part
   *  of the preview, and clicking a part of the preview jumps to its color
   *  field (see `colorRoleBridge.ts`). Nothing in the preview ever navigates. */
  colorPick?: boolean;
  /** Click-to-type headlines in the preview (editor only). */
  onEditText?: (sectionId: string, blockId: string | null, key: string, value: string) => void;
  /** Which header/footer part is selected (editor only). */
  selectedChrome?: PreviewChromePart | null;
  /** Makes the header, footer and announcement bar clickable (editor only). */
  onSelectChrome?: (part: PreviewChromePart) => void;
  /** A section the seller is hovering in the sidebar — outlined in the preview. */
  hoverSectionId?: string | null;
  sections: Section[];
  showChrome: boolean;
  draftTheme?: StoreThemeData | null;
  announcementOverride?: AnnouncementBarPreviewValue | null;
  interactive?: boolean;
  selectedSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
  selectedBlockId?: string | null;
  onSelectBlock?: (sectionId: string, blockId: string) => void;
  previewCollectionId?: string | null;
  /** Phase 5 — real data for whichever Blog/Article a merchant picked in
   *  Customize's resource picker, threaded straight through to the active
   *  theme's `SectionRenderer` (see `CoreSectionPreviewContext`'s own doc
   *  comment). Omitted everywhere except the Customize page's blogIndex/
   *  blogArticle scopes. */
  previewContext?: CoreSectionPreviewContext;
  /** Renders through THIS theme's components instead of `draftTheme`'s own
   *  `themeDefinitionId` — used by the Theme Library's "Preview" action on
   *  an installed-but-not-active theme, so a seller can see a CANDIDATE
   *  theme rendering the store's real current content (header/footer,
   *  Home sections, saved brand colors from `draftTheme`) without having to
   *  activate it first. Every other caller (Customize/Header-Footer/Edit
   *  Code, all editing the theme that's actually being customized) omits
   *  this and gets the normal `draftTheme?.themeDefinitionId` resolution. */
  themeIdOverride?: string;
  /** Phase 9 — Dynamic Sources: real metafield values (keyed `"namespace:key"`)
   *  for whichever real Product/Collection/Page/Article the seller has
   *  currently picked in Customize's resource picker — resolves a bound
   *  paragraph/heading/section-heading the same way the real storefront
   *  already does (see `FashionProductPage.tsx`). `{}`/omitted for every
   *  scope with no single real resource (Home, Search, Cart, Blog Index) —
   *  a bound field just falls back to its static value there, same as
   *  before this prop existed. */
  dynamicSourceValues?: Record<string, string>;
  /** The store's floating social icons (Store.floatingContact) — shown in the preview too,
   *  so the seller sees the buttons while editing instead of only on the live store. */
  floatingContact?: FloatingContactConfig | null;
}) {
  const { store: workspaceStore } = useStoreWorkspace();
  const [storeResult, setStoreResult] = useState<{ slug: string; store?: PublicStoreData; error?: string } | null>(() => {
    const slug = workspaceStore?.slug;
    const hit = slug ? storeCache.get(slug) : undefined;
    return slug && hit ? { slug, store: hit } : null;
  });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [menus, setMenus] = useState<Menu[]>(() => { const sid = workspaceStore?.slug ? storeCache.get(workspaceStore.slug)?.storeId : undefined; return (sid && menuCache.get(sid)) || []; });
  const rootRef = useRef<HTMLDivElement | null>(null);
  // the preview root lives inside the iframe and mounts later than this component: a state copy re-runs the observers once it exists
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
  const setRoot = useCallback((el: HTMLDivElement | null) => { rootRef.current = el; setRootEl(el); }, []);

  // The editor is not a storefront visit: no market / IP detection runs here, so without this the preview fell back to
  // the platform default (USD) and showed a PKR store's prices converted into dollars. Show the store's own currency.
  const currencyPref = useCurrencyPreferenceOptional();
  const setPreviewCurrency = currencyPref?.setCurrencyView; // view only: the editor never saves a currency choice
  const storeCurrency = workspaceStore?.baseCurrency;
  useEffect(() => {
    if (storeCurrency && setPreviewCurrency) setPreviewCurrency(storeCurrency);
  }, [storeCurrency, setPreviewCurrency]);

  // Sidebar → preview: bring the selected section / header / footer into view. A section that was just added is
  // not in the DOM yet when this effect first runs, so look for it for a few frames.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const find = () => (selectedChrome
      ? root.querySelector<HTMLElement>(`[data-editor-chrome="${selectedChrome}"]`)
      : selectedSectionId
        ? root.querySelector<HTMLElement>(`[data-fx-section-id="${CSS.escape(selectedSectionId)}"]`)
        : null);
    if (!selectedChrome && !selectedSectionId) return;
    let raf = 0;
    let tries = 0;
    const go = () => {
      const target = find();
      if (!target) { if (tries++ < 20) raf = requestAnimationFrame(go); return; }
      const view = target.ownerDocument.defaultView;
      const r = target.getBoundingClientRect();
      const h = view?.innerHeight ?? 0;
      if (h && r.top >= 0 && r.bottom <= h) return; // already fully visible
      target.scrollIntoView({ block: h && r.height < h * 0.7 ? 'center' : 'start', behavior: 'smooth' });
    };
    go();
    return () => cancelAnimationFrame(raf);
  }, [selectedSectionId, selectedChrome]);

  // Sections that render nothing (renderers return null until they have blocks / content) get a placeholder in the editor.
  useEffect(() => {
    const root = rootEl;
    if (!root || !interactive) return;
    const SKIP = new Set(['divider', 'spacer', 'custom_css', 'custom_html_hidden']);
    const MEDIA = 'img,video,iframe,canvas,picture,input,select,textarea,[role="img"]'; // svg, buttons and rules are carousel arrows / decoration, not content
    const sync = () => {
      root.querySelectorAll<HTMLElement>('[data-fx-section-id]').forEach(el => {
        const type = el.dataset.fxSectionType ?? '';
        const kids = Array.from(el.children).filter(c => c.tagName !== 'STYLE');
        let empty = kids.length === 0 || kids.every(c => (c as HTMLElement).dataset.sxEmptyIgnore !== undefined);
        if (!empty && el.offsetHeight >= 60 && !(el.innerText ?? '').trim() && !el.querySelector(MEDIA)) {
          // text-less and media-less shells (blocks added with nothing in them): blank unless a child paints a real picture (a flat colour or gradient overlay is not content)
          empty = !Array.from(el.querySelectorAll<HTMLElement>('*')).some(n => (n.ownerDocument.defaultView?.getComputedStyle(n).backgroundImage ?? 'none').includes('url('));
        }
        if (SKIP.has(type) || el.querySelector('.sx-media')) empty = false; // image placeholders are content enough
        const label = 'Empty section: add blocks or content in the left panel';
        if (empty) { if (el.getAttribute('data-sx-empty') !== label) el.setAttribute('data-sx-empty', label); }
        else if (el.hasAttribute('data-sx-empty')) el.removeAttribute('data-sx-empty');
      });
    };
    let raf = 0;
    const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); };
    const mo = new MutationObserver(later);
    mo.observe(root, { childList: true, subtree: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    root.querySelectorAll('[data-fx-section-id]').forEach(el => ro?.observe(el));
    later();
    return () => { cancelAnimationFrame(raf); mo.disconnect(); ro?.disconnect(); };
  }, [rootEl, interactive]);

  // Sidebar hover → dashed outline on that section in the preview.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !hoverSectionId) return;
    const el = root.querySelector<HTMLElement>(`[data-fx-section-id="${CSS.escape(hoverSectionId)}"]`);
    el?.setAttribute('data-editor-hover', '1');
    return () => { el?.removeAttribute('data-editor-hover'); };
  }, [hoverSectionId]);

  // Color field hover (Theme Settings) → dashed outline on that part of the preview.
  useEffect(() => {
    if (!colorPick) return;
    let outlined: HTMLElement[] = [];
    const clear = () => { outlined.forEach(el => el.removeAttribute('data-editor-hover')); outlined = []; };
    const unsubscribe = subscribeHoveredColorRole((role: ColorRole | null) => {
      clear();
      const root = rootRef.current;
      if (!root || !role) return;
      const targets = role === 'page' ? [root] : Array.from(root.querySelectorAll<HTMLElement>(ROLE_SELECTORS[role])).slice(0, 60);
      targets.forEach(el => el.setAttribute('data-editor-hover', '1'));
      outlined = targets;
    });
    return () => { unsubscribe(); clear(); };
  }, [colorPick]);

  useEffect(() => {
    if (!workspaceStore?.slug) return;
    let cancelled = false;
    apiGetPublicStore(workspaceStore.slug)
      .then(res => { storeCache.set(workspaceStore.slug, res.data); if (!cancelled) setStoreResult({ slug: workspaceStore.slug, store: res.data }); })
      .catch(err => {
        if (!cancelled) {
          setStoreResult({
            slug: workspaceStore.slug,
            error: err instanceof Error ? err.message : 'Could not load the store preview.',
          });
        }
      });
    return () => { cancelled = true; };
  }, [workspaceStore?.slug, loadAttempt]);

  const store = storeResult && storeResult.slug === workspaceStore?.slug ? storeResult.store ?? null : null;

  useEffect(() => {
    if (!store?.storeId || !showChrome) return;
    let cancelled = false;
    apiListMenus(store.storeId)
      .then(res => { menuCache.set(store.storeId, res.data); if (!cancelled) setMenus(res.data); })
      .catch(() => { if (!cancelled) setMenus([]); });
    return () => { cancelled = true; };
  }, [store?.storeId, showChrome]);

  if (!store) {
    const error = storeResult && storeResult.slug === workspaceStore?.slug ? storeResult.error : undefined;
    if (error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-[13px] text-error">{error}</p>
          <button
            type="button"
            onClick={() => setLoadAttempt(attempt => attempt + 1)}
            className="rounded-lg border border-bone bg-white px-4 py-2 text-[13px] font-semibold text-charcoal cursor-pointer"
          >
            Retry preview
          </button>
        </div>
      );
    }
    return <div className="flex items-center justify-center h-full"><Loader2 size={20} className="animate-spin text-slate" /></div>;
  }

  // Resolves the store's REAL active (or being-edited) theme — falls back to
  // `DEFAULT_THEME_ID` only when `draftTheme` hasn't loaded yet or its
  // `themeDefinitionId` doesn't match a registered theme (e.g. a stale row),
  // same fallback convention as every other generic resolver in this system
  // (`getThemeManifest`, `getThemeDevFiles`, `ThemedRoute`).
  const preview = getThemePreviewComponents(themeIdOverride ?? draftTheme?.themeDefinitionId, DEFAULT_THEME_ID);
  const { SectionRenderer, Navbar, Footer, theme: t, applyMerchantThemeOverrides, rootClass, AnnouncementBar: ThemeAnnouncementBar } = preview;

  // Storefront chrome reads the live-shaped `theme.header`/`theme.footer`
  // fields from context. Project the draft over those fields so Navbar and
  // Footer render the same edits the preview's colors already use.
  const theme: StoreThemeData | null = draftTheme
    ? (() => {
        const header = draftTheme.draft?.header ?? draftTheme.header;
        const footer = draftTheme.draft?.footer ?? draftTheme.footer;
        const headerMenu = menus.find(menu => menu._id === header.menuId);
        const footerMenu = menus.find(menu => menu._id === footer.menuId);
        return {
          ...draftTheme,
          theme: draftTheme.draft?.theme ?? draftTheme.theme,
          header: headerMenu
            ? { ...header, blocks: headerMenu.items.map(item => ({ _id: item.id, type: 'nav_link', settings: item, enabled: true })) }
            : header,
          footer: footerMenu
            ? {
                ...footer,
                blocks: [
                  { _id: `menu-${footerMenu._id}`, type: 'footer_column', settings: { heading: footerMenu.name, links: footerMenu.items }, enabled: true },
                  ...(footer.blocks ?? []).filter(block => block.type !== 'footer_column'),
                ],
              }
            : footer,
        };
      })()
    : null;
  const contextValue: StorefrontContextValue = {
    store,
    theme,
    cfg: resolveStorefrontCfg(theme),
    resolveLink: resolveStorefrontLink,
    previewCollectionId,
  };

  // Preview always shows the DRAFT (unsaved-but-saved-as-draft, or — when
  // the seller is actively editing the Theme scope — the in-progress working
  // copy the caller composites into `draftTheme.draft` before passing it
  // down here) — never the published live theme. Falls back to the live
  // `theme` fields only if a draft was never created (matches every other
  // scope's "draft defaults to a copy of live" convention).
  applyMerchantThemeOverrides(draftTheme?.draft?.theme ?? draftTheme?.theme ?? null);

  // Same ordering as the real storefront chrome (`FashionLayout`):
  // navbar first, announcement bar directly under it — kept identical so the
  // preview never diverges from what a buyer actually sees.
  const announcementBar = announcementOverride !== undefined ? announcementOverride : store.announcementBar;

  const firstMessage = announcementBar && !(announcementBar as { messageHidden?: boolean }).messageHidden ? announcementBar.message : null;
  // the theme's own bar when it has one (same component the live layout uses), so the preview looks exactly like the store
  const previewAnnouncement = announcementBar && (firstMessage || announcementBar.moreMessages?.some(m => m.message && !m.hidden)) ? (ThemeAnnouncementBar ? (
    <ThemeAnnouncementBar
      {...announcementBar}
      key={JSON.stringify(announcementBar)}
      storeId={`preview-${store.storeId}`}
      message={firstMessage}
      couponCode={firstMessage ? announcementBar.couponCode : null}
      device="all"
      dismissFor="session"
    />
  ) : (
    <StoreAnnouncementBar
      {...announcementBar}
      key={JSON.stringify(announcementBar)}
      storeId={`preview-${store.storeId}`}
      message={firstMessage}
      couponCode={firstMessage ? announcementBar.couponCode : null}
      device="all"
      dismissFor="session"
      themeColors={{ bg: t.colors.bgAlt, text: t.colors.ink, border: t.colors.border }}
    />
  )) : null;

  const chromeSelectable = !!(interactive && onSelectChrome);
  const chrome = (part: PreviewChromePart, node: ReactNode) => (
    !node ? null : chromeSelectable
      ? <ChromeTarget part={part} selected={selectedChrome === part} onSelect={onSelectChrome!} onNavigate={onNavigate}>{node}</ChromeTarget>
      : node
  );

  // Header / footer text becomes click-to-type in the editor (same mechanism as the section headlines).
  const withEdit = (part: 'header' | 'footer', node: ReactNode) => (interactive && onEditText ? <InlineEditProvider sectionId={part} onEdit={onEditText}>{node}</InlineEditProvider> : node);

  const body = (
    <StorefrontProvider value={contextValue}>
      <div
        ref={setRoot}
        className={rootClass}
        style={{ background: t.colors.bg, fontFamily: t.fonts.body, pointerEvents: colorPick ? 'auto' : 'none', cursor: colorPick ? 'crosshair' : undefined }}
        onClickCapture={colorPick ? (e => { e.preventDefault(); e.stopPropagation(); pickColorRole(roleFromElement(e.target as Element)); }) : undefined}
      >
        {(chromeSelectable || colorPick) && <style>{CHROME_CSS}</style>}
        <style>{globalTypographyCss((draftTheme?.theme as { themeSettings?: Record<string, unknown> } | undefined)?.themeSettings)}</style>
        {showChrome && announcementBar?.placement === 'above' && chrome('announcement', previewAnnouncement)}
        {showChrome && chrome('header', withEdit('header', <><Navbar />{selectedChrome === 'header' && <HeaderEditBar />}</>))}
        {showChrome && announcementBar?.placement !== 'above' && chrome('announcement', previewAnnouncement)}
        <div
          style={{ pointerEvents: interactive || colorPick || renderBody ? 'auto' : 'none' }}
          onClickCapture={onNavigate && interactive ? (e => {
            if (!(e.ctrlKey || e.metaKey)) return; // a plain click still selects the section
            const path = internalLinkPath(e.target);
            if (path) { e.preventDefault(); e.stopPropagation(); onNavigate(path); }
          }) : undefined}
        >
          {renderBody ? renderBody(SectionRenderer) : <SectionRenderer
            sections={sections}
            selectable={interactive}
            selectedSectionId={selectedSectionId}
            onSelectSection={onSelectSection}
            selectedBlockId={selectedBlockId}
            onSelectBlock={onSelectBlock}
            onEditText={interactive ? onEditText : undefined}
            previewContext={previewContext}
            dynamicSourceValues={dynamicSourceValues}
          />}
        </div>
        {showChrome && chrome('footer', withEdit('footer', <><Footer />{selectedChrome === 'footer' && <FooterEditBar />}</>))}
        {floatingContact?.enabled && floatingContact.items?.length !== 0 && (
          <div style={{ pointerEvents: 'auto' }}>
            <FloatingContactBar config={floatingContact} brandColor={(t.colors as { accent?: string }).accent ?? '#25D366'} font={t.fonts.body} />
          </div>
        )}
      </div>
    </StorefrontProvider>
  );

  // Every theme's Navbar reads `useCartContext()` — only needed when chrome
  // is shown, so the lighter section-only scopes (Product/Collection/
  // Search/Cart/Blog) skip mounting a real CartProvider (and its real
  // fetch) entirely, same as before this extraction.
  // Headers read the page address (transparent over the hero on the home page, active link...). In the editor that address is
  // the dashboard URL, so give the preview the address of the page being edited instead.
  const previewLocation = { pathname: previewPath ?? '/', search: '', hash: '', state: null, key: 'preview' };
  const frame = (
    <ThemePreviewFrame fill={fill}>
      <LocationContext.Provider value={{ location: previewLocation, navigationType: 'POP' as never }}>{body}</LocationContext.Provider>
    </ThemePreviewFrame>
  );
  const wantsSample = previewContext?.formPreview?.pageKey === 'cart' || previewContext?.formPreview?.pageKey === 'checkout';
  return showChrome || wantsSample ? <CartProvider storeId={store.storeId} sample={wantsSample ? SAMPLE_CART : undefined}>{frame}</CartProvider> : frame;
}

type PreviewProps = Parameters<typeof ThemeLivePreviewImpl>[0];

function shallowEqualObjects(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  return ka.length === kb.length && ka.every(k => Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/** Props that are rebuilt on every render of the editor page but only matter when their contents change. */
function samePreviewProps(prev: PreviewProps, next: PreviewProps): boolean {
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]) as Set<keyof PreviewProps>;
  for (const key of keys) {
    if (key === 'draftTheme') {
      const a = prev.draftTheme, b = next.draftTheme;
      if (!(Object.is(a, b) || (a && b && themesMatch(a, b)))) return false;
    } else if (!shallowEqualObjects(prev[key], next[key])) return false;
  }
  return true;
}

/** Two copies of the theme data that differ only by being rebuilt (a spread each render) are the same theme. */
function themesMatch(a: StoreThemeData, b: StoreThemeData): boolean {
  const { draft: da, ...ra } = a as StoreThemeData & { draft?: Record<string, unknown> };
  const { draft: db, ...rb } = b as StoreThemeData & { draft?: Record<string, unknown> };
  return shallowEqualObjects(ra, rb) && shallowEqualObjects(da, db);
}

const MemoPreview = memo(ThemeLivePreviewImpl, samePreviewProps);

/** The preview is the heaviest thing on the editor page. It must never slow down typing:
 *  - the callbacks the editor passes change on every render; they are replaced by stable ones that always call the newest version,
 *    so the memo below can skip a render whose real inputs did not change;
 *  - sections and theme go through `useDeferredValue`: a keystroke updates the form first, the preview follows in the same moment
 *    but can be interrupted by the next keystroke instead of blocking it. */
export function ThemeLivePreview(props: PreviewProps) {
  const latest = useRef(props);
  useLayoutEffect(() => { latest.current = props; });
  const hasSelectSection = !!props.onSelectSection, hasSelectBlock = !!props.onSelectBlock, hasEditText = !!props.onEditText, hasSelectChrome = !!props.onSelectChrome, hasNavigate = !!props.onNavigate;
  const stable = useMemo(() => ({
    onSelectSection: hasSelectSection ? (id: string) => latest.current.onSelectSection?.(id) : undefined,
    onSelectBlock: hasSelectBlock ? (sectionId: string, blockId: string) => latest.current.onSelectBlock?.(sectionId, blockId) : undefined,
    onEditText: hasEditText ? (sectionId: string, blockId: string | null, key: string, value: string) => latest.current.onEditText?.(sectionId, blockId, key, value) : undefined,
    onSelectChrome: hasSelectChrome ? (part: PreviewChromePart) => latest.current.onSelectChrome?.(part) : undefined,
    onNavigate: hasNavigate ? (path: string) => latest.current.onNavigate?.(path) : undefined,
  }), [hasSelectSection, hasSelectBlock, hasEditText, hasSelectChrome, hasNavigate]);
  const sections = useDeferredValue(props.sections);
  const draftTheme = useDeferredValue(props.draftTheme);
  return <MemoPreview {...props} {...stable} sections={sections} draftTheme={draftTheme} />;
}
