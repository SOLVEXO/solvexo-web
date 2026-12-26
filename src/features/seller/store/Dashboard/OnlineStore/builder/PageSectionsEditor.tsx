import type { StoreThemeData } from '@/api/services/storeTheme';
import '@/features/storefront-themes/editorThemes';
import { createContext, useContext, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, ChevronRight, ArrowLeft, Trash2, Plus, LayoutTemplate, GripVertical, Eye, EyeOff, Copy, Lock, Info, MoreHorizontal, ClipboardPaste, Bookmark, ArrowRightLeft } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import type { SavedSectionEntry } from '@/api/services/savedSections';
import { useSavedSectionLibrary, type SavedSectionLibrary } from './useSavedSectionLibrary';
import { invalidateStoreSectionDefs, useStoreSectionDefs } from '@/features/storefront-themes/storeSections/useStoreSectionDefs';
import { useParams } from 'react-router-dom';
import { SaveToLibraryDialog, SavedSectionBody } from './SavedSectionParts';
import { copySectionToClipboard, readSectionClipboard, pasteBlockedReason, cleanSectionCopy } from './sectionClipboard';
import { ActionMenu, Select } from '@/components/comman/ui';
import type { Section, Block, SectionType } from '@/api/services/storefrontTypes';
import { SECTION_META_BY_TYPE } from './sectionRegistry';
import { resolveSectionMeta } from './themeSectionMeta';
import { findCustomBlockDef } from '@/features/storefront-themes/themeManifest';
import { SectionFields } from './SectionFields';
import { BlockFields, type PageOption } from './BlockFields';
import { BlockStylePanel, styleSupported, layoutItemLabel } from './BlockStylePanel';
import { BadgeStylePanel } from './BadgeStylePanel';
import { SortableList } from './Sortable';
import { MAX_BLOCKS_PER_SECTION, MAX_SECTIONS_PER_PAGE } from './editorLimits';
import { MAX_CHILD_BLOCKS, addableChildTypes, countBlocks, moveBlockInTree, moveDestinations, stripBlockIds } from './blockTree';

/** Lets any block row (at any depth) of one section move itself to another level of that section's block tree. */
const BlockTreeContext = createContext<{ blocks: Block[]; sectionType: string; topLevelAllowed: boolean; apply: (next: Block[]) => void } | null>(null);
import { AddSectionModal } from './AddSectionModal';
import { ConfirmDialog } from './ConfirmDialog';
import { buildAppBlockType, findInstalledAppBlock, type AppCatalogEntry } from '@/api/services/apps';
import type { MetafieldOwnerResource } from '@/api/services/metafields';
import { DEFAULT_TRUST_ITEMS } from '@/features/storefront-themes/core/product/trustBadgeData';

/** Strips `_id` so a duplicated block/section is persisted as a genuinely
 *  new document rather than colliding with the original's id. */
function cloneWithoutId<T extends { _id?: string }>(item: T): T {
  const { _id, ...rest } = item;
  void _id;
  // Deep copy: settings and blocks must not be shared with the original, and every nested block (to any depth) gets a fresh id too.
  const copy = JSON.parse(JSON.stringify(rest)) as { blocks?: Block[] };
  if (Array.isArray(copy.blocks)) copy.blocks = copy.blocks.map(b => stripBlockIds(b));
  return copy as unknown as T;
}

const ADDABLE_BLOCK_LABELS: Record<string, string> = {
  layout_item: 'Item (heading, text, button, photo...)',
  group: 'Group (holds other items)',
  product_buy_now: 'Buy it now button',
  product_collapsible_tab: 'Collapsible tab',
  product_size_chart: 'Size chart',
  product_text: 'Text',
  product_pickup: 'Pickup availability',
  product_preview: 'Digital preview',
  product_trust_badges: 'Trust badges',
  product_questions: 'Questions & answers',
  product_frequently_bought: 'Frequently bought together',
  info_item: 'Info line (address, phone, email...)',
  hero_slide: 'Slide (left slider)',
  promo_card: 'Banner (right side)',
  social_link: 'Social link',
};
const ADD_ONCE_BLOCKS = new Set(['product_buy_now', 'product_pickup', 'product_trust_badges', 'product_questions', 'product_frequently_bought', 'product_preview']);
const ADDABLE_BLOCK_DEFAULTS: Record<string, Record<string, unknown>> = {
  hero_slide: { imageUrl: '', heading: '', subheading: '', ctaText: '', ctaLink: { linkType: 'home' }, focalPoint: 'center' },
  promo_card: { slot: 'auto', imageUrl: '', heading: '', ctaText: '', ctaLink: { linkType: 'home' } },
  product_buy_now: { label: 'Buy it now' },
  product_collapsible_tab: { title: 'Materials & care', content: '' },
  product_size_chart: { label: 'Size chart' },
  product_text: { text: '', size: 'medium' },
  product_pickup: { heading: '' },
  product_preview: { heading: '', label: '' },
  product_trust_badges: { layout: 'row', style: 'plain', items: DEFAULT_TRUST_ITEMS.map(i => ({ ...i })) },
  product_questions: { heading: '', showForm: true },
  product_frequently_bought: { heading: '', maxItems: 2, buttonLabel: '' },
  info_item: { kind: 'address', label: '', value: 'Your address here' },
  layout_item: { kind: 'text', column: 1, text: 'Write something here' },
  group: { direction: 'column', gap: 12, align: 'stretch', justify: 'start', wrap: false },
  social_link: { platform: 'facebook', url: '' },
};

