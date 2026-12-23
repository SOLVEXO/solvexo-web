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
