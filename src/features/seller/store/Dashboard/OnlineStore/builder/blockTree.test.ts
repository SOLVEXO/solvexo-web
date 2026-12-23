import { describe, it, expect } from 'vitest';
import type { Block } from '@/api/services/storefrontTypes';
import { addableChildTypes, blockDepth, countBlocks, stripBlockIds } from './blockTree';

const tree: Block[] = [
  { _id: 'a', type: 'group', settings: {}, blocks: [{ _id: 'b', type: 'layout_item', settings: { kind: 'text' } }, { _id: 'c', type: 'group', settings: {}, blocks: [{ _id: 'd', type: 'layout_item', settings: {} }] }] },
  { _id: 'e', type: 'layout_item', settings: {} },
];

describe('block tree helpers (editor)', () => {
  it('counts and measures', () => {
    expect(countBlocks(tree)).toBe(5);
    expect(blockDepth(tree)).toBe(3);
    expect(countBlocks(undefined)).toBe(0);
  });

  it('offers a nested group only while it can still hold items', () => {
    expect(addableChildTypes('group', 'layout_grid', 1)).toEqual(['layout_item', 'group']);
    expect(addableChildTypes('group', 'layout_grid', 2)).toEqual(['layout_item']);
    expect(addableChildTypes('group', 'layout_grid', 3)).toEqual(['layout_item']);
    expect(addableChildTypes('heading', 'layout_grid', 1)).toEqual([]);
  });

  it('strips every id in a duplicated block, children included, without touching the original', () => {
    const copy = stripBlockIds(tree[0]);
    expect(JSON.stringify(copy)).not.toContain('"_id"');
    expect(countBlocks([copy])).toBe(4);
    expect(tree[0]._id).toBe('a');
    expect(tree[0].blocks?.[0]._id).toBe('b');
  });
});

import { moveBlockInTree, moveDestinations } from './blockTree';

describe('moving blocks between levels', () => {
  const t: Block[] = [
    { _id: 'g1', type: 'group', settings: {}, blocks: [{ _id: 'x', type: 'layout_item', settings: {} }] },
    { _id: 'g2', type: 'group', settings: {}, blocks: [] },
    { _id: 'y', type: 'layout_item', settings: {} },
  ];
  it('lists legal destinations', () => {
    expect(moveDestinations(t, 'y', 'layout_grid', true).map((d) => d.id)).toEqual(['g1', 'g2']);
    expect(moveDestinations(t, 'x', 'layout_grid', true).map((d) => d.id)).toEqual([null, 'g2']);
    expect(moveDestinations(t, 'g1', 'layout_grid', true).map((d) => d.id)).toEqual(['g2']);
  });
  it('moves with children and keeps the rest', () => {
    const moved = moveBlockInTree(t, 'y', 'g2');
    expect(moved.map((b) => b._id)).toEqual(['g1', 'g2']);
    expect(moved[1].blocks?.[0]._id).toBe('y');
    const out = moveBlockInTree(t, 'x', null);
    expect(out.map((b) => b._id)).toEqual(['g1', 'g2', 'y', 'x']);
    expect(countBlocks(out)).toBe(countBlocks(t));
  });
  it('never moves a group into itself or its own subtree', () => {
    const deep: Block[] = [{ _id: 'a', type: 'group', settings: {}, blocks: [{ _id: 'b', type: 'group', settings: {}, blocks: [] }] }];
    expect(moveDestinations(deep, 'a', 'layout_grid', true).map((d) => d.id)).toEqual([]);
  });
});