function BlockRow({ block, blockId, isSelected, onSelectBlock, sectionType, onChange, onRemove, onDuplicate, pageOptions, storeId, locked, installedApps, ownerResource, canMove, isMoveSource, onMoveStart, onMoveEnd, onDropBefore, onDragOverRow, dropTarget, depth = 1, treeCount = 0 }: {
  /** Nested blocks: 1 = a section's own block, 2 = inside a group, ... */
  depth?: number;
  /** Blocks in the whole section tree (children included), for the 50-block limit. */
  treeCount?: number;
  block: Block;
  blockId: string;
  isSelected?: boolean;
  onSelectBlock?: (blockId: string) => void;
  sectionType: string;
  onChange: (next: Block) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  pageOptions: PageOption[];
  storeId: string;
  /** Cross-section move (drag a block into another section). `canMove` is
   *  false for the fixed blocks of a locked core section; `onDropBefore`
   *  is only passed while a move is in progress and this row is a legal
   *  landing spot. */
  canMove?: boolean;
  isMoveSource?: boolean;
  onMoveStart?: () => void;
  onMoveEnd?: () => void;
  onDropBefore?: () => void;
  onDragOverRow?: () => void;
  dropTarget?: boolean;
  /** Belongs to a locked/core section (`SectionMeta.locked`, see
   *  `sectionRegistry.ts`) — it's one of a fixed, required set (e.g.
   *  `product_main`'s 7 items), so it can be hidden/reordered but never
   *  removed or duplicated. */
  locked?: boolean;
  /** Phase 8 — threaded down to `BlockFields` for app-block settings
   *  lookup; `undefined` everywhere that never has app blocks at all. */
  installedApps?: AppCatalogEntry[];
  /** Phase 9 — Dynamic Sources; see `SchemaForm`'s own doc comment. */
  ownerResource?: MetafieldOwnerResource | null;
}) {
  const [open, setOpen] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const tree = useContext(BlockTreeContext);
  const moveOptions = tree && block._id ? moveDestinations(tree.blocks, block._id, tree.sectionType, tree.topLevelAllowed) : [];
  // An app block's own real label (e.g. "Rating Badge") stands in for the
  // parent section's generic child-block placeholder ("Block") once every
  // settings-derived fallback comes up empty — showing the raw `app:...`
  // type string or a meaningless "Block" here would fail this phase's own
  // "show block name" requirement for a freshly-added, not-yet-configured
  // app block.
  const appBlockDef = installedApps ? findInstalledAppBlock(installedApps, block.type)?.block : undefined;
  const label = (block.type === 'social_link' ? (block.settings.platform === 'custom' ? (block.settings.label || 'Social link') : `Social: ${String(block.settings.platform || 'link')}`) : undefined) || block.settings.label || (block.type === 'layout_item' ? layoutItemLabel(block.settings) : undefined) || (block.type === 'product_text' ? (block.settings.text ? String(block.settings.text).slice(0, 40) : 'Text') : undefined) || block.settings.title || block.settings.heading || block.settings.question || block.settings.text || block.settings.authorName || appBlockDef?.label || (block.type === 'theme_block' ? findCustomBlockDef(block.settings.blockKey)?.label : undefined) || (sectionType === 'product_main' ? ADDABLE_BLOCK_LABELS[block.type] : undefined) || SECTION_META_BY_TYPE[sectionType as keyof typeof SECTION_META_BY_TYPE]?.blockLabel || block.type;
  const hidden = block.enabled === false;

  useEffect(() => {
    if (!isSelected) return;
    setOpen(true);
    rowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isSelected]);

  return (
    <div ref={rowRef}
      onDragOver={onDropBefore ? e => { e.preventDefault(); e.stopPropagation(); onDragOverRow?.(); } : undefined}
      onDrop={onDropBefore ? e => { e.preventDefault(); e.stopPropagation(); onDropBefore(); } : undefined}
      className={`border rounded-lg bg-white transition-colors ${isSelected ? 'border-brand-orange ring-2 ring-brand-orange/20' : open ? 'border-brand-orange/30' : 'border-bone'} ${hidden ? 'opacity-50' : ''} ${isMoveSource ? 'opacity-40' : ''} ${dropTarget ? 'border-brand-orange ring-2 ring-brand-orange/30' : ''}`}>
      <div className="flex items-center gap-1.5 pl-1 pr-2 py-1.5">
        <span
          draggable={!!canMove}
          onDragStart={canMove ? e => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', blockId);
            onMoveStart?.();
          } : undefined}
          onDragEnd={canMove ? () => onMoveEnd?.() : undefined}
          title={canMove ? 'Drag into another section' : undefined}
          aria-hidden={!canMove}
          className={canMove ? 'shrink-0 cursor-grab active:cursor-grabbing text-bone hover:text-charcoal' : 'shrink-0 text-bone'}>
          <GripVertical size={13} />
        </span>
        <button type="button" onClick={() => { setOpen(o => !o); onSelectBlock?.(blockId); }} className="flex-1 min-w-0 flex items-center gap-2 bg-transparent border-none cursor-pointer text-left p-0 py-0.5">
          {open ? <ChevronUp size={13} className="text-slate shrink-0" /> : <ChevronDown size={13} className="text-slate shrink-0" />}
          <span className="text-[12.5px] font-medium text-charcoal truncate">{label || '(untitled)'}</span>
          {hidden && <span className="text-[10px] font-bold uppercase tracking-wide text-slate shrink-0">Hidden</span>}
        </button>
        <button type="button" onClick={() => onChange({ ...block, enabled: !hidden ? false : true })} aria-label={hidden ? 'Show' : 'Hide'} title={hidden ? 'Show' : 'Hide'}
          className="text-slate p-1 hover:bg-cream rounded-md bg-transparent border-none cursor-pointer shrink-0 transition-colors">
          {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
        {!locked && moveOptions.length > 0 && (
          <ActionMenu
            align="right"
            trigger={<span className="text-slate p-1 hover:bg-cream rounded-md flex items-center cursor-pointer" title="Move to another level"><ArrowRightLeft size={13} /></span>}
            triggerClassName="bg-transparent border-none p-0 cursor-pointer shrink-0"
            items={moveOptions.map(d => ({ label: d.label, onClick: () => tree && block._id && tree.apply(moveBlockInTree(tree.blocks, block._id, d.id)) }))}
          />
        )}
        {!locked && (
          <button type="button" onClick={onDuplicate} aria-label="Duplicate" title="Duplicate"
            className="text-slate p-1 hover:bg-cream rounded-md bg-transparent border-none cursor-pointer shrink-0 transition-colors">
            <Copy size={13} />
          </button>
        )}
        {!locked && (
          <button type="button" onClick={() => setConfirmingRemove(true)} className="text-error/70 text-[11px] font-semibold px-2 py-1 hover:bg-error-bg hover:text-error rounded-md bg-transparent border-none cursor-pointer shrink-0 transition-colors">Remove</button>
        )}
      </div>
      {open && (
        <div className="px-3 pb-3 pt-1 border-t border-bone/70">
          {block.type === 'group' && (
            <GroupChildren block={block} depth={depth} treeCount={treeCount} sectionType={sectionType} onChange={onChange} pageOptions={pageOptions} storeId={storeId} />
          )}
          <><BlockFields type={block.type} settings={block.settings} onChange={settings => onChange({ ...block, settings })} pageOptions={pageOptions} storeId={storeId} installedApps={installedApps} ownerResource={ownerResource} />{block.type === 'layout_item' && block.settings.kind === 'badge' && <BadgeStylePanel title="Badge look (colour, shape, tilt, icon, text)" startOpen value={block.settings.badge} onChange={badge => { const next = { ...block.settings }; if (badge) next.badge = badge; else delete next.badge; onChange({ ...block, settings: next }); }} />}{styleSupported(block.type) && <BlockStylePanel settings={block.settings} onChange={settings => onChange({ ...block, settings })} />}</>
        </div>
      )}
      {confirmingRemove && (
        <ConfirmDialog
          title="Remove item"
          message={`Remove "${label || '(untitled)'}"? This cannot be undone.`}
          confirmLabel="Remove"
          onCancel={() => setConfirmingRemove(false)}
          onConfirm={() => { setConfirmingRemove(false); onRemove(); }}
        />
      )}
    </div>
  );
}

