/**
 * Nested blocks in the editor: which block types may hold children, how deep, how many, and tree helpers.
 * Keep the table and the limits equal to solvexo-api `BLOCK_ALLOWED_CHILD_TYPES`, `MAX_BLOCK_DEPTH`, `MAX_CHILD_BLOCKS`
 * (src/common/store-content/section-settings.validator.ts).
 */
import type { Block } from '@/api/services/storefrontTypes';

export const MAX_BLOCK_DEPTH = 3;
export const MAX_CHILD_BLOCKS = 20;

export const BLOCK_ALLOWED_CHILD_TYPES: Record<string, readonly string[]> = {
  group: ['group', 'layout_item', 'paragraph', 'heading', 'image', 'video', 'quote', 'list', 'divider'],
};

/** What a "Group" in a Free Layout section offers inside it (the section's own item type, and a nested group). */
export const GROUP_CHILD_TYPES_IN: Record<string, readonly string[]> = {
  layout_grid: ['layout_item', 'group'],
  rich_text: ['paragraph', 'heading', 'image', 'quote', 'list', 'divider', 'group'],
};

export function countBlocks(blocks: readonly Block[] | null | undefined): number {
  let n = 0;
  for (const b of blocks ?? []) n += 1 + countBlocks(b.blocks);
  return n;
}

export function blockDepth(blocks: readonly Block[] | null | undefined): number {
  let deepest = 0;
  for (const b of blocks ?? []) deepest = Math.max(deepest, 1 + blockDepth(b.blocks));
  return deepest;
}

/** Child types the "Add" menu of a container at `depth` (1 = a section's own block) may offer in the given section type. */
export function addableChildTypes(parentType: string, sectionType: string, depth: number): string[] {
  const allowedHere = BLOCK_ALLOWED_CHILD_TYPES[parentType] ?? [];
  const offered = GROUP_CHILD_TYPES_IN[sectionType] ?? allowedHere;
  return offered.filter((t) => allowedHere.includes(t) && (t !== 'group' || depth + 1 < MAX_BLOCK_DEPTH));
}

/** A copy without any `_id`, children included, so a duplicated block is stored as a new document with new ids. */
export function stripBlockIds<T extends Block>(block: T): T {
  const { _id, blocks, ...rest } = block;
  void _id;
  const copy: Block = JSON.parse(JSON.stringify(rest));
  if (Array.isArray(blocks)) copy.blocks = blocks.map((b) => stripBlockIds(b));
  return copy as T;
}

export interface MoveDestination { id: string | null; label: string }

function findBlock(blocks: readonly Block[], id: string): Block | null {
  for (const b of blocks) {
    if (b._id === id) return b;
    const inner = findBlock(b.blocks ?? [], id);
    if (inner) return inner;
  }
  return null;
}

function withoutBlock(blocks: readonly Block[], id: string): Block[] {
  return blocks.filter((b) => b._id !== id).map((b) => (b.blocks ? { ...b, blocks: withoutBlock(b.blocks, id) } : b));
}

function groupLabel(_b: Block, n: number): string {
  return `Group ${n}`;
}

/** Where a block may be moved: the section's top level, or any group it is not part of, within the depth / child-count / type rules. */
export function moveDestinations(blocks: readonly Block[], blockId: string, sectionType: string, topLevelAllowed: boolean): MoveDestination[] {
  const moving = findBlock(blocks, blockId);
  if (!moving) return [];
  const movingDepth = blockDepth([moving]);
  const out: MoveDestination[] = [];
  const parentOf = (id: string, list: readonly Block[], parent: Block | null): Block | null | undefined => {
    for (const b of list) {
      if (b._id === id) return parent;
      const r = parentOf(id, b.blocks ?? [], b);
      if (r !== undefined) return r;
    }
    return undefined;
  };
  const currentParent = parentOf(blockId, blocks, null);
  if (topLevelAllowed && currentParent !== null) out.push({ id: null, label: 'Top level of the section' });
  let n = 0;
  const visit = (list: readonly Block[], depth: number) => {
    for (const g of list) {
      if (g.type !== 'group') continue;
      n += 1;
      const gid = g._id;
      if (g._id !== blockId && gid) {
        const allowed = addableChildTypes('group', sectionType, depth).includes(moving.type);
        const fits = depth + movingDepth <= MAX_BLOCK_DEPTH && (g.blocks?.length ?? 0) < MAX_CHILD_BLOCKS;
        if (allowed && fits && currentParent?._id !== gid) out.push({ id: gid, label: `Into ${groupLabel(g, n)}` });
      }
      if (g._id !== blockId) visit(g.blocks ?? [], depth + 1);
    }
  };
  visit(blocks, 1);
  return out;
}

/** Moves a block (with its children) to the end of the destination group, or to the end of the top level when `destId` is null. */
export function moveBlockInTree(blocks: readonly Block[], blockId: string, destId: string | null): Block[] {
  const moving = findBlock(blocks, blockId);
  if (!moving) return [...blocks];
  const rest = withoutBlock(blocks, blockId);
  if (destId === null) return [...rest, moving];
  const insert = (list: readonly Block[]): Block[] =>
    list.map((b) => (b._id === destId ? { ...b, blocks: [...(b.blocks ?? []), moving] } : b.blocks ? { ...b, blocks: insert(b.blocks) } : b));
  return insert(rest);
}
