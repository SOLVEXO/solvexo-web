import '@/features/storefront-themes/editorThemes';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FormSettingsPanel, FORM_SETTING_SCOPES, PREVIEW_PAGE_SCOPES } from './FormSettingsPanel';
import { useStoreFonts } from '@/utils/customFonts';
import { Search as SearchIcon, ArrowLeft, LogOut, LayoutList, Palette, Image as ImageIcon, Loader2, RotateCcw, Undo2, Redo2, History, Monitor, Tablet, Smartphone, Plus, ExternalLink, Trash2, Pencil, ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { insertIntoActiveImage } from '@/components/comman/ui/Upload';
import { MediaLibraryPickerModal } from '../builder/MediaLibraryPickerModal';
import { resolveSectionMeta } from '../builder/themeSectionMeta';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { SkeletonBox, Select } from '@/components/comman/ui';
import { EditorTopBar, PreviewButton } from '../builder/EditorTopBar';
import { describeEditorError } from '../builder/editorErrors';
import { ScopePicker, ResourcePicker } from '../builder/ScopePicker';
import {
  apiListStorePages, apiUpdateStorePageSections, apiPublishStorePage, apiRevertStorePageDraft,
  apiListStorePageVersions, apiRestoreStorePageVersion,
  type StorePageData,
} from '@/api/services/storePages';
import {
  apiListResourceTemplates, apiCreateResourceTemplate, apiDeleteResourceTemplate, apiRenameResourceTemplate, apiGetCollectionTemplate,
  apiUpdateCollectionTemplateSections, apiPublishCollectionTemplate, apiRevertCollectionTemplateDraft,
  apiListCollectionTemplateVersions, apiRestoreCollectionTemplateVersion,
  type CollectionTemplateData, type ResourceTemplateType,
} from '@/api/services/collectionTemplate';
import {
  apiListBlogs, apiListBlogPosts, apiGetBlogPost,
  type BlogData, type BlogPostData,
} from '@/api/services/storeBlog';
import { apiListAppCatalog, type AppCatalogEntry } from '@/api/services/apps';
import { apiGetPublicMetafieldValues, type MetafieldOwnerResource } from '@/api/services/metafields';
import { apiGetStoreInventory, apiGetMyProductById } from '@/api/services/product';
import { currencySymbol, fmt2 } from '@/utils/currency';
import { apiListCollections } from '@/api/services/collections';
import type { Section, SectionType, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import type { VersionRow } from '../builder/VersionHistoryModal';
import { PageSectionsEditor } from '../builder/PageSectionsEditor';
import { VersionHistoryModal } from '../builder/VersionHistoryModal';
import { useEditorState } from '../builder/editor/useEditorState';
import { useAutosave } from '../builder/editor/useAutosave';
import { ensureIds } from '../builder/clientIds';
import { useUndoRedoShortcuts } from '../builder/editor/useUndoRedoShortcuts';
import { ThemeLivePreview, prefetchPreviewData } from './ThemeLivePreview';
import { DeviceStage } from './DeviceStage';
import { ThemeSettingsPanel } from './ThemeSettingsPanel';
import { useHeaderFooterDraft } from './useHeaderFooterDraft';
import { HeaderEditor, FooterEditor } from './HeaderFooterEditors';
import { AnnouncementForm } from './AnnouncementForm';
import { DEFAULT_ANNOUNCEMENT } from './announcementDefaults';
import { ChromeGroupCard } from './ChromeGroupCard';
import type { PreviewChromePart } from './ThemeLivePreview';
import { PanelTop, PanelBottom, Megaphone } from 'lucide-react';
import { apiGetStoreTheme, type StoreThemeData } from '@/api/services/storeTheme';
import type { FloatingContactConfig } from '@/api/services/store';
import { useResolvedThemeInstance } from '../builder/useResolvedThemeInstance';
import { getThemePreviewComponents } from '@/features/storefront-themes/themePreviewComponents';
import { getThemeManifest, type ThemeTemplateScopeDef } from '@/features/storefront-themes/themeManifest';
// See the load-bearing comment on this same import in
// `ThemeSettingsPanel.tsx` — importing `DEFAULT_THEME_ID` from
// `registry.ts` here (not redeclaring the literal) is what guarantees this
// theme's manifest has already registered itself before `getThemeManifest`
// below is called.
import { DEFAULT_THEME_ID } from '@/features/storefront-themes/registry';
import { useThemeEditorUnsavedChanges } from '@/components/layouts/ThemeEditorUnsavedContext';
import { UnsavedChangesDialog } from '@/components/layouts/UnsavedChangesDialog';

const PRELOADED_IMAGES = new Set<string>();


/** Every real customization surface for the active theme. `'theme'` is a
 *  fixed sentinel scope (not part of any theme's manifest) for the
 *  Schema-Driven Theme Settings screen (colors/fonts/buttons/spacing — a
 *  `StoreTheme` document, not a `Section[]` template) — it renders
 *  `ThemeSettingsPanel` instead of the section editor below and owns
 *  its own draft/undo-redo/save/publish/version-history toolbar, since it's
 *  editing a fundamentally different resource. Every other scope comes from
 *  `manifest.templates` (see `themeManifest.ts` — a `store-page` resource
 *  is one real `StorePage` like Home; a `collection-template` resource is a
 *  real `CollectionTemplate` row, optionally with real alternate templates
 *  via `templateKey`). This page no longer hardcodes which scopes exist or
 *  how each is addressed on the backend — that's Phase 4 of the theme-
 *  agnostic architecture: a second theme's manifest drives this same page
 *  with no new code here. */
type ResourceConfig = { resourceType: ResourceTemplateType; templateKey: string; allowAltTemplates: boolean; previewPicker?: 'blog' | 'article' };

// Fixed platform brand color — same literal `ThemeLibraryPage.tsx` uses for
// its own Install button. Admin-chrome controls (Save Draft/Publish here,
// same reasoning as every other seller-dashboard button) intentionally use
// the PLATFORM's own brand color, not the active theme's accent — an admin
// screen isn't the merchant's storefront, so it shouldn't visually change
// depending on which theme happens to be active (this was ALSO a real,
// if purely cosmetic, per-theme-hardcoding bug before this pass: it read
// Maison's static accent color unconditionally, regardless of which theme
// was actually active on the store being edited).
const ADMIN_ACCENT = '#D97757';

// Phase 4 — explains the locked "core content" card these 5 scopes now
// always seed (Main Product / Search Results / Cart Contents+Summary /
// Blog Posts / Article Content), instead of leaving a merchant to wonder
// why a section they can't delete is sitting in what used to look like an
// empty list. `undefined` for every other scope (Home, Collection, theme) —
// `PageSectionsEditor` simply shows no banner then, unchanged from before.
const SCOPE_HELPER_TEXT: Record<string, string> = {
  pages: 'Pick a page to edit. Its sections render through the active theme.',
  product: 'This product\'s page always shows its media, title, price, variant picker, quantity and buy buttons — the locked "Main Product" card below. Hide or reorder its individual items there, or add more sections to customize what surrounds it.',
  category: 'The Category page always shows its products — the locked "Category Product Grid" card below, where you set the columns, sort and filters. Add sections to customize what surrounds it.',
  search: 'The Search page always shows its live results grid — the locked "Search Results" card below. Add sections to customize what surrounds it.',
  cart: 'The Cart page always shows its line items and summary/checkout button — the two locked cards below. Add sections to customize what surrounds them.',
  blogIndex: 'The Blog index always shows your list of posts — the locked "Blog Posts" card below. Add sections to customize what surrounds it.',
  blogArticle: 'Every article always shows its title and body — the locked "Article Content" card below. Add sections to customize what surrounds it.',
};

function SaveButton({ onClick, saving, label }: { onClick: () => void; saving: boolean; label: string }) {
  return (
    <button
      onClick={onClick} disabled={saving}
      className="flex items-center gap-1.5 px-5 py-[9px] rounded-[10px] text-[13px] font-bold text-white border-none cursor-pointer transition-opacity disabled:opacity-60"
      style={{ background: ADMIN_ACCENT }}
    >
      {saving ? <Loader2 size={13} className="animate-spin" /> : null} {label}
    </button>
  );
}

/** Theme 01's own Merchant Visual Customizer — `Online Store → Themes →
 *  Maison → Customize`. Covers every real Maison template (Home, Product,
 *  Collection, Search, Cart, Blog Index, Blog Article), including real
 *  alternate templates for Product/Collection. Reuses the exact same real
 *  section/block editor (`PageSectionsEditor`) and draft/publish/version-
 *  history engine the Pages tool already uses — no parallel editor built. */
/** 409 DRAFT_CONFLICT from a sections save (stale baseUpdatedAt). */
const isDraftConflict = (err: unknown) => (err as { status?: number; apiCode?: string })?.status === 409 && (err as { apiCode?: string }).apiCode === 'DRAFT_CONFLICT';

const DEVICE_IDS = ['desktop', 'tablet', 'mobile'] as const;
const CHROME_IDS = ['announcement', 'header', 'footer'] as const;
/** Everything the editor is looking at lives in the URL query (reload, Back and shared links land in the same place). */
type UrlKey = 'page' | 'template' | 'item' | 'product' | 'collection' | 'blog' | 'article' | 'panel' | 'section' | 'block' | 'device';

/** First URL segment of a customer page on the storefront -> the editor scope that edits it. */
const CUSTOMER_PATHS: Record<string, string> = {
  login: 'login', register: 'register', 'forgot-password': 'forgotPassword', 'reset-password': 'resetPassword', 'verify-otp': 'verifyOtp',
  account: 'account', orders: 'orders', addresses: 'addresses', wishlist: 'wishlist', checkout: 'checkout',
};

export function ThemeCustomizePage() {
  const [sp, setSp] = useSearchParams();
  const urlParam = (k: UrlKey) => sp.get(k) || null;
  // Selection that must be applied once the template it belongs to has loaded.
  const restoreSel = useRef<{ section: string | null; block: string | null } | null>(
    urlParam('section') ? { section: urlParam('section'), block: urlParam('block') } : null);
  const wantTemplate = useRef<string | null>(urlParam('template'));
  const { storeId, loading: storeLoading, store: workspaceStore, refetch: refetchStore } = useStoreWorkspace();
  useEffect(() => { prefetchPreviewData(workspaceStore?.slug); }, [workspaceStore?.slug]);
  useStoreFonts(storeId);
  const toast = useToast();
  const flash = (ok: boolean, text: string, onClick?: () => void) => { if (ok) toast.success(text); else toast.error(text, onClick); };
  // Server paths like `sections.1.settings…` become "Image Banner: …" (see builder/editorErrors.ts).
  /** Error toast that jumps to the section the server complained about. */
  const flashEditorError = (err: unknown, fallback: string) => {
    const info = describeEditorError(err instanceof Error ? err.message : fallback, editor.workingCopy ?? []);
    // No section named in the message: still take the seller to the section they are editing.
    const target = info.sectionId ?? selectedSectionId ?? undefined;
    flash(false, info.text, target ? () => (info.sectionId && info.blockId ? selectPreviewBlock(target, info.blockId) : selectPreviewSection(target)) : undefined);
  };
  const [draftConflict, setDraftConflict] = useState(false);
  /** Someone else changed the draft: tell the user in a toast; clicking it opens the reload choice. */
  const flashConflict = () => flash(false, 'This draft was changed in another tab or by a teammate. Saving is paused.', () => setDraftConflict(true));

  // Fix for a confirmed P0: resolves the URL's `:themeId` to THIS theme's own
  // installed row so every load/save/publish/discard/version call below acts
  // on the selected theme, never silently on whatever's currently active.
  const themeInstance = useResolvedThemeInstance(storeId);
  const installedThemeId = themeInstance.status === 'ready' ? themeInstance.installedThemeId : undefined;

  // Header group (announcement bar + header) and Footer group — edited right
  // here, Shopify-style, on every template. Their draft is the theme's own.
  const hf = useHeaderFooterDraft({ storeId, installedThemeId, ready: themeInstance.status === 'ready', store: workspaceStore, refetchStore });
  const [selectedChrome, setSelectedChrome] = useState<PreviewChromePart | null>(() => CHROME_IDS.find(c => c === urlParam('panel')) ?? null);
  const [hoverSectionId, setHoverSectionId] = useState<string | null>(null);
  // Phones/tablets: one pane at a time (settings or preview), like Shopify's mobile editor.
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');

  const [scope, setScope] = useState<string>(() => urlParam('page') ?? 'home');
  const lastPageScope = useRef('home');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [sectionDrilled, setSectionDrilled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [themeFieldQuery, setThemeFieldQuery] = useState('');
  const paneOpen = !!selectedChrome || sectionDrilled || searchOpen;
  const [paneAnim, setPaneAnim] = useState('');
  const paneFirst = useRef(true);
  useEffect(() => {
    if (paneFirst.current) { paneFirst.current = false; return; }
    setPaneAnim(paneOpen ? 'sx-pane-in-r' : 'sx-pane-in-l');
  }, [paneOpen]);
  if (scope !== 'theme') lastPageScope.current = scope;
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>(() => DEVICE_IDS.find(d => d === urlParam('device')) ?? 'desktop');
  const [discarding, setDiscarding] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);

  // Home AND every real custom Page (Phase 5) are `StorePage` documents —
  // `pages` holds ALL of them from one `apiListStorePages` call; `homePage`/
  // `customPages`/`currentStorePage` below just slice that one list.
  // Every other scope is a real CollectionTemplate row (see `config`,
  // derived below from the active theme's manifest).
  const [pages, setPages] = useState<StorePageData[]>([]);
  // Which real custom page is being edited while `scope === 'pages'` —
  // irrelevant (and untouched) for every other scope. Persists across a
  // scope switch, same convention as `templateKey` below, so coming back to
  // Pages remembers what the seller was last working on.
  const [selectedPageId, setSelectedPageId] = useState<string | null>(() => urlParam('item'));
  const [templateList, setTemplateList] = useState<CollectionTemplateData[]>([]);
  const [templateKey, setTemplateKey] = useState('default');
  const [activeTemplate, setActiveTemplate] = useState<CollectionTemplateData | null>(null);
  const [loading, setLoading] = useState(true);
  const everLoaded = useRef(false);
  const [resourceLoadError, setResourceLoadError] = useState('');
  const [creatingTemplate, setCreatingTemplate] = useState(false);
  const [draftTheme, setDraftTheme] = useState<StoreThemeData | null>(null);
  const [themeSettingsDirty, setThemeSettingsDirty] = useState(false);

  // Phase 5 — Blogs/Articles never change WHICH document the Blog-Index/
  // Blog-Article template edits (still the one shared `activeTemplate` per
  // theme, exactly as Phase 4 built it); a real selected Blog/Article only
  // changes what real data the live preview shows alongside it (see
  // `previewContext` below). `posts` is every real post across every blog —
  // used both as the Article picker's own list and, filtered by
  // `selectedBlogId`, as the Blog Index preview's "recent posts" sample.
  const [blogs, setBlogs] = useState<BlogData[]>([]);
  const [selectedBlogId, setSelectedBlogId] = useState<string | null>(() => urlParam('blog'));
  const [posts, setPosts] = useState<BlogPostData[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(() => urlParam('article'));
  const [selectedArticleDetail, setSelectedArticleDetail] = useState<BlogPostData | null>(null);

  // Phase 9 — Dynamic Sources: Product/Collection Template each need a real
  // picked resource too (previously neither had one at all — Product/
  // Collection Template only ever rendered against synthetic/no data).
  // Same "loaded once, lazily, the first time this scope is visited" and
  // "never overrides a seller's own later pick" conventions as Blogs/
  // Articles above — a capped, un-paginated fetch (same
  // `PRODUCTS_FETCH_LIMIT` precedent `EntityPickerModal` already uses), not
  // a new backend endpoint.
  const [products, setProducts] = useState<{ id: string; label: string }[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(() => urlParam('product'));
  const [collectionsList, setCollectionsList] = useState<{ id: string; label: string }[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(() => urlParam('collection'));
  const [dynamicSourceValues, setDynamicSourceValues] = useState<Record<string, string>>({});

  const editor = useEditorState<Section[]>();
  const chromeDirty = hf.editor.dirty || hf.announcementDirty;
  useThemeEditorUnsavedChanges(scope === 'theme' ? themeSettingsDirty || chromeDirty : editor.dirty || chromeDirty);
  // Undo/redo follow whichever group is open: header/footer or the template.
  const chromeEditing = selectedChrome === 'header' || selectedChrome === 'footer';
  const undoActive = chromeEditing ? hf.editor.undo : editor.undo;
  const redoActive = chromeEditing ? hf.editor.redo : editor.redo;
  useUndoRedoShortcuts(undoActive, redoActive, true);

  // `draftTheme` (fetched below) carries the store's real `themeDefinitionId`
  // once loaded; before that (or if it's ever null) `getThemeManifest` falls
  // back to `DEFAULT_THEME_ID`'s manifest, so this never throws waiting on
  // that fetch.
  const manifest = getThemeManifest(draftTheme?.themeDefinitionId, DEFAULT_THEME_ID);
  const scopeDefs: ThemeTemplateScopeDef[] = manifest.templates;
  const scopeDefsById: Record<string, ThemeTemplateScopeDef> = Object.fromEntries(scopeDefs.map(d => [d.id, d]));
  const activeScopeDef = scope === 'theme' ? null : scopeDefsById[scope] ?? null;
  // `store-page` scopes (Home, and Phase 5's Pages) use the `StorePage` API
  // family below; everything else (including the `theme` sentinel, which
  // has no `activeScopeDef`) uses the `CollectionTemplate` family.
  const isStorePage = activeScopeDef?.resource.kind === 'store-page';
  const isCustomPageScope = activeScopeDef?.resource.kind === 'store-page' && activeScopeDef.resource.pageType === 'custom';
  const config: ResourceConfig | null = activeScopeDef && activeScopeDef.resource.kind === 'collection-template'
    ? { resourceType: activeScopeDef.resource.resourceType, templateKey: activeScopeDef.resource.templateKey, allowAltTemplates: activeScopeDef.resource.allowAltTemplates, previewPicker: activeScopeDef.resource.previewPicker }
    : null;
  /** The template a page scope opens on (changing scope resets to it in the same update, so the URL never sees a stale template). */
  const defaultTemplateOf = (id: string) => { const r = scopeDefsById[id]?.resource; return r && r.kind === 'collection-template' ? r.templateKey : null; };
  const scopeLabel = (s: string) => (s === 'theme' ? 'Theme Settings' : scopeDefsById[s]?.label ?? s);
  // Phase 5 — real derived lists/booleans for the Pages/Blogs/Articles
  // resource pickers and their empty states.
  const homePage = pages.find(p => p.type === 'home') ?? null;
  const customPages = useMemo(() => pages.filter(p => p.type === 'custom'), [pages]);
  const currentStorePage = isCustomPageScope ? customPages.find(p => p._id === selectedPageId) ?? null : homePage;
  const needsBlogPicker = config?.previewPicker === 'blog';
  const needsArticlePicker = config?.previewPicker === 'article';
  // Phase 9 — a real picked Product/Collection is needed for BOTH the live
  // preview (Dynamic Sources resolution) AND, going forward, any other
  // per-instance preview data this template might want — `resourceType`
  // alone (not `previewPicker`, which only Blog/Article scopes set) is
  // enough to tell these two scopes apart from every other one.
  const needsProductPicker = config?.resourceType === 'product';
  const needsCollectionPicker = config?.resourceType === 'collection';

  // Product template preview: the picked product's real name, price, image
  // and description instead of sample copy (Shopify previews a real product).
  const [previewProduct, setPreviewProduct] = useState<CoreSectionPreviewContext['product'] | null>(null);
  useEffect(() => {
    if (!needsProductPicker || !selectedProductId) { setPreviewProduct(null); return; }
    let cancelled = false;
    apiGetMyProductById(selectedProductId)
      .then(res => {
        if (cancelled) return;
        const { product, variants, defaultVariant } = res.data;
        const v = defaultVariant ?? variants?.[0] ?? null;
        // Same formatter the storefront's product cards use.
        const fmt = (n?: number | null) => (n == null ? undefined : `${currencySymbol(v?.currency)} ${fmt2(n)}`);
        const optionValues = Array.from(new Set((variants ?? []).flatMap(x => (x.options ?? []).map(o => String(o.value))))).slice(0, 8);
        setPreviewProduct({
          slug: product.slug,
          name: product.name,
          price: fmt(v?.price),
          compareAtPrice: v?.compareAtPrice && v.price != null && v.compareAtPrice > v.price ? fmt(v.compareAtPrice) : undefined,
          image: product.images?.[0] ?? v?.images?.[0],
          description: product.description,
          sku: v?.sku,
          optionValues,
          rating: (product as { averageRating?: number }).averageRating,
          reviewCount: (product as { totalRatings?: number }).totalRatings,
        });
      })
      .catch(() => { if (!cancelled) setPreviewProduct(null); });
    return () => { cancelled = true; };
  }, [needsProductPicker, selectedProductId]);
  const pagesEmpty = isCustomPageScope && customPages.length === 0;
  const blogsEmpty = needsBlogPicker && blogs.length === 0;
  const articlesEmpty = needsArticlePicker && posts.length === 0;
  // Deliberately NOT gating on "0 products"/"0 collections" the way Pages/
  // Blogs/Articles gate on being empty — Product/Collection Template is a
  // real SHARED template (editable and useful even before the store's
  // first product/collection exists, exactly as it already was before this
  // phase); Dynamic Sources simply has nothing to resolve against yet, the
  // same as a fresh store with no metafield definitions.
  const emptyResourceState = pagesEmpty || blogsEmpty || articlesEmpty;
  // Live working copy while the seller is on the Theme scope — composited
  // into the preview instead of `draftTheme` so every keystroke reflects
  // immediately, same as every section scope already does. `null` while on
  // any other scope, so those fall back to `draftTheme` untouched below.
  const [themeScopePreview, setThemeScopePreview] = useState<StoreThemeData | null>(null);

  // Click-to-select: which section is highlighted, shared between
  // `PageSectionsEditor`'s cards and `ThemeLivePreview`'s clickable
  // sections — either side setting it drives both (see each component's own
  // doc comment for how the id is computed/kept in sync). Cleared whenever
  // the sections being edited change out from under it (scope/template
  // switch), so a stale id never appears to "select" an unrelated section.
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const selectPreviewSection = (sectionId: string) => {
    setMobilePane('edit');
    setSelectedChrome(null);
    setSelectedSectionId(sectionId);
    setSelectedBlockId(null);
  };
  const selectPreviewBlock = (sectionId: string, blockId: string) => {
    setMobilePane('edit');
    setSelectedChrome(null);
    setSelectedSectionId(sectionId);
    setSelectedBlockId(blockId);
  };
  // Header menu labels and footer headings typed straight into the preview.
  const handleChromeEdit = (part: 'header' | 'footer', blockId: string | null, key: string, value: string) => {
    const hd = hf.headerDraft;
    const ft = hf.footerDraft;
    // Dragging the logo / menu inside the preview sets the header layout (same fields as the Layout panel).
    if (part === 'header' && !blockId && ['logoPosition', 'menuPosition', 'navAlignment', 'iconsPosition', 'ctaPosition'].includes(key)) {
      if (!hd) return;
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), [key]: value } }));
      return;
    }
    // Announcement bar moved above / below the header (dragged in the bar).
    if (part === 'header' && !blockId && key === 'announcementPlacement') {
      if (value !== 'above' && value !== 'below') return;
      hf.setAnnouncementForm(prev => ({ ...(prev ?? DEFAULT_ANNOUNCEMENT), placement: value }));
      return;
    }
    // Top strip items: reorder (value "from,to") or move to another zone (value "index,zone").
    if (part === 'header' && !blockId && (key === 'moveTop' || key === 'topZone')) {
      if (!hd) return;
      const items = [...(hd.topBarItems ?? [])];
      const [a, b] = value.split(',');
      const i = Number(a);
      if (!Number.isInteger(i) || i < 0 || i >= items.length) return;
      if (key === 'moveTop') {
        const j = Number(b);
        if (!Number.isInteger(j) || j < 0 || j >= items.length || i === j) return;
        const [m] = items.splice(i, 1);
        items.splice(j, 0, m);
      } else {
        if (!['left', 'center', 'right'].includes(b)) return;
        items[i] = { ...items[i], zone: b as 'left' | 'center' | 'right' };
      }
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), topBarItems: items } }));
      return;
    }
    if (part === 'footer' && !blockId && key === 'showCurrency') {
      if (!ft) return;
      hf.editor.edit(prev => ({ ...prev!, footer: { ...(prev!.footer ?? ft), showCurrency: value === 'true' } }));
      return;
    }
    if (part === 'header' && !blockId && key === 'searchStyle') {
      if (!hd || (value !== 'bar' && value !== 'icon')) return;
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), searchStyle: value } }));
      return;
    }
    // Icon order dragged in the bar (comma list of search / account / wishlist / cart).
    if (part === 'header' && !blockId && key === 'iconsOrder') {
      if (!hd) return;
      const order = value.split(',').filter(k => ['search', 'account', 'wishlist', 'cart'].includes(k));
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), iconsOrder: order } }));
      return;
    }
    // Header items switched on or off from the bar under the preview.
    if (part === 'header' && !blockId && ['showSearch', 'showAccount', 'showWishlist', 'showCart'].includes(key)) {
      if (!hd) return;
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), [key]: value === 'true' } }));
      return;
    }
    if (part === 'header' && !blockId && key === 'cta') {
      if (!hd) return;
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), ...(value === 'on' ? { ctaLabel: hd.ctaLabel?.trim() || 'Book now', ctaLink: hd.ctaLink || '/book' } : { ctaLabel: '' }) } }));
      return;
    }
    // A shared Navigation menu turned into links edited here (the preview already holds its items as header links).
    if (part === 'header' && !blockId && key === 'detachMenu') {
      if (!hd) return;
      let items: Record<string, unknown>[] = [];
      try { const parsed: unknown = JSON.parse(value); if (Array.isArray(parsed)) items = parsed as Record<string, unknown>[]; } catch { return; }
      const blocks = items.slice(0, 50).map((settings, i) => ({ _id: `nav-det-${Date.now()}-${i}`, type: 'nav_link', enabled: true, settings }));
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), menuId: null, blocks: blocks as never } }));
      return;
    }
    // A new menu link typed into the bar (the seller sets where it points from the side panel).
    if (part === 'header' && !blockId && key === 'addNav' && value.trim() && !hd?.menuId) {
      if (!hd) return;
      const created = { _id: `nav-new-${Date.now()}`, type: 'nav_link', enabled: true, settings: { label: value.trim().slice(0, 60), linkType: 'home' } };
      hf.editor.edit(prev => ({ ...prev!, header: { ...(prev!.header ?? hd), blocks: [...(prev!.header ?? hd).blocks, created as never] } }));
      return;
    }
    if (!hd || !ft || !blockId) return;
    if (part === 'header' && (key === 'moveChild' || key === 'removeChild') && !hd.menuId) {
      const at = /^nav-(\d+)$/.exec(blockId);
      const navs = hd.blocks.filter(b => b.type === 'nav_link' && b.enabled !== false);
      const target = at ? navs[Number(at[1])] : undefined;
      const kids = target && Array.isArray(target.settings?.children) ? [...(target.settings.children as unknown[])] : null;
      if (!target || !kids) return;
      const [a, b] = value.split(',').map(Number);
      if (!Number.isInteger(a) || a < 0 || a >= kids.length) return;
      if (key === 'removeChild') kids.splice(a, 1);
      else { if (!Number.isInteger(b) || b < 0 || b >= kids.length || a === b) return; const [m] = kids.splice(a, 1); kids.splice(b, 0, m); }
      hf.editor.edit(prev => ({ ...prev!, header: { ...hd, blocks: hd.blocks.map(x => (x === target ? { ...x, settings: { ...x.settings, children: kids } } : x)) } }));
      return;
    }
    if (part === 'footer' && (key === 'moveBlock' || key === 'moveLink' || key === 'removeLink')) {
      if (key === 'moveBlock') {
        const from = ft.blocks.findIndex(b => b._id === blockId);
        const to = ft.blocks.findIndex(b => b._id === value);
        if (from < 0 || to < 0 || from === to) return;
        const next = [...ft.blocks];
        const [m] = next.splice(from, 1);
        next.splice(to, 0, m);
        hf.editor.edit(prev => ({ ...prev!, footer: { ...ft, blocks: next } }));
        return;
      }
      const col = ft.blocks.find(b => b._id === blockId);
      const links = col && Array.isArray(col.settings?.links) ? [...(col.settings.links as unknown[])] : null;
      if (!col || !links) return;
      const [a, b] = value.split(',').map(Number);
      if (!Number.isInteger(a) || a < 0 || a >= links.length) return;
      if (key === 'removeLink') links.splice(a, 1);
      else { if (!Number.isInteger(b) || b < 0 || b >= links.length || a === b) return; const [m] = links.splice(a, 1); links.splice(b, 0, m); }
      hf.editor.edit(prev => ({ ...prev!, footer: { ...ft, blocks: ft.blocks.map(x => (x === col ? { ...x, settings: { ...x.settings, links } } : x)) } }));
      return;
    }
    if (part === 'header') {
      // A menu link pointed somewhere else (type + page / collection / address); old target keys are cleared.
      if (key === 'setNav' && !hd.menuId) {
        const at = /^nav-(\d+)$/.exec(blockId);
        const navs = hd.blocks.filter(b => b.type === 'nav_link' && b.enabled !== false);
        const target = at ? navs[Number(at[1])] : undefined;
        let patch: Record<string, unknown>;
        try { patch = JSON.parse(value) as Record<string, unknown>; } catch { return; }
        if (!target || !patch || typeof patch !== 'object') return;
        const cleared = { pageSlug: undefined, collectionId: undefined, categoryId: undefined, productId: undefined, url: undefined };
        hf.editor.edit(prev => ({ ...prev!, header: { ...hd, blocks: hd.blocks.map(b => (b === target ? { ...b, settings: { ...b.settings, ...cleared, ...patch } } : b)) } }));
        return;
      }
      if (key === 'removeNav' && !hd.menuId) {
        const at = /^nav-(\d+)$/.exec(blockId);
        const navs = hd.blocks.filter(b => b.type === 'nav_link' && b.enabled !== false);
        const gone = at ? navs[Number(at[1])] : undefined;
        if (!gone) return;
        hf.editor.edit(prev => ({ ...prev!, header: { ...hd, blocks: hd.blocks.filter(b => b !== gone) } }));
        return;
      }
      // Dragging a menu link onto another one reorders the links (only for links typed in the header, not for a shared menu).
      if (key === 'moveTo' && !hd.menuId) {
        const from = /^nav-(\d+)$/.exec(blockId);
        const to = Number(value);
        const navs = hd.blocks.filter(b => b.type === 'nav_link' && b.enabled !== false);
        if (!from || !Number.isInteger(to) || to < 0 || to >= navs.length || Number(from[1]) >= navs.length || Number(from[1]) === to) return;
        const ordered = navs.slice();
        const [moved] = ordered.splice(Number(from[1]), 1);
        ordered.splice(to, 0, moved);
        let k = 0;
        hf.editor.edit(prev => ({ ...prev!, header: { ...hd, blocks: hd.blocks.map(b => (navs.includes(b) ? ordered[k++] : b)) } }));
        return;
      }
      if (hd.menuId) return;
      const m = /^nav-(\d+)$/.exec(blockId);
      if (!m) return;
      const target = hd.blocks.filter(b => b.type === 'nav_link' && b.enabled !== false)[Number(m[1])];
      if (!target) return;
      hf.editor.edit(prev => ({ ...prev!, header: { ...hd, blocks: hd.blocks.map(b => (b === target ? { ...b, settings: { ...b.settings, [key]: value } } : b)) } }));
    } else {
      hf.editor.edit(prev => ({ ...prev!, footer: { ...ft, blocks: ft.blocks.map(b => (b._id === blockId ? { ...b, settings: { ...b.settings, [key]: value } } : b)) } }));
    }
  };
  // Click-to-type in the preview: writes the edited text into the draft like any other edit (undo/redo and autosave apply).
  const handleInlineEdit = (sectionKey: string, blockId: string | null, key: string, value: string) => {
    if (sectionKey === 'header' || sectionKey === 'footer') { handleChromeEdit(sectionKey, blockId, key, value); return; }
    const cur = editor.workingCopy;
    if (!cur) return;
    editor.edit(cur.map((sec, i) => {
      if (String(sec._id ?? i) !== sectionKey) return sec;
      if (!blockId) return { ...sec, settings: { ...sec.settings, [key]: value } };
      return { ...sec, blocks: (sec.blocks ?? []).map((b, bi) => String(b._id ?? bi) === blockId ? { ...b, settings: { ...b.settings, [key]: key === 'column' ? Number(value) : value } } : b) };
    }));
  };
  const selectChrome = (part: PreviewChromePart | null) => {
    if (part) setMobilePane('edit');
    setSelectedChrome(part);
    setSelectedSectionId(null);
    setSelectedBlockId(null);
  };
  useEffect(() => { setSelectedSectionId(null); setSelectedBlockId(null); }, [scope, templateKey]);

  const onThemeScope = scope === 'theme';
  useEffect(() => {
    if (themeInstance.status !== 'ready') return;
    let cancelled = false;
    // Re-read after leaving Theme settings so palettes/colours saved there
    // show up in the section Color scheme selects right away.
    if (onThemeScope) return;
    apiGetStoreTheme(storeId, themeInstance.installedThemeId).then(res => { if (!cancelled) setDraftTheme(res.data); }).catch(() => {});
    return () => { cancelled = true; };
  }, [storeId, themeInstance.status, installedThemeId, onThemeScope]);

  // Phase 8 — this store's real installed apps (+ every catalog app's
  // block definitions, needed to render an installed one's settings form),
  // fetched once and passed straight through to `PageSectionsEditor`'s own
  // "+ Add block" picker for whichever scope/section actually supports
  // them. A fetch failure just means "no app blocks offered this session"
  // — never a hard error for a feature most sections don't even use.
  const [installedApps, setInstalledApps] = useState<AppCatalogEntry[]>([]);
  useEffect(() => { apiListAppCatalog(storeId).then(res => setInstalledApps(res.data)).catch(() => setInstalledApps([])); }, [storeId]);

  const loadPages = useCallback(() => {
    setLoading(true);
    setResourceLoadError('');
    apiListStorePages(storeId, installedThemeId)
      .then(res => {
        setPages(res.data);
        // Default to the first real custom page the first time this scope
        // is visited — never overrides a seller's own later pick.
        setSelectedPageId(prev => (prev && res.data.some(p => p._id === prev) ? prev : res.data.find(p => p.type === 'custom')?._id ?? null));
      })
      .catch(err => setResourceLoadError(err instanceof Error ? err.message : 'Could not load pages.'))
      .finally(() => setLoading(false));
  }, [storeId, installedThemeId]);

  // Phase 5 — loaded once, lazily, the first time either Blog-Index or
  // Blog-Article's scope is visited (both reuse the same real blogs/posts
  // lists for their resource pickers). Never re-fetched on every scope
  // switch between the two.
  const loadBlogsAndPosts = useCallback(() => {
    setLoading(true);
    setResourceLoadError('');
    Promise.all([apiListBlogs(storeId), apiListBlogPosts(storeId)])
      .then(([blogsRes, postsRes]) => {
        setBlogs(blogsRes.data);
        setPosts(postsRes.data);
        setSelectedBlogId(prev => (prev && blogsRes.data.some(b => b._id === prev) ? prev : blogsRes.data[0]?._id ?? null));
        setSelectedArticleId(prev => (prev && postsRes.data.some(p => p._id === prev) ? prev : postsRes.data[0]?._id ?? null));
      })
      .catch(err => setResourceLoadError(err instanceof Error ? err.message : 'Could not load blog content.'))
      .finally(() => setLoading(false));
  }, [storeId]);

  // Phase 9 — same lazy-load-once convention as `loadBlogsAndPosts`.
  const loadProducts = useCallback(() => {
    apiGetStoreInventory(storeId, 1, 200)
      .then(res => {
        const items = res.data.products.map(p => ({ id: p.productId, label: p.name }));
        setProducts(items);
        setSelectedProductId(prev => (prev && items.some(i => i.id === prev) ? prev : items[0]?.id ?? null));
      })
      .catch(() => setProducts([]));
  }, [storeId]);

  const loadCollectionsList = useCallback(() => {
    apiListCollections(storeId)
      .then(res => {
        const items = res.data.map(c => ({ id: c._id, label: c.name }));
        setCollectionsList(items);
        setSelectedCollectionId(prev => (prev && items.some(i => i.id === prev) ? prev : items[0]?.id ?? null));
      })
      .catch(() => setCollectionsList([]));
  }, [storeId]);

  const templateLoadToken = useRef(0);
  // Which template was last requested, so the template-switch effect below does not fetch the same one again.
  const lastTemplateFetch = useRef('');
  const loadResourceTemplates = useCallback((resourceType: ResourceTemplateType, key: string, allowAlt: boolean, wantKey?: string | null) => {
    setLoading(true);
    setResourceLoadError('');
    // Only the latest scope's response may land (a slow earlier scope must not overwrite it).
    const token = ++templateLoadToken.current;
    lastTemplateFetch.current = `${resourceType}:${key}:${installedThemeId}`;
    const listPromise = allowAlt ? apiListResourceTemplates(storeId, resourceType, installedThemeId) : Promise.resolve({ data: [] as CollectionTemplateData[] });
    Promise.all([listPromise, apiGetCollectionTemplate(storeId, resourceType, key, installedThemeId)])
      .then(([listRes, docRes]) => { if (token !== templateLoadToken.current) return; setTemplateList(listRes.data); setActiveTemplate(docRes.data); if (wantKey && wantKey !== key && listRes.data.some(t => t.templateKey === wantKey)) setTemplateKey(wantKey); })
      .catch(err => {
        if (token === templateLoadToken.current) {
          setResourceLoadError(err instanceof Error ? err.message : 'Could not load this template.');
        }
      })
      .finally(() => { if (token === templateLoadToken.current) setLoading(false); });
  }, [storeId, installedThemeId]);

  useEffect(() => {
    if (scope === 'theme') { setLoading(false); return; }
    // Wait for the theme id: loading before it is known fetched everything twice (once without the id, once with it).
    if (!installedThemeId) return;
    if (isStorePage) { loadPages(); return; }
    if (!config) return; // scope not (yet) resolvable against the manifest — nothing to load
    if (config.previewPicker) loadBlogsAndPosts();
    if (config.resourceType === 'product') loadProducts();
    if (config.resourceType === 'collection') loadCollectionsList();
    setTemplateKey(config.templateKey);
    const want = wantTemplate.current;
    wantTemplate.current = null;
    loadResourceTemplates(config.resourceType, config.templateKey, config.allowAltTemplates, want);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, installedThemeId]);

  // Fetches the REAL selected article's title/excerpt for the live preview
  // (see `previewContext` below) — only while on the Blog-Article scope
  // with a real post actually picked.
  useEffect(() => {
    if (!needsArticlePicker || !selectedArticleId) { setSelectedArticleDetail(null); return; }
    apiGetBlogPost(storeId, selectedArticleId).then(res => setSelectedArticleDetail(res.data)).catch(() => setSelectedArticleDetail(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsArticlePicker, selectedArticleId, storeId]);

  // Phase 9 — Dynamic Sources: which real resource type/id (if any) the
  // CURRENT scope represents (see `MetafieldKeyPickerField`'s own doc
  // comment for the full picture). `null` for every scope with no single
  // real resource — Home, Search, Cart, Blog Index, and the Theme sentinel.
  const dynamicSourceOwnerResource: MetafieldOwnerResource | null = isCustomPageScope
    ? 'page'
    : needsProductPicker ? 'product'
    : needsCollectionPicker ? 'collection'
    : needsArticlePicker ? 'article'
    : null;
  const dynamicSourceOwnerId: string | null = isCustomPageScope
    ? selectedPageId
    : needsProductPicker ? selectedProductId
    : needsCollectionPicker ? selectedCollectionId
    : needsArticlePicker ? selectedArticleId
    : null;

  // Real metafield values for whichever resource is picked, resolved
  // exactly the way the real storefront already does (`FashionProductPage.
  // tsx`) — this is what makes the seller's own live preview (below) show a
  // bound paragraph/heading's ACTUAL value instead of always falling back
  // to blank/static, closing the gap this phase's own research found.
  useEffect(() => {
    if (!dynamicSourceOwnerResource || !dynamicSourceOwnerId) { setDynamicSourceValues({}); return; }
    let cancelled = false;
    apiGetPublicMetafieldValues(storeId, dynamicSourceOwnerResource, dynamicSourceOwnerId)
      .then(res => { if (!cancelled) setDynamicSourceValues(Object.fromEntries(res.data.map(v => [`${v.namespace}:${v.key}`, v.value]))); })
      .catch(() => { if (!cancelled) setDynamicSourceValues({}); });
    return () => { cancelled = true; };
  }, [storeId, dynamicSourceOwnerResource, dynamicSourceOwnerId]);

  // Re-fetch the active template doc (not the list) whenever the seller
  // switches which alternate template they're editing (Product/Collection
  // only — the other scopes' `templateKey` never changes from its fixed value).
  useEffect(() => {
    if (!config || !config.allowAltTemplates || !installedThemeId) return;
    const fetchKey = `${config.resourceType}:${templateKey}:${installedThemeId}`;
    if (lastTemplateFetch.current === fetchKey) return; // already requested by the scope loader
    lastTemplateFetch.current = fetchKey;
    // Ignore a response for a template the seller has already switched away
    // from — otherwise it lands late and replaces the doc being edited.
    let cancelled = false;
    apiGetCollectionTemplate(storeId, config.resourceType, templateKey, installedThemeId)
      .then(res => { if (!cancelled) setActiveTemplate(res.data); })
      .catch(() => {});
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, templateKey, installedThemeId]);

  const loadEditor = editor.load;
  useEffect(() => {
    if (isStorePage) {
      if (!currentStorePage) return;
      loadEditor(currentStorePage.sections, currentStorePage.draft?.sections ?? currentStorePage.sections);
    } else {
      if (!activeTemplate) return;
      loadEditor(activeTemplate.sections, activeTemplate.draft?.sections ?? activeTemplate.sections);
    }
  }, [scope, currentStorePage?._id, activeTemplate?._id, activeTemplate?.templateKey, loadEditor]);

  const busy = editor.phase === 'saving' || editor.phase === 'publishing' || discarding
    || hf.editor.phase === 'saving' || hf.editor.phase === 'publishing' || hf.discarding;

  // After switching the alternate template, the editor still holds the OLD
  // template's sections until the new one is fetched — saving in that window
  // would write them into the newly selected template. Block it.
  // While another page is still loading the editor keeps showing the previous one (no full-screen skeleton), so saving is blocked too.
  const templateSwitchPending = (!isStorePage && !!config && !!activeTemplate && activeTemplate.templateKey !== templateKey) || (loading && scope !== 'theme');

  // An unknown `?page=` in the URL falls back to Home.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- URL input is validated against the manifest
  useEffect(() => { if (scope !== 'theme' && !activeScopeDef) setScope('home'); }, [scope, activeScopeDef]);

  // Re-select the section/block from the URL once the template it belongs to has loaded; a missing one is dropped silently.
  useEffect(() => {
    const want = restoreSel.current;
    if (!want || loading || templateSwitchPending || !editor.workingCopy) return;
    restoreSel.current = null;
    const exists = editor.workingCopy.some((sec, i) => String(sec._id ?? i) === want.section);
    if (exists && want.section) { setSelectedSectionId(want.section); setSelectedBlockId(want.block); }
  }, [loading, templateSwitchPending, editor.workingCopy]);

  // State -> URL. Page / template changes add a history entry (so Back goes one step back); everything else replaces it.
  useEffect(() => {
    const pending = restoreSel.current;
    const rt = config?.resourceType;
    const next = new URLSearchParams();
    const put = (k: UrlKey, v: string | null | undefined) => { if (v) next.set(k, v); };
    if (scope !== 'home') put('page', scope);
    if (config?.allowAltTemplates && templateKey !== config.templateKey) put('template', templateKey);
    if (isCustomPageScope) put('item', selectedPageId);
    if (rt === 'product') put('product', selectedProductId);
    if (rt === 'collection') put('collection', selectedCollectionId);
    if (config?.previewPicker) { put('blog', selectedBlogId); put('article', selectedArticleId); }
    put('panel', selectedChrome);
    put('section', pending ? pending.section : selectedSectionId);
    put('block', pending ? pending.block : selectedBlockId);
    if (device !== 'desktop') put('device', device);
    if (next.toString() === sp.toString()) return;
    setSp(next, { replace: next.get('page') === sp.get('page') });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, templateKey, selectedPageId, selectedProductId, selectedCollectionId, selectedBlogId, selectedArticleId, selectedChrome, selectedSectionId, selectedBlockId, device, isCustomPageScope, config?.resourceType]);

  // URL -> state, for Back / Forward and edited links (mirrors the URL into state on purpose).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const page = sp.get('page') ?? 'home';
    const tpl = sp.get('template') ?? config?.templateKey ?? templateKey;
    const scopeChanged = page !== scope;
    if (scopeChanged) { wantTemplate.current = sp.get('template'); setTemplateKey(defaultTemplateOf(page) ?? 'default'); setScope(page); }
    else if (config?.allowAltTemplates && tpl !== templateKey) setTemplateKey(tpl);
    const dev = DEVICE_IDS.find(d => d === sp.get('device')) ?? 'desktop';
    if (dev !== device) setDevice(dev);
    const panel = CHROME_IDS.find(c => c === sp.get('panel')) ?? null;
    if (panel !== selectedChrome) setSelectedChrome(panel);
    const sec = sp.get('section');
    const blk = sp.get('block');
    if (scopeChanged || (config?.allowAltTemplates && tpl !== templateKey)) {
      if (sec) restoreSel.current = { section: sec, block: blk };
    } else if (sec !== selectedSectionId || blk !== selectedBlockId) {
      setSelectedSectionId(sec); setSelectedBlockId(blk);
    }
    const adopt = (k: UrlKey, cur: string | null, set: (v: string) => void) => { const v = sp.get(k); if (v && v !== cur) set(v); };
    adopt('item', selectedPageId, setSelectedPageId);
    adopt('product', selectedProductId, setSelectedProductId);
    adopt('collection', selectedCollectionId, setSelectedCollectionId);
    adopt('blog', selectedBlogId, setSelectedBlogId);
    adopt('article', selectedArticleId, setSelectedArticleId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* Saves go one at a time, each with the NEWEST `updatedAt` the server gave us.
   * Before, two saves close together (typing in the preview, autosave, a drag)
   * both sent the same stale `updatedAt`; the second one hit a false
   * "draft changed in another tab" 409 and pausing saving. */
  const saveChain = useRef<Promise<unknown>>(Promise.resolve());
  const runSerial = <T,>(task: () => Promise<T>): Promise<T> => {
    const next = saveChain.current.then(task, task);
    saveChain.current = next.catch(() => undefined);
    return next;
  };
  const pageStamp = useRef<{ id: string; at?: string } | null>(null);
  const tplStamp = useRef<{ key: string; at?: string } | null>(null);
  const tplKeyNow = config ? `${config.resourceType}|${templateKey}|${installedThemeId ?? ''}` : '';
  useEffect(() => {
    if (currentStorePage) pageStamp.current = { id: currentStorePage._id, at: currentStorePage.updatedAt };
  }, [currentStorePage?._id, currentStorePage?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (activeTemplate) tplStamp.current = { key: tplKeyNow, at: activeTemplate.updatedAt };
  }, [activeTemplate?.updatedAt, tplKeyNow]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageBase = (id: string, fallback?: string) => (pageStamp.current?.id === id ? pageStamp.current.at : fallback);
  const tplBase = () => (tplStamp.current?.key === tplKeyNow ? tplStamp.current.at : activeTemplate?.updatedAt);
  const savePageSections = (page: StorePageData, sections: Section[]) => runSerial(async () => {
    const res = await apiUpdateStorePageSections(storeId, page._id, sections, installedThemeId, pageBase(page._id, page.updatedAt));
    pageStamp.current = { id: res.data._id, at: res.data.updatedAt };
    return res;
  });
  const saveTemplateSections = (sections: Section[]) => runSerial(async () => {
    const res = await apiUpdateCollectionTemplateSections(storeId, sections, config!.resourceType, templateKey, installedThemeId, tplBase());
    tplStamp.current = { key: tplKeyNow, at: res.data.updatedAt };
    return res;
  });

  /** Conflict recovery: re-fetch the page/template and replace the editor's working copy with the server draft. */
  const reloadDraftFromServer = async () => {
    setDraftConflict(false);
    try {
      if (isStorePage) {
        const res = await apiListStorePages(storeId, installedThemeId);
        setPages(res.data);
        const fresh = res.data.find(p => p._id === currentStorePage?._id);
        if (fresh) loadEditor(fresh.sections, fresh.draft?.sections ?? fresh.sections);
      } else {
        const res = await apiGetCollectionTemplate(storeId, config!.resourceType, templateKey, installedThemeId);
        setActiveTemplate(res.data);
        loadEditor(res.data.sections, res.data.draft?.sections ?? res.data.sections);
      }
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to reload.');
    }
  };

  // `silent` = autosave: no success toast, and no complaint while a template is still loading.
  const handleSave = async (_event?: unknown, silent = false) => {
    if (!editor.workingCopy) return;
    if (templateSwitchPending) { if (!silent) flash(false, 'Template is still loading — try again in a moment.'); return; }
    // Header/footer are their own (theme) draft — saved on their own so a
    // template save problem never loses them.
    if (hf.editor.dirty) {
      try { await hf.save(); } catch (err) { flash(false, err instanceof Error ? err.message : 'Failed to save the header/footer.', () => selectChrome('header')); return; }
    }
    // The announcement bar is a draft too: saved with the rest, live only on Publish.
    if (hf.announcementDirty) {
      try { await hf.saveAnnouncement(); } catch (err) { flash(false, err instanceof Error ? err.message : 'Failed to save the announcement bar.', () => selectChrome('announcement')); return; }
    }
    if (!editor.dirty) {
      if (silent) return;
      flash(true, 'Draft saved — Publish to make it live.');
      return;
    }
    const sentCopy = editor.workingCopy;
    editor.markSaving();
    try {
      if (isStorePage) {
        if (!currentStorePage) return;
        const res = await savePageSections(currentStorePage, sentCopy);
        setPages(prev => prev.map(p => p._id === res.data._id ? res.data : p));
        editor.markSaved(res.data.draft.sections, sentCopy);
      } else {
        const res = await saveTemplateSections(sentCopy);
        setActiveTemplate(res.data);
        editor.markSaved(res.data.draft.sections, sentCopy);
      }
      if (!silent) flash(true, 'Draft saved — Publish to make it live.');
    } catch (err) {
      editor.markSaveError(err instanceof Error ? err.message : 'Failed to save.');
      if (isDraftConflict(err)) { flashConflict(); return; }
      flashEditorError(err, 'Failed to save.');
    }
  };

  const autosaveBusy = editor.phase === 'saving' || editor.phase === 'publishing' || hf.editor.phase === 'saving' || hf.editor.phase === 'publishing';
  const autosaveFailed = editor.phase === 'error' || hf.editor.phase === 'error';
  useAutosave({
    active: scope !== 'theme' && (editor.dirty || hf.editor.dirty) && !autosaveBusy && !autosaveFailed,
    version: [editor.workingCopy, hf.editor.workingCopy],
    save: () => { void handleSave(undefined, true); },
  });

  const handlePersist = async (next: Section[]) => {
    // Real bug found in Phase 11 QA: `onChange(next)` (the caller's own
    // optimistic local update) already ran by the time this fires — this
    // function's closure still holds the PRE-change `editor.workingCopy`
    // (React hasn't re-rendered yet), which is exactly what a failed
    // persist needs to roll back to. Without this, a removal the server
    // rejects (e.g. a sibling block left with an invalid required field)
    // stayed "removed" in the editor while the real saved draft never
    // changed — a real, confusing local/server divergence, not just a
    // missed toast.
    const rollbackTo = editor.workingCopy;
    if (templateSwitchPending) return;
    try {
      if (isStorePage) {
        if (!currentStorePage) return;
        const res = await savePageSections(currentStorePage, next);
        setPages(prev => prev.map(p => p._id === res.data._id ? res.data : p));
        editor.markSaved(res.data.draft.sections, next);
      } else {
        const res = await saveTemplateSections(next);
        setActiveTemplate(res.data);
        editor.markSaved(res.data.draft.sections, next);
      }
    } catch (err) {
      if (isDraftConflict(err)) { flashConflict(); return; }
      if (rollbackTo) editor.discardDraft(rollbackTo);
      flashEditorError(err, 'Failed to save.');
    }
  };

  const handlePublish = async () => {
    if (templateSwitchPending) { flash(false, 'Template is still loading — try again in a moment.'); return; }
    editor.markPublishing();
    try {
      // Publish must never republish a stale backend draft — if there's a
      // local edit that hasn't been saved yet, persist it first so Publish
      // always promotes exactly what the merchant currently sees.
      if (editor.dirty && editor.workingCopy) {
        if (isStorePage) {
          if (!currentStorePage) return;
          const saved = await savePageSections(currentStorePage, editor.workingCopy);
          setPages(prev => prev.map(p => p._id === saved.data._id ? saved.data : p));
        } else {
          const saved = await saveTemplateSections(editor.workingCopy);
          setActiveTemplate(saved.data);
        }
      }
      if (isStorePage) {
        if (!currentStorePage) return;
        const res = await apiPublishStorePage(storeId, currentStorePage._id, installedThemeId);
        setPages(prev => prev.map(p => p._id === res.data._id ? res.data : p));
        editor.markPublished(res.data.sections);
      } else {
        const res = await apiPublishCollectionTemplate(storeId, config!.resourceType, templateKey, installedThemeId);
        setActiveTemplate(res.data);
        editor.markPublished(res.data.sections);
      }
      // One Publish, like Shopify: header/footer (theme draft) and the
      // announcement bar go live together with the template.
      if (hf.editor.dirty || hf.editor.hasUnpublishedChanges) await hf.publish();
      if (hf.announcementUnpublished) await hf.publishAnnouncement();
      flash(true, 'Published — your storefront is now live with these changes.');
    } catch (err) {
      editor.markPublishError(err instanceof Error ? err.message : 'Failed to publish.');
      if (isDraftConflict(err)) { flashConflict(); return; }
      flashEditorError(err, 'Failed to publish.');
    }
  };

  const handleDiscard = async () => {
    setDiscarding(true);
    try {
      if (isStorePage) {
        if (!currentStorePage) return;
        const res = await apiRevertStorePageDraft(storeId, currentStorePage._id, installedThemeId);
        setPages(prev => prev.map(p => p._id === res.data._id ? res.data : p));
        editor.discardDraft(res.data.draft.sections);
      } else {
        const res = await apiRevertCollectionTemplateDraft(storeId, config!.resourceType, templateKey, installedThemeId);
        setActiveTemplate(res.data);
        editor.discardDraft(res.data.draft.sections);
      }
      if (hf.editor.hasUnpublishedChanges || hf.editor.dirty) await hf.discard();
      await hf.discardAnnouncement();
      flash(true, 'Draft discarded — reverted to your published version.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to discard draft.');
    } finally {
      setDiscarding(false);
    }
  };

  // Pending "leave the current edits" action, confirmed via `UnsavedChangesDialog`.
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const hasLocalChanges = scope === 'theme' ? themeSettingsDirty : editor.dirty;

  const discardLocalChanges = () => {
    if (scope === 'theme') {
      setThemeSettingsDirty(false);
    } else {
      const savedDraft = isStorePage ? currentStorePage?.draft?.sections : activeTemplate?.draft?.sections;
      if (savedDraft) editor.discardDraft(savedDraft);
    }
  };

  const guardUnsaved = (proceed: () => void) => {
    if (busy) return; // never switch away while a save/publish is in flight (its response would land on the wrong doc)
    if (!hasLocalChanges) { proceed(); return; }
    setPendingLeave(() => proceed);
  };

  const changeScope = (nextScope: string) => guardUnsaved(() => { setTemplateKey(defaultTemplateOf(nextScope) ?? 'default'); setScope(nextScope); });
  const changeTemplateKey = (key: string) => guardUnsaved(() => setTemplateKey(key));

  /** A link clicked in the preview opens the page it points to, like on the live store:
   *  /about -> that page, /product/x -> Product (with that product), /collections/x, /blog/x, /cart, /login ... */
  const handlePreviewNavigate = (rawPath: string) => {
    const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const seg = rawPath.split(/[?#]/)[0].split('/').filter(Boolean);
    // a store served under a language folder ("/ur/about") links with that folder first
    if (seg[0] && /^[a-z]{2}(-[a-z]{2,4})?$/i.test(seg[0]) && seg.length > 1 && !scopeDefsById[seg[0]] && !CUSTOMER_PATHS[seg[0]]) seg.shift();
    const first = seg[0]?.toLowerCase();
    const rest = seg.slice(1).map(s => s.toLowerCase());
    const open = (id: string, after?: () => void) => {
      if (!scopeDefsById[id]) return false;
      if (id === scope) { after?.(); return true; }
      guardUnsaved(() => { setTemplateKey(defaultTemplateOf(id) ?? 'default'); setScope(id); after?.(); });
      return true;
    };
    let ok = false;
    if (!first) ok = open('home');
    else if (first === 'product' || first === 'products') {
      const hit = rest[0] ? products.find(p => slugOf(p.label) === rest[0]) : undefined;
      ok = open('product', hit ? () => setSelectedProductId(hit.id) : undefined);
    } else if (first === 'collections' || first === 'collection') {
      const hit = rest[0] ? collectionsList.find(c => slugOf(c.label) === rest[0]) : undefined;
      ok = open('collection', hit ? () => setSelectedCollectionId(hit.id) : undefined);
    } else if (first === 'category') ok = open('category');
    else if (first === 'cart') ok = open('cart');
    else if (first === 'search') ok = open('search');
    else if (first === 'blog' || first === 'blogs') {
      const slug = rest[rest.length - 1];
      const post = slug ? posts.find(p => p.slug?.toLowerCase() === slug) : undefined;
      ok = post ? open('blogArticle', () => setSelectedArticleId(post._id)) : open('blogIndex');
    } else if (CUSTOMER_PATHS[first]) {
      ok = open(first === 'orders' && rest.length ? 'orderDetail' : CUSTOMER_PATHS[first]);
    } else if (seg.length === 1) {
      const page = customPages.find(p => p.slug?.toLowerCase() === first);
      if (page) ok = open('pages', () => setSelectedPageId(page._id));
    }
    if (!ok) toast.info('This page is not editable in the theme editor.');
  };

  const openVersions = () => {
    setVersionsOpen(true);
    setVersionsLoading(true);
    const req = isStorePage
      ? (currentStorePage ? apiListStorePageVersions(storeId, currentStorePage._id, installedThemeId) : Promise.resolve({ data: [] as VersionRow[] }))
      : apiListCollectionTemplateVersions(storeId, config!.resourceType, templateKey, installedThemeId);
    req.then(res => setVersions(res.data)).catch(() => setVersions([])).finally(() => setVersionsLoading(false));
  };

  const restoreVersion = async (versionId: string) => {
    setRestoringVersionId(versionId);
    try {
      if (isStorePage) {
        if (!currentStorePage) return;
        const res = await apiRestoreStorePageVersion(storeId, currentStorePage._id, versionId, installedThemeId);
        setPages(prev => prev.map(p => p._id === res.data._id ? res.data : p));
        editor.discardDraft(res.data.draft.sections);
      } else {
        const res = await apiRestoreCollectionTemplateVersion(storeId, versionId, config!.resourceType, templateKey, installedThemeId);
        setActiveTemplate(res.data);
        editor.discardDraft(res.data.draft.sections);
      }
      setVersionsOpen(false);
      flash(true, 'Version restored to your draft — review it, then Publish.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to restore version.');
    } finally {
      setRestoringVersionId(null);
    }
  };

  // Alternate templates can be deleted (never "Default"); products/collections
  // using it fall back to Default.
  const [confirmDeleteTemplate, setConfirmDeleteTemplate] = useState(false);
  const handleDeleteTemplate = async () => {
    if (!config || templateKey === 'default') return;
    setConfirmDeleteTemplate(false);
    try {
      await apiDeleteResourceTemplate(storeId, config.resourceType, templateKey, installedThemeId);
      const listRes = await apiListResourceTemplates(storeId, config.resourceType, installedThemeId);
      setTemplateList(listRes.data);
      setTemplateKey('default');
      flash(true, 'Template deleted. Items that used it now use Default.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to delete template.');
    }
  };

  const handleRenameTemplate = async () => {
    if (!config || templateKey === 'default') return;
    const current = templateList.find(t => t.templateKey === templateKey)?.name ?? templateKey;
    const name = window.prompt('Rename this template:', current);
    if (!name?.trim() || name.trim() === current) return;
    try {
      await apiRenameResourceTemplate(storeId, config.resourceType, templateKey, name.trim(), installedThemeId);
      const listRes = await apiListResourceTemplates(storeId, config.resourceType, installedThemeId);
      setTemplateList(listRes.data);
      flash(true, 'Template renamed.');
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to rename template.');
    }
  };

  const handleCreateTemplate = async () => {
    if (!config) return;
    const name = window.prompt(`Name your new ${scopeLabel(scope)} template (e.g. "Featured"):`);
    if (!name?.trim()) return;
    const key = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `template-${Date.now()}`;
    setCreatingTemplate(true);
    try {
      await apiCreateResourceTemplate(storeId, config.resourceType, { name: name.trim(), templateKey: key, cloneFromTemplateKey: templateKey }, installedThemeId);
      const listRes = await apiListResourceTemplates(storeId, config.resourceType, installedThemeId);
      setTemplateList(listRes.data);
      setTemplateKey(key);
      flash(true, `"${name.trim()}" template created.`);
    } catch (err) {
      flash(false, err instanceof Error ? err.message : 'Failed to create template.');
    } finally {
      setCreatingTemplate(false);
    }
  };

  // Link pickers ("A page…") list Home + every custom page, whatever scope is
  // open — `pages` above is only loaded on the Pages scope.
  const [linkPages, setLinkPages] = useState<StorePageData[]>([]);
  useEffect(() => {
    // Only needed outside page scopes (those already load the pages list themselves).
    if (!installedThemeId || isStorePage) return;
    apiListStorePages(storeId, installedThemeId).then(res => setLinkPages(res.data)).catch(() => setLinkPages([]));
  }, [storeId, installedThemeId, isStorePage]);
  const pageOptions = useMemo(() => [
    { slug: '', title: 'Home' },
    ...(pages.length ? pages : linkPages).filter(p => p.type === 'custom').map(p => ({ slug: p.slug, title: p.title })),
  ], [pages, linkPages]);

  // Warm the browser cache with every picture the sections use, so the preview shows them at once instead of loading them one by one.
  useEffect(() => {
    const urls = new Set<string>();
    const walk = (v: unknown, depth: number) => {
      if (depth > 6 || v == null) return;
      if (typeof v === 'string') { if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif|avif|svg)(\?\S*)?$/i.test(v) || /^https?:\/\/res\.cloudinary\.com\//i.test(v)) urls.add(v); return; }
      if (Array.isArray(v)) { v.forEach(x => walk(x, depth + 1)); return; }
      if (typeof v === 'object') Object.values(v as Record<string, unknown>).forEach(x => walk(x, depth + 1));
    };
    walk(editor.workingCopy, 0);
    urls.forEach(u => { if (!PRELOADED_IMAGES.has(u) && PRELOADED_IMAGES.size < 400) { PRELOADED_IMAGES.add(u); const img = new Image(); img.decoding = 'async'; img.src = u; } });
  }, [editor.workingCopy]);

  // Full-screen skeleton only for the very first load; later page switches keep the editor on screen.
  if (!storeLoading && themeInstance.status !== 'loading' && !loading) everLoaded.current = true;
  if (storeLoading || themeInstance.status === 'loading' || (loading && !everLoaded.current)) {
    return (
      <div className="p-7 flex flex-col gap-4">
        <SkeletonBox width={240} height={22} rounded="6px" />
        <SkeletonBox height={400} rounded="16px" />
      </div>
    );
  }

  // Safe rejection for an invalid/uninstalled/cross-store theme id — never
  // silently falls back to editing whichever theme happens to be active.
  if (themeInstance.status === 'not-found') {
    return (
      <div className="flex flex-col items-center justify-center gap-3 text-center py-24 px-6">
        <p className="text-[14px] font-bold text-charcoal">This theme isn't installed on this store.</p>
        <Link to={`/store/${storeId}/online-store/themes`} className="text-[13px] font-semibold no-underline" style={{ color: '#D97757' }}>
          Back to Themes
        </Link>
      </div>
    );
  }

  // For a custom-page scope with no pages at all, or a blog/article scope
  // with nothing to pick, `emptyResourceState` (computed above) takes over
  // the render entirely — `docMissing` only ever fires for a genuine load
  // failure now, not "nothing exists yet" (which has its own real empty
  // state below, per Phase 5's requirement 8).
  const docMissing = scope === 'theme' || emptyResourceState ? false : isStorePage ? !currentStorePage : !activeTemplate;
  const retryResourceLoad = () => {
    if (isStorePage) {
      loadPages();
      return;
    }
    if (config?.previewPicker) loadBlogsAndPosts();
    if (config) loadResourceTemplates(config.resourceType, templateKey, config.allowAltTemplates);
  };
  const baseDraftTheme = scope === 'theme' && themeScopePreview ? themeScopePreview : draftTheme;
  // The preview always shows the CURRENT header/footer edits too.
  const effectiveDraftTheme: StoreThemeData | null = baseDraftTheme && hf.headerDraft && hf.footerDraft
    ? { ...baseDraftTheme, draft: { ...baseDraftTheme.draft, header: hf.headerDraft, footer: hf.footerDraft } }
    : baseDraftTheme;
  // Theme settings preview shows the real home page, not an empty body.
  const homeSource = (pages.length ? pages : linkPages).find(p => p.type === 'home');
  const homeDraftSections: Section[] = homeSource?.draft?.sections ?? homeSource?.sections ?? [];
  const chromeError = (msg: string) => flash(false, msg);
  const anyDirty = editor.dirty || chromeDirty;
  const anyUnpublished = editor.hasUnpublishedChanges || hf.editor.hasUnpublishedChanges || hf.announcementUnpublished;
  const toggleChrome = (part: PreviewChromePart) => selectChrome(selectedChrome === part ? null : part);
  const chromeGroup = (part: PreviewChromePart) => {
    if (part === 'announcement') {
      if (!manifest.supportsAnnouncementBar) return null;
      return (
        <ChromeGroupCard title="Announcement bar" subtitle={hf.announcementForm?.isActive ? (hf.announcementForm.message || 'On') : 'Off'}
          icon={<Megaphone size={15} />} open={selectedChrome === 'announcement'} onToggle={() => toggleChrome('announcement')}>
          <p className="text-[11.5px] text-slate mb-3">Shown on every page. Changes go live when you Publish.</p>
          <AnnouncementForm value={hf.announcementForm ?? DEFAULT_ANNOUNCEMENT} onChange={hf.setAnnouncementForm} />
        </ChromeGroupCard>
      );
    }
    const isHeader = part === 'header';
    return (
      <ChromeGroupCard title={isHeader ? 'Header' : 'Footer'}
        subtitle={isHeader ? 'Logo, menu, icons and layout' : 'Columns, newsletter, social and copyright'}
        icon={isHeader ? <PanelTop size={15} /> : <PanelBottom size={15} />}
        open={selectedChrome === part} onToggle={() => toggleChrome(part)}>
        {hf.loadError
          ? <ChromeLoadError message={hf.loadError} onRetry={hf.reload} />
          : hf.loading || !hf.headerDraft
            ? <SkeletonBox height={120} rounded="10px" />
            : isHeader ? <HeaderEditor hf={hf} storeId={storeId} onError={chromeError} supports={manifest.supportedHeaderOptions} choices={manifest.headerOptionChoices} /> : <FooterEditor hf={hf} storeId={storeId} onError={chromeError} supports={manifest.supportedFooterOptions} />}
      </ChromeGroupCard>
    );
  };
  // The preview PANEL's own background — resolved against the real active
  // theme (not hardcoded to Maison) so the frame around the embedded
  // storefront preview matches whichever theme is actually being edited,
  // instead of showing Maison's background color behind another theme preview.
  const previewPanelBg = getThemePreviewComponents(effectiveDraftTheme?.themeDefinitionId, DEFAULT_THEME_ID).theme.colors.bg;
  // The real active theme's own registered section types — NOT
  // `effectiveDraftTheme` (which briefly swaps to a theme-settings-only
  // preview while scope === 'theme'), since "which sections can I add" is a
  // property of the store's actual theme, unrelated to which scope's colors
  // are being previewed right now. See `AddSectionModal`'s own doc comment
  // for the bug this closes (another theme could "add" Video/Drop Countdown and have
  // them silently render as nothing).
  const supportedSectionTypes = getThemePreviewComponents(draftTheme?.themeDefinitionId, DEFAULT_THEME_ID).supportedSectionTypes;
  const effectiveSupportedSectionTypes: SectionType[] | undefined = supportedSectionTypes;

  // Phase 5 — real data for whichever Blog/Article is currently picked,
  // fed into the live preview's `blog_post_list`/`article_content` core
  // sections (see `CoreSectionPreviewContext`). `undefined` for every other
  // scope, or before anything's loaded/picked yet.
  const previewContext: CoreSectionPreviewContext | undefined = needsBlogPicker
    ? (() => {
        const blog = blogs.find(b => b._id === selectedBlogId);
        if (!blog) return undefined;
        const recentPostTitles = posts.filter(p => p.blogId === blog._id).slice(0, 3).map(p => p.title);
        return { blogName: blog.title, recentPostTitles };
      })()
    : needsArticlePicker && selectedArticleDetail
      ? { articleTitle: selectedArticleDetail.title, articleExcerpt: selectedArticleDetail.excerpt }
      : needsProductPicker && previewProduct
        ? { product: previewProduct }
        : PREVIEW_PAGE_SCOPES.includes(scope) && workspaceStore
          ? { formPreview: { pageKey: scope, themeId: draftTheme?.themeDefinitionId ?? undefined, settings: { checkoutForm: workspaceStore.checkoutForm, checkoutLabels: workspaceStore.checkoutLabels, checkoutFields: workspaceStore.checkoutFields, checkoutThankYou: workspaceStore.checkoutThankYou, cartSettings: workspaceStore.cartSettings } } }
          : undefined;

  return (
    <div className="bg-[#FAF9F5] min-h-full relative lg:fixed lg:inset-0 lg:z-30 lg:flex lg:flex-col">
      {loading && scope !== 'theme' && (
        <div aria-hidden className="absolute top-0 left-0 right-0 h-[2px] z-50 overflow-hidden bg-transparent">
          <div className="h-full w-1/3 bg-[#D97757] animate-pulse" />
        </div>
      )}
      <EditorTopBar
        exitInRail
        exitTo={`/store/${storeId}/online-store/themes`}
        title={`Customize — ${manifest.name}`}
        subtitle="Edits save to a draft — nothing goes live until you Publish."
      >
        {
          // Two groups: the left one scrolls horizontally on narrow screens
          // (min-w-0 + overflow-x-auto lets it actually shrink instead of
          // pushing the page wide); Save Draft/Publish/Discard stay in their
          // own shrink-0 group so they're always reachable without scrolling,
          // even on a 390px viewport. The whole cluster still wraps beneath
          // the title if there's truly no room for either group at all.
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <PreviewButton storeId={storeId} installedThemeId={installedThemeId} page={scope !== 'theme' ? { label: scopeLabel(scope), sections: editor.workingCopy ?? [] } : null} />
            <div className="flex items-center gap-2 overflow-x-auto min-w-0 py-0.5" style={{ scrollbarWidth: 'none' }}>
              <ScopePicker scopeDefs={scopeDefs} scope={scope} onChange={changeScope} currentLabel={scopeLabel(scope)} />

              {isCustomPageScope && (
                <ResourcePicker
                  items={customPages.map(p => ({ id: p._id, label: p.title }))}
                  valueId={selectedPageId}
                  onChange={id => guardUnsaved(() => setSelectedPageId(id))}
                  placeholder="Choose a page…"
                />
              )}
              {needsProductPicker && (
                <ResourcePicker
                  items={products}
                  valueId={selectedProductId}
                  onChange={setSelectedProductId}
                  placeholder="Choose a product to preview…"
                />
              )}
              {needsCollectionPicker && (
                <ResourcePicker
                  items={collectionsList}
                  valueId={selectedCollectionId}
                  onChange={setSelectedCollectionId}
                  placeholder="Choose a collection to preview…"
                />
              )}
              {needsBlogPicker && (
                <ResourcePicker
                  items={blogs.map(b => ({ id: b._id, label: b.title }))}
                  valueId={selectedBlogId}
                  onChange={setSelectedBlogId}
                  placeholder="Choose a blog…"
                />
              )}
              {needsArticlePicker && (
                <ResourcePicker
                  items={posts.map(p => ({ id: p._id, label: p.status === 'published' ? p.title : `${p.title} (${p.status})` }))}
                  valueId={selectedArticleId}
                  onChange={setSelectedArticleId}
                  placeholder="Choose an article…"
                />
              )}
              {(isCustomPageScope || needsBlogPicker || needsArticlePicker) && (
                <Link
                  to={`/store/${storeId}/online-store/${isCustomPageScope ? 'pages' : 'blog'}`}
                  target="_blank"
                  className="shrink-0 flex items-center gap-1 text-[12px] font-semibold no-underline whitespace-nowrap"
                  style={{ color: '#D97757' }}
                  title="Opens in a new tab — your unsaved draft here is preserved."
                >
                  Manage {isCustomPageScope ? 'Pages' : 'Blog'} <ExternalLink size={12} />
                </Link>
              )}

              {config?.allowAltTemplates && (
                <>
                  <Select value={templateKey} onChange={e => changeTemplateKey(e.target.value)} wrapperClassName="shrink-0">
                    {templateList.length === 0 && <option value="default">Default</option>}
                    {templateList.map(tpl => <option key={tpl.templateKey} value={tpl.templateKey}>{tpl.name}</option>)}
                  </Select>
                  <button onClick={handleCreateTemplate} disabled={creatingTemplate} title="New Template" className="shrink-0 p-2 rounded-lg border border-bone bg-white text-charcoal disabled:opacity-60 cursor-pointer">
                    {creatingTemplate ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                  </button>
                  {templateKey !== 'default' && (
                    <button onClick={() => { void handleRenameTemplate(); }} title="Rename this template" aria-label="Rename this template" className="shrink-0 p-2 rounded-lg border border-bone bg-white text-charcoal cursor-pointer">
                      <Pencil size={15} />
                    </button>
                  )}
                  {templateKey !== 'default' && (
                    <button onClick={() => setConfirmDeleteTemplate(true)} title="Delete this template" aria-label="Delete this template" className="shrink-0 p-2 rounded-lg border border-bone bg-white text-error cursor-pointer">
                      <Trash2 size={15} />
                    </button>
                  )}
                </>
              )}

              <div className="shrink-0 flex items-center gap-1 border border-bone rounded-lg p-1 bg-white mr-1">
                {(['desktop', 'tablet', 'mobile'] as const).map(d => {
                  const Icon = d === 'desktop' ? Monitor : d === 'tablet' ? Tablet : Smartphone;
                  return (
                    <button key={d} type="button" onClick={() => setDevice(d)} aria-label={d}
                      className="p-1.5 rounded-md border-none cursor-pointer"
                      style={{ background: device === d ? '#F1EDE5' : 'transparent', color: device === d ? '#161412' : '#8C8A82' }}>
                      <Icon size={15} />
                    </button>
                  );
                })}
              </div>

              {/* Theme scope owns its own Undo/Redo/Version-History/Discard/
                 Save/Publish (see `ThemeSettingsPanel`) — a different
                 resource than a `Section[]` template, so it isn't wired to
                 the `editor` instance below. */}
              {scope !== 'theme' && (
                <>
                  <button onClick={undoActive} disabled={!(chromeEditing ? hf.editor.canUndo : editor.canUndo)} title="Undo" className="shrink-0 p-2 rounded-lg border border-bone bg-white text-charcoal disabled:opacity-40 cursor-pointer"><Undo2 size={15} /></button>
                  <button onClick={redoActive} disabled={!(chromeEditing ? hf.editor.canRedo : editor.canRedo)} title="Redo" className="shrink-0 p-2 rounded-lg border border-bone bg-white text-charcoal disabled:opacity-40 cursor-pointer"><Redo2 size={15} /></button>
                  <button onClick={openVersions} title="Version History" className="shrink-0 p-2 rounded-lg border border-bone bg-white text-charcoal cursor-pointer"><History size={15} /></button>
                </>
              )}
            </div>

            {scope !== 'theme' && (
              <div className="flex items-center gap-2 shrink-0">
                {/* Short, fixed-width status only: the details of any error go to a toast (click it to jump to the problem), so the bar never changes size. */}
                <span
                  role="status"
                  aria-live="polite"
                  className={`hidden sm:inline-block w-[112px] truncate text-right text-[11.5px] ${editor.phase === 'error' ? 'text-error' : anyDirty ? 'text-amber-700' : 'text-slate'}`}
                >
                  {editor.phase === 'error' ? 'Not saved' :
                    editor.phase === 'dirty' || (anyDirty && editor.phase !== 'saving') ? 'Unsaved changes' :
                      editor.phase === 'saving' ? 'Saving draft…' :
                        editor.phase === 'published' ? 'Published' : 'Draft saved'}
                </span>
                {anyUnpublished && (
                  <button onClick={handleDiscard} disabled={busy} className="flex items-center gap-1.5 px-3.5 py-[9px] rounded-[10px] text-[12.5px] font-semibold border border-bone bg-white text-charcoal cursor-pointer disabled:opacity-60">
                    <RotateCcw size={13} /> Discard Draft
                  </button>
                )}
                <SaveButton onClick={handleSave} saving={editor.phase === 'saving'} label="Save Draft" />
                <SaveButton onClick={handlePublish} saving={editor.phase === 'publishing'} label="Publish" />
              </div>
            )}
          </div>
        }
      </EditorTopBar>

      {!resourceLoadError && !emptyResourceState && !docMissing && (
        <div className="lg:hidden sticky top-0 z-10 flex gap-1 px-4 pt-3 pb-2 bg-[#FAF9F5]" role="tablist" aria-label="Editor panes">
          {(['edit', 'preview'] as const).map(p => (
            <button key={p} type="button" role="tab" aria-selected={mobilePane === p} onClick={() => setMobilePane(p)}
              className="flex-1 py-2 rounded-lg text-[13px] font-semibold border cursor-pointer"
              style={{ background: mobilePane === p ? '#161412' : '#fff', color: mobilePane === p ? '#fff' : '#161412', borderColor: mobilePane === p ? '#161412' : '#E4DFD3' }}>
              {p === 'edit' ? (scope === 'theme' ? 'Settings' : 'Sections') : 'Preview'}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-start lg:flex-1 lg:min-h-0 lg:overflow-hidden">
        <nav aria-label="Editor tools" className="hidden lg:flex flex-col items-center gap-2 w-14 shrink-0 py-4 bg-white border-r border-bone lg:h-full">
          {([
            { key: 'sections', label: 'Sections', Icon: LayoutList, active: scope !== 'theme', onClick: () => { if (scope === 'theme') changeScope(lastPageScope.current); } },
            { key: 'theme', label: 'Theme settings', Icon: Palette, active: scope === 'theme', onClick: () => { if (scope !== 'theme') changeScope('theme'); } },
          ] as const).map(it => (
            <button key={it.key} type="button" title={it.label} aria-label={it.label} aria-pressed={it.active} onClick={it.onClick}
              className={`w-10 h-10 flex items-center justify-center rounded-xl border-none cursor-pointer ${it.active ? 'bg-cream text-black' : 'bg-transparent text-black hover:bg-cream'}`}>
              <it.Icon size={18} />
            </button>
          ))}
          <button type="button" title="Search" aria-label="Search" onClick={() => { if (scope === 'theme') { document.querySelector<HTMLInputElement>('input[placeholder^="Search settings"]')?.focus(); return; } setSearchQ(''); setSearchOpen(true); }}
            className="w-10 h-10 flex items-center justify-center rounded-xl border-none bg-transparent text-black hover:bg-cream cursor-pointer">
            <SearchIcon size={18} />
          </button>
          <button type="button" title="Media library" aria-label="Media library" onClick={() => setMediaOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl border-none bg-transparent text-black hover:bg-cream cursor-pointer">
            <ImageIcon size={18} />
          </button>
          <Link to={`/store/${storeId}/online-store/themes`} title="Exit editor — back to Themes" aria-label="Exit editor"
            className="mt-auto w-10 h-10 flex items-center justify-center rounded-xl text-black hover:bg-cream no-underline">
            <LogOut size={18} className="rotate-180" />
          </Link>
        </nav>
        <div className="flex-1 min-w-0 lg:h-full">
      {scope === 'theme' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-4 px-4 lg:pl-2 lg:pr-4 py-4 lg:h-full lg:grid-rows-[minmax(0,1fr)]">
          <div className={`min-w-0 lg:h-full lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${mobilePane === 'preview' ? 'hidden lg:block' : ''}`}>
          <ThemeSettingsPanel initialQuery={themeFieldQuery} storeId={storeId} installedThemeId={installedThemeId} onDraftChange={setThemeScopePreview} onDirtyChange={setThemeSettingsDirty} />
          </div>
          <div className={`min-w-0 border border-bone bg-white overflow-hidden shadow-[0_2px_14px_rgba(0,0,0,0.08)] lg:h-full! ${mobilePane === 'edit' ? 'hidden lg:block' : ''}`} style={{ height: 'calc(100vh - 77px)' }}>
            <div className="h-full overflow-hidden flex justify-center bg-[#F1EDE5] p-2">
              <DeviceStage device={device} background={previewPanelBg}>
                <ThemeLivePreview fill sections={homeDraftSections} showChrome colorPick draftTheme={effectiveDraftTheme} announcementOverride={hf.announcementForm ?? undefined} />
              </DeviceStage>
            </div>
          </div>
        </div>
      ) : resourceLoadError ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-24 text-center">
          <p className="text-[13px] text-error">{resourceLoadError}</p>
          <button
            type="button"
            onClick={retryResourceLoad}
            className="rounded-lg border border-bone bg-white px-4 py-2 text-[13px] font-semibold text-charcoal cursor-pointer"
          >
            Retry loading
          </button>
        </div>
      ) : emptyResourceState ? (
        // Phase 5, requirement 8 — a useful empty state (not a bare "Select
        // or create a page" line), with a real action rather than leaving
        // the merchant stuck inside a fullscreen editor with nothing to do.
        <div className="flex flex-col items-center justify-center gap-3 text-center py-24 px-6">
          <p className="text-[14px] font-bold text-charcoal">
            {pagesEmpty ? 'No pages yet' : blogsEmpty ? 'No blogs yet' : 'No articles yet'}
          </p>
          <p className="text-[12.5px] text-slate max-w-[360px]">
            {pagesEmpty
              ? 'Create your first custom page (About Us, Shipping Policy, …) from the Pages screen, then come back here to pick it.'
              : blogsEmpty
                ? 'Create a blog from the Blog screen, then come back here to preview this template against it.'
                : 'Write your first post from the Blog screen, then come back here to preview this template against it.'}
          </p>
          <Link
            to={`/store/${storeId}/online-store/${pagesEmpty ? 'pages' : 'blog'}`}
            target="_blank"
            className="flex items-center gap-1.5 px-4 py-[9px] mt-1 text-[13px] font-bold rounded-[9px] border-none text-white no-underline cursor-pointer transition-colors"
            style={{ background: '#D97757' }}
          >
            {pagesEmpty ? 'Go to Pages' : 'Go to Blog'} <ExternalLink size={13} />
          </Link>
        </div>
      ) : docMissing ? (
        <div className="p-10 text-center"><p className="text-[14px] text-slate">Couldn't load this template.</p></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)] gap-4 px-4 lg:pl-2 lg:pr-4 py-4 lg:h-full lg:grid-rows-[minmax(0,1fr)]">
          <div className={`${paneAnim} min-w-0 flex flex-col gap-2 lg:h-full ${selectedChrome || searchOpen ? 'lg:overflow-y-auto' : 'lg:overflow-hidden'} [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${searchOpen ? '[&>*:not(.sx-search)]:hidden' : ''} ${mobilePane === 'preview' ? 'hidden lg:flex' : ''}`}>
            {searchOpen && (
              <div className="sx-search flex flex-col gap-2" role="search">
                <button type="button" onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-1.5 self-start px-2 py-1.5 -ml-1 text-[12.5px] font-semibold text-slate hover:text-charcoal bg-transparent border-none cursor-pointer rounded-md hover:bg-cream">
                  <ArrowLeft size={14} /> All sections
                </button>
                <input autoFocus value={searchQ} onChange={e => setSearchQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setSearchOpen(false); }}
                  placeholder="Search sections, header, footer, settings…" aria-label="Search sections"
                  className="w-full px-3 py-2.5 text-[14px] rounded-xl border border-bone bg-white outline-none focus:border-brand-orange" />
                <div className="flex flex-col">
                  {[
                    ...(['announcement', 'header', 'footer'] as const).map(c => ({ key: c, label: c === 'announcement' ? 'Announcement bar' : c === 'header' ? 'Header' : 'Footer', run: () => { selectChrome(c); } })),
                    ...(editor.workingCopy ?? []).map((sec, i) => ({ key: String(sec._id ?? i), label: resolveSectionMeta(sec)?.label ?? sec.type, run: () => { selectChrome(null); selectPreviewSection(String(sec._id ?? i)); } })),
                    ...(searchQ.trim().length >= 2 ? manifest.themeSettingsFields.filter(f => f.label.toLowerCase().includes(searchQ.trim().toLowerCase())).slice(0, 12).map(f => ({ key: 'tf-' + f.key, label: `${f.label} · ${f.group ?? 'Theme settings'}`, run: () => { setThemeFieldQuery(f.label); if (scope !== 'theme') changeScope('theme'); } })) : []),
                  ].filter(it => it.key.startsWith('tf-') || it.label.toLowerCase().includes(searchQ.trim().toLowerCase())).map(it => (
                    <button key={it.key} type="button" onClick={() => { setSearchOpen(false); it.run(); }}
                      className="flex items-center justify-between text-left px-3 py-3 text-[14px] font-medium text-charcoal bg-transparent border-none border-b border-bone cursor-pointer rounded-lg hover:bg-cream">{it.label}<ChevronRight size={14} className="text-slate" /></button>
                  ))}
                </div>
              </div>
            )}
            {selectedChrome && (
              <button type="button" onClick={() => selectChrome(null)}
                className="flex items-center gap-1.5 self-start px-2 py-1.5 -ml-1 text-[12.5px] font-semibold text-slate hover:text-charcoal bg-transparent border-none cursor-pointer rounded-md hover:bg-cream">
                <ArrowLeft size={14} /> All sections
              </button>
            )}
            {selectedChrome && chromeGroup(selectedChrome)}
            {!selectedChrome && !sectionDrilled && <p className="text-[10.5px] leading-none font-bold uppercase tracking-wide text-slate px-1 -mb-0.5">Header</p>}
            {!selectedChrome && !sectionDrilled && chromeGroup('announcement')}
            {!selectedChrome && !sectionDrilled && chromeGroup('header')}
            {!selectedChrome && <div className="flex flex-col gap-2 lg:flex-1 lg:min-h-0 lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {!sectionDrilled && FORM_SETTING_SCOPES.includes(scope) && storeId && <FormSettingsPanel key={scope} scope={scope} />}
            {!sectionDrilled && <div className="border-t border-bone" />}
            {!sectionDrilled && <p className="text-[10.5px] leading-none font-bold uppercase tracking-wide text-slate px-1 mt-1 -mb-0.5">{scopeLabel(scope)} — Body</p>}
            <PageSectionsEditor
              onDrillChange={setSectionDrilled}
              onHoverSection={setHoverSectionId}
              sections={editor.workingCopy ?? []}
              onChange={next => editor.edit(ensureIds(next))}
              onPersist={handlePersist}
              pageOptions={pageOptions}
              storeId={storeId}
              selectedSectionId={selectedSectionId}
              selectedBlockId={selectedBlockId}
              onSelectSection={selectPreviewSection}
              onSelectBlock={selectPreviewBlock}
              supportedSectionTypes={effectiveSupportedSectionTypes}
              layoutThemeId={draftTheme?.themeDefinitionId ?? DEFAULT_THEME_ID}
              previewTheme={effectiveDraftTheme}
              layoutScope={scope}
              colorSchemes={[...(manifest.builtInColorSchemes ?? []), ...(draftTheme?.draft?.theme?.colorSchemes ?? draftTheme?.theme.colorSchemes ?? []).filter(s => !(manifest.builtInColorSchemes ?? []).some(b => b.id === s.id))]}
              helperText={SCOPE_HELPER_TEXT[scope]}
              installedApps={installedApps}
              ownerResource={dynamicSourceOwnerResource}
            />
            </div>}
            {!selectedChrome && !sectionDrilled && <div className="border-t border-bone" />}
            {!selectedChrome && !sectionDrilled && <p className="text-[10.5px] leading-none font-bold uppercase tracking-wide text-slate px-1 mt-1 -mb-0.5">Footer</p>}
            {!selectedChrome && !sectionDrilled && chromeGroup('footer')}
          </div>

          <div className={`min-w-0 border border-bone bg-white overflow-hidden shadow-[0_2px_14px_rgba(0,0,0,0.08)] lg:h-full! ${mobilePane === 'edit' ? 'hidden lg:block' : ''}`} style={{ height: 'calc(100vh - 77px)' }}>
            <div className="h-full overflow-hidden flex justify-center bg-[#F1EDE5] p-2">
              <DeviceStage device={device} background={previewPanelBg}>
                <ThemeLivePreview
                  fill
                  sections={editor.workingCopy ?? []}
                showChrome={activeScopeDef?.showChrome ?? false}
                floatingContact={(workspaceStore?.floatingContact as FloatingContactConfig | null) ?? null}
                  draftTheme={effectiveDraftTheme}
                  interactive
                  selectedSectionId={selectedSectionId}
                  onSelectSection={selectPreviewSection}
                  selectedBlockId={selectedBlockId}
                  onSelectBlock={selectPreviewBlock}
                  onEditText={handleInlineEdit}
                  previewContext={previewContext}
                  dynamicSourceValues={dynamicSourceValues}
                  previewCollectionId={needsCollectionPicker ? selectedCollectionId : null}
                  announcementOverride={hf.announcementForm ?? undefined}
                  selectedChrome={selectedChrome}
                  onSelectChrome={selectChrome}
                  onNavigate={handlePreviewNavigate}
                  previewPath={scope === 'home' || scope === 'theme' ? '/' : `/${scope}`}
                  hoverSectionId={hoverSectionId}
                />
              </DeviceStage>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>

      <MediaLibraryPickerModal open={mediaOpen} onClose={() => setMediaOpen(false)} storeId={storeId} onSelect={url => { if (insertIntoActiveImage(url)) toast.success('Image added to the field'); else { void navigator.clipboard?.writeText(url); toast.success('Image link copied — click an image field first to insert directly'); } setMediaOpen(false); }} />

      {draftConflict && (
        <UnsavedChangesDialog
          title="Draft changed elsewhere"
          message="This draft was changed elsewhere (another tab or teammate). Reload to get the latest draft, or keep editing to keep your local changes. Saving again will not overwrite until you reload."
          confirmLabel="Reload"
          onCancel={() => setDraftConflict(false)}
          onConfirm={() => { void reloadDraftFromServer(); }}
        />
      )}

      {confirmDeleteTemplate && (
        <UnsavedChangesDialog
          title="Delete this template?"
          message="Products or collections using it will switch to the Default template. This cannot be undone."
          confirmLabel="Delete"
          onCancel={() => setConfirmDeleteTemplate(false)}
          onConfirm={() => { void handleDeleteTemplate(); }}
        />
      )}

      {pendingLeave && (
        <UnsavedChangesDialog
          message="Discard unsaved changes in this editor? Keep editing to save your draft first."
          onCancel={() => setPendingLeave(null)}
          onConfirm={() => { const run = pendingLeave; setPendingLeave(null); discardLocalChanges(); run(); }}
        />
      )}

      <VersionHistoryModal
        title={`${scopeLabel(scope)} — Version History`}
        open={versionsOpen}
        loading={versionsLoading}
        versions={versions}
        restoringId={restoringVersionId}
        onClose={() => setVersionsOpen(false)}
        onRestore={restoreVersion}
      />
    </div>
  );
}

function ChromeLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 py-2">
      <p className="text-[12.5px] text-error m-0">{message}</p>
      <button type="button" onClick={onRetry} className="text-[12px] font-semibold px-3 py-1.5 rounded-lg border border-bone bg-white text-charcoal cursor-pointer">Try again</button>
    </div>
  );
}