/** The children list of a container block ("group"): reorder, hide, duplicate, remove, and add inside it. Rows are BlockRow again, so groups nest. */
function GroupChildren({ block, depth, treeCount, sectionType, onChange, pageOptions, storeId }: {
  block: Block; depth: number; treeCount: number; sectionType: string; onChange: (next: Block) => void; pageOptions: PageOption[]; storeId: string;
}) {
  const kids = block.blocks ?? [];
  const types = addableChildTypes(block.type, sectionType, depth);
  const room = kids.length < MAX_CHILD_BLOCKS && treeCount < MAX_BLOCKS_PER_SECTION;
  const set = (blocks: Block[]) => onChange({ ...block, blocks });
  return (
    <div className="mb-3 rounded-md border border-dashed border-brand-orange/40 bg-cream/40 p-2 flex flex-col gap-1.5" role="group" aria-label="Items inside this group">
      <p className="text-[11px] font-semibold text-slate px-0.5">Inside this group ({kids.length})</p>
      {kids.length === 0 && <p className="text-[11.5px] text-slate px-0.5">Nothing here yet. Add an item below.</p>}
      <SortableList items={kids} keyFor={(b, i) => b._id ?? `new-${depth}-${i}`} onReorder={set}>
        {(child, i) => (
          <BlockRow
            block={child}
            blockId={String(child._id ?? i)}
            sectionType={sectionType}
            depth={depth + 1}
            treeCount={treeCount}
            onChange={next => set(kids.map((b, j) => (j === i ? next : b)))}
            onRemove={() => set(kids.filter((_, j) => j !== i))}
            onDuplicate={() => { const copy = cloneWithoutId(child); const next = [...kids]; next.splice(i + 1, 0, copy); set(next); }}
            pageOptions={pageOptions}
            storeId={storeId}
          />
        )}
      </SortableList>
      {types.length > 0 && room && (
        <ActionMenu
          align="left"
          trigger={<span className="text-[12px] font-semibold text-brand-orange cursor-pointer flex items-center gap-1"><Plus size={13} /> Add inside this group</span>}
          triggerClassName="self-start px-1 py-0.5 bg-transparent border-none cursor-pointer"
          items={types.map(bt => ({
            label: ADDABLE_BLOCK_LABELS[bt] ?? bt.replace(/_/g, ' '),
            onClick: () => set([...kids, { type: bt, settings: { ...(ADDABLE_BLOCK_DEFAULTS[bt] ?? {}), ...(bt === 'layout_item' ? { column: undefined } : {}) } }]),
          }))}
        />
      )}
      {!room && <p className="text-[11.5px] text-slate px-0.5">Limit reached ({kids.length >= MAX_CHILD_BLOCKS ? `${MAX_CHILD_BLOCKS} items in a group` : `${MAX_BLOCKS_PER_SECTION} blocks in a section`}).</p>}
    </div>
  );
}

/** Fixed parts of a page: the server refuses to put these in the library (keep in step with NOT_SAVEABLE in solvexo-api saved-sections.service.ts). */
const NOT_LIBRARY_SAVEABLE: readonly string[] = ['saved_section', 'product_main', 'search_results', 'cart_items', 'cart_summary', 'blog_post_list', 'article_content', 'page_content', 'chrome_bar'];

function SectionCard({ drill, section, sectionId, isSelected, selectedBlockId, onSelectSection, onSelectBlock, onChange, onRemove, onDuplicate, onPersistBlockRemove, pageOptions, storeId, colorSchemes, installedApps, ownerResource, savedEntry, library, embedded, canPaste, onCopy, onPasteBelow, onSaveToLibrary, onDetach, moveBlock, onMoveStartBlock, onMoveEndBlock, onDropBlock }: {
  /** Saved (global) sections: the library entry this card points at, and the library itself. */
  savedEntry?: SavedSectionEntry;
  library: SavedSectionLibrary;
  /** Drill-in mode (the section list): the card never expands inline. `active` = this is the one open section (shown alone, with a back arrow). */
  drill?: { active: boolean; onOpen: () => void; onBack: () => void };
  /** The card edits a library entry's content inside a saved-section card: no move / hide / copy / lock actions of its own. */
  embedded?: boolean;
  canPaste?: boolean;
  onCopy?: () => void;
  onPasteBelow?: () => void;
  onSaveToLibrary?: () => void;
  onDetach?: (entry: SavedSectionEntry) => void;
  section: Section;
  /** Same id shape `FashionSectionRenderer` computes (`section._id ?? index`,
   *  stringified) — lets a click in the live preview and a card here refer
   *  to "the same section" without either side needing the other's index. */
  sectionId: string;
  isSelected?: boolean;
  selectedBlockId?: string | null;
  onSelectSection?: (sectionId: string) => void;
  onSelectBlock?: (sectionId: string, blockId: string) => void;
  onChange: (next: Section) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  /** Called (with the section's new `blocks` already applied) specifically
   *  when a block inside this section is removed — saved immediately, same
   *  as removing the whole section, unlike an ordinary field edit. */
  onPersistBlockRemove: (next: Section) => void;
  pageOptions: PageOption[];
  storeId: string;
  /** The store's saved named palettes (`StorefrontColors.colorSchemes`) —
   *  lets this one section render with a different scheme than the rest of
   *  the theme (see `Section.colorSchemeId` / each theme's own
   *  `resolveSectionColors`). Empty array renders just the "Theme default" option. */
  colorSchemes: { id: string; name: string; bgColor: string; textColor: string; primaryColor: string }[];
  /** Phase 8 — the store's real installed apps; used to offer that
   *  section's supported app blocks in "+ Add block", and threaded down
   *  to `BlockRow`/`BlockFields` for settings rendering. Optional/omitted
   *  everywhere app blocks don't apply (Header/Footer's own editor never
   *  passes this at all). */
  installedApps?: AppCatalogEntry[];
  /** Phase 9 — Dynamic Sources; see `SchemaForm`'s own doc comment. */
  ownerResource?: MetafieldOwnerResource | null;
  /** Cross-section move: the block being dragged (only set while a drag is
   *  in progress), so this card can show "drop here" and accept the drop. */
  moveBlock?: { sectionId: string; blockId: string; type: string } | null;
  onMoveStartBlock?: (sectionId: string, blockId: string, type: string) => void;
  onMoveEndBlock?: () => void;
  onDropBlock?: (targetSectionId: string, index: number) => void;

}) {
  // Closed by default: the seller opens only the section they want to edit.
  const [openState, setOpen] = useState(!!embedded);
  const open = drill ? drill.active : openState;
  const [blocksOpen, setBlocksOpen] = useState(true);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const meta = resolveSectionMeta(section);
  const cardRef = useRef<HTMLDivElement>(null);
  const headerClicked = useRef(false);
  // A section picked in the live preview opens its card here and scrolls to it
  // (a click on the card's own header keeps its normal open/close behaviour).
  useEffect(() => {
    if (!isSelected) return;
    if (headerClicked.current) { headerClicked.current = false; return; }
    setOpen(true);
    cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [isSelected]);
  const hidden = section.enabled === false;
  const locked = !!meta?.locked;
  // The seller's own lock (not the fixed core parts): no remove / move / hide / edit until unlocked.
  const userLocked = !!section.locked && !embedded;
  const isSaved = section.type === 'saved_section';
  const title = isSaved ? (savedEntry?.name ?? 'Saved section') : (meta?.label ?? section.type);
  // Phase 8 — this section's own real, installed app blocks (empty for
  // every section type that isn't in the backend's
  // `APP_BLOCK_CAPABLE_SECTION_TYPES` allow-list, since no real app ever
  // declares a `supportedSectionTypes` entry the backend would reject —
  // see `apps/app-catalog.ts`'s own `rich_text`-only demo entry).
  const appBlockOptions = (installedApps ?? []).flatMap(app =>
    app.installed
      ? app.blocks.filter(b => b.supportedSectionTypes.includes(section.type)).map(block => ({ app, block }))
      : [],
  );

  // Cross-section block move: only a card that is open, unlocked, not a
  // saved/theme section, below the block cap, and whose section really
  // accepts the dragged block type, becomes a landing spot.
  const [dropAt, setDropAt] = useState<number | null>(null);
  const moveSource = moveBlock && moveBlock.sectionId !== sectionId ? moveBlock : null;
  const acceptsMove = !!moveSource
    && !locked && !userLocked && !isSaved && !embedded
    && section.type !== 'theme_section' && moveSource.type !== 'theme_block'
    && countBlocks(section.blocks) < MAX_BLOCKS_PER_SECTION
    && (meta?.allowedBlockTypes.includes(moveSource.type) ?? false);
  useEffect(() => { if (!moveBlock) setDropAt(null); }, [moveBlock]);

  // Clicking a section in the live preview should surface its card here —
  // auto-expand it and scroll it into view, the same "select it and I'll
  // show you where it lives" behavior the preview side gets from clicking a
  // card's header (below).
  useEffect(() => {
    if (!isSelected) return;
    setOpen(true);
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isSelected]);

  return (
    <div ref={cardRef} className={`group/row border rounded-lg overflow-hidden transition-colors ${drill?.active ? 'border-transparent' : isSelected ? 'border-transparent bg-[#F3EFE6]' : open ? 'border-bone bg-white' : 'border-transparent hover:bg-[#F3EFE6]'}`}>
      <div className="flex items-center gap-2 px-2 py-1">
        <div className="w-6 h-6 rounded-md flex items-center justify-center shrink-0" >
          {meta ? <meta.Icon size={14} className="text-black" /> : <LayoutTemplate size={14} className="text-black" />}
        </div>
        <button type="button" onClick={() => { if (drill) { onSelectSection?.(sectionId); if (!drill.active) drill.onOpen(); return; } headerClicked.current = !isSelected; setOpen(o => !o); onSelectSection?.(sectionId); }} className="flex-1 min-w-0 flex flex-col items-start bg-transparent border-none cursor-pointer text-left p-0">
          <span className="text-[12px] font-medium text-charcoal break-words max-w-full text-left">{title}</span>
          {isSaved && savedEntry && (
            <span title="Shared section: a change here changes every page that uses it" className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-semibold text-amber-800">
              <Bookmark size={9} aria-hidden /> Shared
            </span>
          )}
        </button>
        {drill ? (
          null
        ) : (
        <button type="button" onClick={() => setOpen(o => !o)} aria-label={open ? 'Collapse' : 'Expand'}
          className="w-7 h-7 flex items-center justify-center text-slate rounded-md hover:bg-cream bg-transparent border-none cursor-pointer shrink-0">
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        )}
        {locked ? (
          <span title="Core content — always shown, can't be removed" className="w-7 h-7 flex items-center justify-center text-slate shrink-0">
            <Lock size={13} />
          </span>
        ) : embedded ? null : (
          <>
            {userLocked && (
              <button type="button" onClick={() => onChange({ ...section, locked: false })} aria-label="Unlock section" title="Locked: click to unlock"
                className="w-7 h-7 flex items-center justify-center text-brand-orange rounded-md hover:bg-cream bg-transparent border-none cursor-pointer shrink-0">
                <Lock size={14} />
              </button>
            )}
            <button type="button" onClick={onDuplicate} aria-label="Duplicate section" title="Duplicate"
              className="w-7 h-7 flex items-center justify-center text-slate rounded-md hover:bg-cream bg-transparent border-none cursor-pointer shrink-0 transition-opacity lg:opacity-0 lg:group-hover/row:opacity-100 focus-visible:opacity-100">
              <Copy size={14} />
            </button>
            <button type="button" onClick={() => onChange({ ...section, enabled: !hidden ? false : true })} disabled={userLocked} aria-label={hidden ? 'Show section' : 'Hide section'} title={userLocked ? 'Unlock the section to hide it' : hidden ? 'Show section' : 'Hide section'}
              className={`w-7 h-7 flex items-center justify-center text-slate rounded-md hover:bg-cream bg-transparent border-none cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity ${hidden ? '' : 'lg:opacity-0 lg:group-hover/row:opacity-100 focus-visible:opacity-100'}`}>
              {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button type="button" onClick={() => setConfirmingRemove(true)} disabled={userLocked} aria-label="Remove section" title="Remove"
              className="w-7 h-7 flex items-center justify-center text-slate rounded-md hover:bg-red-50 hover:text-red-600 bg-transparent border-none cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity lg:opacity-0 lg:group-hover/row:opacity-100 focus-visible:opacity-100">
              <Trash2 size={14} />
            </button>
            <ActionMenu
              align="right"
              trigger={<span aria-label="More section actions" title="More" className="w-7 h-7 flex items-center justify-center text-slate rounded-md hover:bg-cream cursor-pointer"><MoreHorizontal size={15} /></span>}
              triggerClassName="bg-transparent border-none cursor-pointer p-0 shrink-0 transition-opacity lg:opacity-0 lg:group-hover/row:opacity-100 focus-visible:opacity-100"
              items={[
                { label: 'Copy section', icon: <Copy size={13} />, onClick: () => onCopy?.() },
                ...(canPaste ? [{ label: 'Paste below', icon: <ClipboardPaste size={13} />, onClick: () => onPasteBelow?.() }] : []),
                ...(isSaved
                  ? (savedEntry ? [{ label: 'Make my own copy for this page', icon: <Bookmark size={13} />, disabled: userLocked, onClick: () => onDetach?.(savedEntry) }] : [])
                  : (NOT_LIBRARY_SAVEABLE.includes(section.type) ? [] : [{ label: 'Save to library…', icon: <Bookmark size={13} />, onClick: () => onSaveToLibrary?.() }])),
                { label: userLocked ? 'Unlock section' : 'Lock section', icon: <Lock size={13} />, onClick: () => onChange({ ...section, locked: !userLocked }) },
                { label: 'Duplicate section', icon: <Copy size={13} />, disabled: false, onClick: onDuplicate },
                { label: 'Remove section', icon: <Trash2 size={13} />, danger: true, disabled: userLocked, title: userLocked ? 'Unlock the section to remove it' : undefined, onClick: () => setConfirmingRemove(true) },
              ]}
            />
          </>
        )}
      </div>
      {confirmingRemove && (
        <ConfirmDialog
          title="Remove section"
          message={`Remove the "${title}" section and everything in it? This cannot be undone.`}
          confirmLabel="Remove Section"
          onCancel={() => setConfirmingRemove(false)}
          onConfirm={() => { setConfirmingRemove(false); onRemove(); }}
        />
      )}
      {open && userLocked && (
        <div className="px-4 pb-4 flex items-center justify-between gap-3 border-t border-bone pt-3.5">
          <p className="text-[12.5px] text-slate flex items-center gap-2"><Lock size={13} className="shrink-0" /> This section is locked, so it can not be moved, hidden, edited or removed.</p>
          <button type="button" onClick={() => onChange({ ...section, locked: false })} className="text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer shrink-0 hover:underline">Unlock</button>
        </div>
      )}
      {open && !userLocked && isSaved && (
        <div className="px-4 pb-4 flex flex-col gap-3 border-t border-bone pt-3.5">
          <SavedSectionBody
            entry={savedEntry}
            library={library}
            onDetach={entry => onDetach?.(entry)}
            renderEditor={(draft, setDraft) => (
              <SectionCard
                embedded
                section={draft}
                sectionId={`saved-${savedEntry?._id ?? 'entry'}`}
                onChange={setDraft}
                onRemove={() => {}}
                onDuplicate={() => {}}
                onPersistBlockRemove={setDraft}
                pageOptions={pageOptions}
                storeId={storeId}
                colorSchemes={colorSchemes}
                installedApps={installedApps}
                ownerResource={ownerResource}
                library={library}
              />
            )}
          />
        </div>
      )}
      {open && !userLocked && !isSaved && (
        <div className="px-4 pb-4 flex flex-col gap-3 border-t border-bone pt-3.5">
          <SectionFields type={section.type} settings={section.settings ?? {}} onChange={settings => onChange({ ...section, settings })} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />

          <div className="flex flex-col gap-1.5">
            <label className="text-[10.5px] font-bold uppercase tracking-wide text-slate px-1">Color Scheme</label>
            <Select value={section.colorSchemeId ?? ''} onChange={e => onChange({ ...section, colorSchemeId: e.target.value || null })} wrapperClassName="w-full">
              <option value="">Theme default</option>
              {colorSchemes.map(cs => <option key={cs.id} value={cs.id}>{cs.name}</option>)}
            </Select>
          </div>

          {meta && (meta.allowedBlockTypes.length > 0 || appBlockOptions.length > 0) && (
            <div
              className={`flex flex-col gap-2 bg-cream/50 rounded-xl p-3 -mx-1 transition-colors ${acceptsMove && dropAt !== null ? 'bg-brand-pale-orange/70 ring-2 ring-brand-orange/40' : ''}`}
              onDragOver={acceptsMove ? e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDropAt(section.blocks.length); } : undefined}
              onDragLeave={acceptsMove ? e => { if (e.currentTarget.contains(e.relatedTarget as Node | null)) return; setDropAt(null); } : undefined}
              onDrop={acceptsMove ? e => { e.preventDefault(); setDropAt(null); onDropBlock?.(sectionId, section.blocks.length); } : undefined}
            >
              <button type="button" onClick={() => setBlocksOpen(o => !o)} aria-expanded={blocksOpen}
                className="w-full flex items-center gap-2 bg-transparent border-none cursor-pointer p-0 py-1.5 text-left text-[14px] font-semibold text-charcoal normal-case">
                {meta.allowedBlockTypes.includes('social_link') ? 'Info lines & social links' : `${meta.blockLabel}s`} <span className="text-[11.5px] font-medium text-slate">({section.blocks.length})</span>
                <span className="ml-auto text-slate">{blocksOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
              </button>
              <div className={blocksOpen ? 'contents' : 'hidden'}>
              {section.type === 'hero' && section.blocks.length === 0 && (
                <p className="text-[12px] text-slate px-1">
                  No slides added — this section is showing your Store Banners (Online Store → Banners) here. Add a slide to use your own slides instead.
                </p>
              )}
              <BlockTreeContext.Provider value={{ blocks: section.blocks, sectionType: section.type, topLevelAllowed: meta.allowedBlockTypes.length > 0, apply: blocks => onChange({ ...section, blocks }) }}>
              <SortableList
                items={section.blocks}
                keyFor={(b, i) => b._id ?? `new-${i}`}
                onReorder={blocks => onChange({ ...section, blocks })}
              >
                {(block, i) => (
                  <BlockRow
                    block={block}
                    blockId={String(block._id ?? i)}
                    isSelected={isSelected && selectedBlockId === String(block._id ?? i)}
                    onSelectBlock={blockId => onSelectBlock?.(sectionId, blockId)}
                    sectionType={section.type}
                    treeCount={countBlocks(section.blocks)}
                    onChange={next => onChange({ ...section, blocks: section.blocks.map((b, j) => j === i ? next : b) })}
                    onRemove={() => {
                      const next = { ...section, blocks: section.blocks.filter((_, j) => j !== i) };
                      onChange(next);
                      onPersistBlockRemove(next);
                    }}
                    onDuplicate={() => {
                      const copy = cloneWithoutId(block);
                      const blocks = [...section.blocks];
                      blocks.splice(i + 1, 0, copy);
                      onChange({ ...section, blocks });
                    }}
                    pageOptions={pageOptions}
                    storeId={storeId}
                    locked={locked && !meta.addableBlockTypes?.includes(block.type)}
                    installedApps={installedApps}
                    ownerResource={ownerResource}
                    canMove={!locked}
                    isMoveSource={moveBlock?.sectionId === sectionId && moveBlock?.blockId === String(block._id ?? i)}
                    onMoveStart={() => onMoveStartBlock?.(sectionId, String(block._id ?? i), block.type)}
                    onMoveEnd={onMoveEndBlock}
                    onDropBefore={acceptsMove ? () => onDropBlock?.(sectionId, i) : undefined}
                    onDragOverRow={acceptsMove ? () => setDropAt(i) : undefined}
                    dropTarget={acceptsMove && dropAt === i}
                  />
                )}
              </SortableList>
              </BlockTreeContext.Provider>
              {/* A locked section's blocks are a fixed, required set (see
                 `sectionRegistry.ts`'s `SectionMeta.locked`) — reorder/hide
                 only, never add another (app blocks never apply to a
                 locked core section either — none of `APP_BLOCK_CAPABLE_
                 SECTION_TYPES` overlaps with `CORE_SECTION_TYPES`). */}
              {countBlocks(section.blocks) >= MAX_BLOCKS_PER_SECTION && (
                <p className="text-[11.5px] text-slate px-1">Limit reached: {MAX_BLOCKS_PER_SECTION} blocks</p>
              )}
              {countBlocks(section.blocks) < MAX_BLOCKS_PER_SECTION && locked && (meta.addableBlockTypes?.length ?? 0) > 0 && (
                <ActionMenu
                  align="left"
                  trigger={<span className="text-[12px] font-semibold text-brand-orange cursor-pointer flex items-center gap-1"><Plus size={13} /> Add block</span>}
                  triggerClassName="self-start px-1 py-0.5 bg-transparent border-none cursor-pointer"
                  items={(meta.addableBlockTypes ?? [])
                    // "Buy it now" and "Pickup availability" once; tabs, size charts and text notes as often as needed.
                    .filter(bt => !ADD_ONCE_BLOCKS.has(bt) || !section.blocks.some(b => b.type === bt))
                    .map(bt => ({
                      label: ADDABLE_BLOCK_LABELS[bt] ?? bt.replace(/_/g, ' '),
                      onClick: () => onChange({ ...section, blocks: [...section.blocks, { type: bt, settings: { ...(ADDABLE_BLOCK_DEFAULTS[bt] ?? {}) } }] }),
                    }))}
                />
              )}
              {!locked && countBlocks(section.blocks) < MAX_BLOCKS_PER_SECTION && (meta.allowedBlockTypes.length === 1 && appBlockOptions.length === 0 ? (
                <button type="button" onClick={() => onChange({ ...section, blocks: [...section.blocks, { type: meta.allowedBlockTypes[0], settings: { ...meta.defaultBlockSettings } }] })}
                  className="text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left flex items-center gap-1 px-1 hover:underline">
                  <Plus size={13} /> Add {meta.blockLabel.toLowerCase()}
                </button>
              ) : (
                <ActionMenu
                  align="left"
                  trigger={<span className="text-[12px] font-semibold text-brand-orange cursor-pointer flex items-center gap-1"><Plus size={13} /> Add block</span>}
                  triggerClassName="self-start px-1 py-0.5 bg-transparent border-none cursor-pointer"
                  items={[
                    ...meta.allowedBlockTypes.map(bt => ({
                      label: ADDABLE_BLOCK_LABELS[bt] ?? bt.replace(/_/g, ' '),
                      onClick: () => onChange({ ...section, blocks: [...section.blocks, { type: bt, settings: { ...(ADDABLE_BLOCK_DEFAULTS[bt] ?? {}) } }] }),
                    })),
                    // Phase 8 — App Blocks, shown as their own labeled
                    // group (a disabled header item, same pattern
                    // `ScopePicker.tsx` uses) only when this section
                    // actually has any real, installed ones.
                    ...(appBlockOptions.length > 0 ? [
                      { label: <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate/70">App Blocks</span>, onClick: () => {}, disabled: true },
                      ...appBlockOptions.map(({ app, block }) => ({
                        label: (
                          <span className="flex flex-col items-start pl-1">
                            <span>{block.label}</span>
                            <span className="text-[10.5px] text-slate">{app.name}</span>
                          </span>
                        ),
                        title: block.description,
                        onClick: () => onChange({ ...section, blocks: [...section.blocks, { type: buildAppBlockType(app.id, block.key), settings: {} }] }),
                      })),
                    ] : []),
                  ]}
                />
              ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PageSectionsEditor({ onDrillChange, sections, onChange, onPersist, pageOptions, storeId, selectedSectionId, selectedBlockId, onSelectSection, onSelectBlock, supportedSectionTypes, layoutThemeId, layoutScope, colorSchemes = [], helperText, installedApps, ownerResource, onHoverSection, previewTheme }: {
  /** Theme the Add-section picker draws its real previews in. */
  previewTheme?: StoreThemeData | null;
  sections: Section[];
  /** Hovering a card outlines that section in the live preview (null on leave). */
  onHoverSection?: (sectionId: string | null) => void;
  onChange: (next: Section[]) => void;
  /** Called (with the full next `Section[]`) whenever a section or a block
   *  inside one is removed — saves immediately, so a confirmed removal can
   *  never silently revert if the seller navigates away before clicking
   *  "Save Changes." Ordinary edits (reorder, field changes, add) still go
   *  through `onChange` only, unchanged. */
  onPersist: (next: Section[]) => void;
  pageOptions: PageOption[];
  storeId: string;
  /** Click-to-select sync with the live preview — both optional, so this
   *  component behaves exactly as before wherever a caller doesn't pass
   *  them. */
  selectedSectionId?: string | null;
  /** Tells the page when one section is opened on its own (so it can hide everything else in the side panel). */
  onDrillChange?: (drilled: boolean) => void;
  selectedBlockId?: string | null;
  onSelectSection?: (sectionId: string) => void;
  onSelectBlock?: (sectionId: string, blockId: string) => void;
  /** The active store's real theme's registered section types (see
   *  `AddSectionModal`'s own doc comment for the bug this closes) — passed
   *  straight through to the "Add a Section" picker. Optional and defaults
   *  to "show everything," same as before this existed, for any caller that
   *  hasn't resolved a theme yet. */
  supportedSectionTypes?: SectionType[];
  /** Active theme id / template scope, so the Add-section picker offers that theme's own whole-page layouts. */
  layoutThemeId?: string;
  layoutScope?: string;
  /** The store's saved named palettes — passed straight through to every
   *  `SectionCard`'s Color Scheme picker. Optional, defaults to empty (just
   *  the "Theme default" option) for any caller that hasn't loaded them. */
  colorSchemes?: { id: string; name: string; bgColor: string; textColor: string; primaryColor: string }[];
  /** Shown as a small info banner above the list — e.g. explaining that a
   *  Product/Search/Cart/Blog template already has real, locked core
   *  content (a merchant can only add what surrounds it) instead of leaving
   *  them to wonder why a "Main Product" card they can't delete is there,
   *  or reading a plain section list as blank/incomplete. Omitted = no
   *  banner, unchanged from before this prop existed. */
  helperText?: string;
  /** Phase 8 — the store's real installed apps (fetched once by whichever
   *  page renders this editor). Optional; omitted everywhere app blocks
   *  don't apply (e.g. Header/Footer's own, separate editor). */
  installedApps?: AppCatalogEntry[];
  /** Phase 9 — Dynamic Sources: the real resource type (product/collection/
   *  page/article) whatever's currently being edited belongs to — `null`/
   *  `undefined` for a scope with no single real resource to bind against
   *  (Home, Search, Cart, Blog Index). Threaded straight through to every
   *  `SectionCard`/`BlockRow`'s settings form. */
  ownerResource?: MetafieldOwnerResource | null;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [insertAt, setInsertAt] = useState(sections.length);
  // Drill-in: one section open on its own (back arrow returns to the list), like a native app settings screen.
  const [drillId, setDrillId] = useState<string | null>(null);
  const [confirmRemoveDrill, setConfirmRemoveDrill] = useState(false);
  const drillIndex = drillId === null ? -1 : sections.findIndex((s, i) => String(s._id ?? i) === drillId);
  const drilled = drillIndex >= 0 ? sections[drillIndex] : null;
  useLayoutEffect(() => { onDrillChange?.(!!drilled); return () => onDrillChange?.(false); }, [!!drilled]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (selectedSectionId != null && sections.some((s, i) => String(s._id ?? i) === selectedSectionId)) setDrillId(selectedSectionId); }, [selectedSectionId]); // eslint-disable-line react-hooks/exhaustive-deps
  const sectionsFull = sections.length >= MAX_SECTIONS_PER_PAGE;
  const toast = useToast();
  const sectionsRef = useRef(sections);
  useEffect(() => { sectionsRef.current = sections; }, [sections]);
  const library = useSavedSectionLibrary(storeId);
  // the seller's own (Section builder) sections: loaded here so their cards and forms resolve, and offered in "Add section"
  const storeSections = useStoreSectionDefs(storeId);
  const routeStoreId = useParams().storeId;
  const [saveTarget, setSaveTarget] = useState<number | null>(null);
  // Cross-section block move: the block currently being dragged (its own
  // section, its id and its type — the target card needs the type to know
  // whether it accepts it), and the move itself.
  const [moveBlock, setMoveBlock] = useState<{ sectionId: string; blockId: string; type: string } | null>(null);
  const sectionIndexOf = (id: string) => sections.findIndex((s, i) => String(s._id ?? i) === id);
  const dropBlock = (targetSectionId: string, index: number) => {
    const moving = moveBlock;
    setMoveBlock(null);
    if (!moving || moving.sectionId === targetSectionId) return;
    const from = sectionIndexOf(moving.sectionId);
    const to = sectionIndexOf(targetSectionId);
    if (from < 0 || to < 0) return;
    const blockIndex = sections[from].blocks.findIndex((b, j) => String(b._id ?? j) === moving.blockId);
    if (blockIndex < 0) return;
    const block = sections[from].blocks[blockIndex];
    const next = sections.map((s, i) => {
      if (i === from) return { ...s, blocks: s.blocks.filter((_, j) => j !== blockIndex) };
      if (i === to) {
        const blocks = [...s.blocks];
        blocks.splice(Math.max(0, Math.min(index, blocks.length)), 0, block);
        return { ...s, blocks };
      }
      return s;
    });
    onChange(next);
    toast.success(`Block moved to ${SECTION_META_BY_TYPE[sections[to].type as SectionType]?.label ?? sections[to].type}`);
  };
  // A copied section waits in the browser; re-read on every render is cheap (one small localStorage key).
  const clip = readSectionClipboard();
  const pasteProblem = pasteBlockedReason(clip, {
    supportedTypes: supportedSectionTypes,
    isCoreType: type => !!SECTION_META_BY_TYPE[type as SectionType]?.locked,
    themeSectionKnown: s => !!resolveSectionMeta({ type: s.type, settings: s.settings }),
    savedSectionKnown: id => library.items.some(e => e._id === id),
    count: sections.length,
    max: MAX_SECTIONS_PER_PAGE,
  });
  const canPaste = !!clip && !pasteProblem;

  const copySection = (section: Section) => {
    if (copySectionToClipboard(section)) toast.success('Section copied. Use "Paste" on any page.');
    else toast.error('Could not copy: your browser blocked storage.');
  };
  const pasteAt = (index: number) => {
    if (!clip || pasteProblem) { toast.error(pasteProblem ?? 'Nothing to paste'); return; }
    const copy = { ...clip.section } as Section;
    const next = [...sections];
    next.splice(Math.min(index, sections.length), 0, copy);
    onChange(next);
    toast.success('Section pasted');
  };
  const detach = (index: number, entry: SavedSectionEntry) => {
    const copy = cleanSectionCopy({ type: entry.type, settings: entry.settings, blocks: entry.blocks, colorSchemeId: entry.colorSchemeId, enabled: true });
    onChange(sections.map((s, j) => (j === index ? { ...(copy as unknown as Section), _id: s._id, enabled: s.enabled, locked: s.locked } : s)));
    toast.success('Done: this page now has its own copy. Changing it will not change your other pages.');
  };
  const saveToLibrary = async (index: number, name: string, replaceHere: boolean) => {
    const section = sections[index];
    if (!section) return;
    const copy = cleanSectionCopy(section);
    const entry = await library.create({ name, type: copy.type, settings: copy.settings, blocks: copy.blocks, colorSchemeId: copy.colorSchemeId });
    if (replaceHere) {
      onChange(sections.map((s, j) => (j === index ? { _id: s._id, type: 'saved_section', settings: { savedSectionId: entry._id }, blocks: [], enabled: s.enabled, locked: s.locked } as Section : s)));
    }
    toast.success(replaceHere ? 'Saved to your library and used here' : 'Saved to your library');
  };

  return (
    <div className={`flex flex-col gap-3${drilled ? " sx-drilled" : ""}`}>
      {helperText && !drilled && (
        <div className="flex items-start gap-2 px-3.5 py-3 rounded-xl bg-brand-pale-orange/60 border border-brand-orange/15">
          <Info size={15} className="text-brand-orange shrink-0 mt-0.5" />
          <p className="text-[12.5px] text-charcoal leading-relaxed">{helperText}</p>
        </div>
      )}

      {sections.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-14 border-2 border-dashed border-bone rounded-2xl bg-white/60 text-center px-6">
          <div className="w-12 h-12 rounded-xl bg-brand-pale-orange flex items-center justify-center">
            <LayoutTemplate size={22} className="text-brand-orange" />
          </div>
          <div>
            <p className="text-[14px] font-bold text-charcoal">This page is empty</p>
            <p className="text-[12.5px] text-slate mt-1 max-w-[320px]">Add your first section — a hero banner, your products, or anything else — to start building this page.</p>
          </div>
          <button onClick={() => { setInsertAt(sections.length); setShowAdd(true); }}
            className="flex items-center gap-1.5 px-4 py-[9px] mt-1 text-[13px] font-bold rounded-[9px] border-none text-white cursor-pointer transition-colors"
            style={{ background: '#D97757' }}>
            <Plus size={14} /> Add Your First Section
          </button>
        </div>
      )}

      {sections.length > 0 && (
        <>
          {drilled && (
            <button type="button" onClick={() => setDrillId(null)}
              className="flex items-center gap-1.5 self-start px-2 py-1.5 -ml-1 text-[12.5px] font-semibold text-slate hover:text-charcoal bg-transparent border-none cursor-pointer rounded-md hover:bg-cream">
              <ArrowLeft size={14} /> All sections
            </button>
          )}
          <SortableList
            items={drilled ? [drilled] : sections}
            keyFor={(s, i) => s._id ?? `new-${i}`}
            onReorder={drilled ? () => {} : onChange}
            isLocked={s => !!drilled || (!!SECTION_META_BY_TYPE[s.type]?.locked && !SECTION_META_BY_TYPE[s.type]?.pinned) || !!s.locked}
            renderInsertion={index => false && index < sections.length ? (
              <button
                type="button"
                aria-label={`Add section at position ${index + 1}`}
                onClick={() => { setInsertAt(index); setShowAdd(true); }}
                className="group flex h-1.5 w-full items-center justify-center border-0 bg-transparent p-0 cursor-pointer transition-[height] hover:h-8 focus-visible:h-8"
              >
                <span className="flex items-center gap-1 rounded-full border border-bone bg-white px-2 py-1 text-[10px] font-semibold text-slate opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Plus size={11} /> Add section here
                </span>
              </button>
            ) : null}
          >
            {(section, iArg) => {
              const i = drilled ? drillIndex : iArg;
              // Must match `FashionSectionRenderer`'s own `String(section._id
              // ?? i)` exactly — same array, same order, same fallback — so a
              // click in the preview and a card here agree on "which section."
              const sectionId = String(section._id ?? i);
              return (
                <div onMouseEnter={() => onHoverSection?.(sectionId)} onMouseLeave={() => onHoverSection?.(null)}>
                <SectionCard
                  drill={{ active: !!drilled, onOpen: () => setDrillId(sectionId), onBack: () => setDrillId(null) }}
                  section={section}
                  sectionId={sectionId}
                  isSelected={selectedSectionId === sectionId}
                  selectedBlockId={selectedBlockId}
                  onSelectSection={onSelectSection}
                  onSelectBlock={onSelectBlock}
                  onChange={next => onChange(sections.map((s, j) => j === i ? next : s))}
                  onRemove={() => {
                    const next = sections.filter((_, j) => j !== i);
                    onChange(next);
                    onPersist(next);
                  }}
                  onDuplicate={() => {
                    // A duplicate of a library section is its own copy (like Shopify): editing one must not change the other.
                    const entry = section.type === 'saved_section' ? library.items.find(e => e._id === section.settings?.savedSectionId) : undefined;
                    const copy = entry
                      ? { ...(cleanSectionCopy({ type: entry.type, settings: entry.settings, blocks: entry.blocks, colorSchemeId: entry.colorSchemeId, enabled: true }) as unknown as Section), enabled: section.enabled }
                      : cloneWithoutId(section);
                    const next = [...sections];
                    next.splice(i + 1, 0, copy);
                    onChange(next);
                    if (entry) toast.success('Separate copy made. Changing it will not change the shared section.');
                  }}
                  onPersistBlockRemove={nextSection => onPersist(sections.map((s, j) => j === i ? nextSection : s))}
                  pageOptions={pageOptions}
                  storeId={storeId}
                  colorSchemes={colorSchemes}
                  installedApps={installedApps}
                  ownerResource={ownerResource}
                  library={library}
                  savedEntry={section.type === 'saved_section' ? library.items.find(e => e._id === section.settings?.savedSectionId) : undefined}
                  canPaste={canPaste}
                  onCopy={() => copySection(section)}
                  onPasteBelow={() => pasteAt(i + 1)}
                  onSaveToLibrary={() => setSaveTarget(i)}
                  onDetach={entry => detach(i, entry)}
                  moveBlock={moveBlock}
                  onMoveStartBlock={(sectionId, blockId, type) => setMoveBlock({ sectionId, blockId, type })}
                  onMoveEndBlock={() => setMoveBlock(null)}
                  onDropBlock={dropBlock}
                />
                </div>
              );
            }}
          </SortableList>

          {drilled && (() => {
            const lockedCore = !!SECTION_META_BY_TYPE[drilled.type as SectionType]?.locked || !!drilled.locked;
            return (
              <div className="sticky bottom-0 -mx-1 mt-2 flex gap-2 border-t border-bone bg-[#FAF9F5] px-1 pb-1 pt-3">
                <button type="button" disabled={lockedCore} onClick={() => setConfirmRemoveDrill(true)} title={lockedCore ? 'This section cannot be removed' : undefined}
                  className="flex-1 px-3 py-2.5 text-[13px] font-semibold rounded-[9px] border border-error/20 bg-error/5 text-error cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">Remove Section</button>
                {!NOT_LIBRARY_SAVEABLE.includes(drilled.type) && (
                  <button type="button" onClick={() => setSaveTarget(drillIndex)}
                    className="flex-1 px-3 py-2.5 text-[13px] font-semibold rounded-[9px] border border-bone bg-white text-charcoal cursor-pointer hover:bg-cream">Save Preset</button>
                )}
              </div>
            );
          })()}
          {confirmRemoveDrill && drilled && (
            <ConfirmDialog
              title="Remove section"
              message="Remove this section and everything in it? This cannot be undone."
              confirmLabel="Remove Section"
              onCancel={() => setConfirmRemoveDrill(false)}
              onConfirm={() => { setConfirmRemoveDrill(false); const next = sections.filter((_, j) => j !== drillIndex); onChange(next); onPersist(next); }}
            />
          )}
          {!drilled && <div className="flex gap-2">
          <button
            onClick={() => { setInsertAt(sections.length); setShowAdd(true); }}
            disabled={sectionsFull}
            className="flex items-center justify-center gap-1.5 px-4 py-[10px] text-[13px] font-semibold rounded-[9px] border-2 border-dashed border-bone bg-transparent text-slate hover:border-brand-orange/40 hover:text-brand-orange cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-bone disabled:hover:text-slate"
          >
            <Plus size={14} /> Add Section
          </button>
          <button type="button" onClick={() => pasteAt(sections.length)} disabled={!canPaste} title={canPaste ? 'Paste the copied section at the end' : (pasteProblem ?? undefined)}
            className="flex items-center justify-center gap-1.5 px-4 py-[10px] text-[13px] font-semibold rounded-[9px] border-2 border-dashed border-bone bg-transparent text-slate hover:border-brand-orange/40 hover:text-brand-orange cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-bone disabled:hover:text-slate">
            <ClipboardPaste size={14} /> Paste
          </button>
          </div>}
          {sectionsFull && <p className="text-[11.5px] text-slate text-center -mt-1">Limit reached: {MAX_SECTIONS_PER_PAGE} sections</p>}
        </>
      )}

      {showAdd && (
        <AddSectionModal
          onClose={() => setShowAdd(false)}
          supportedTypes={supportedSectionTypes}
          layoutThemeId={layoutThemeId}
          previewTheme={previewTheme}
          layoutScope={layoutScope}
          library={library}
          storeSections={storeSections}
          builderPath={routeStoreId ? `/store/${routeStoreId}/online-store/section-builder` : undefined}
          onRefreshMine={storeId ? () => invalidateStoreSectionDefs(storeId) : undefined}
          returnTo={`${window.location.pathname}${window.location.search}`}
          onPickSaved={entry => {
            const next = [...sections];
            next.splice(Math.min(insertAt, sections.length), 0, { type: 'saved_section', settings: { savedSectionId: entry._id }, blocks: [] } as Section);
            onChange(next);
            const added = next[Math.min(insertAt, sections.length)];
            onSelectSection?.(String(added?._id ?? Math.min(insertAt, sections.length))); // show the new section in the preview
          }}
          onPick={picked => {
            const next = [...sections];
            const inserted = picked.map(p => ({ type: p.type, settings: p.settings, blocks: p.blocks }) as Section);
            next.splice(Math.min(insertAt, sections.length), 0, ...inserted);
            onChange(next);
            // Undo only removes exactly what was just added; if the seller already edited it, they are told to remove it by hand.
            sectionsRef.current = next;
            toast.info(inserted.length > 1 ? `${inserted.length} sections added. Click here to undo.` : 'Section added. Click here to undo.', () => {
              const cur = sectionsRef.current;
              if (inserted.every(s => cur.includes(s))) onChange(cur.filter(s => !inserted.includes(s)));
              else toast.info('You already changed it. Remove it from the section menu instead.');
            });
            onSelectSection?.(String(inserted[0]?._id ?? Math.min(insertAt, sections.length))); // show the new section in the preview
          }}
        />
      )}
      {saveTarget !== null && sections[saveTarget] && (
        <SaveToLibraryDialog
          defaultName={String(sections[saveTarget].settings?.heading || SECTION_META_BY_TYPE[sections[saveTarget].type]?.label || 'My section').slice(0, 60)}
          onSave={(name, replaceHere) => saveToLibrary(saveTarget, name, replaceHere)}
          onClose={() => setSaveTarget(null)}
        />
      )}
    </div>
  );
}
