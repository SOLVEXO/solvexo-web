import { describe, expect, it } from 'vitest';
import type { Section } from '@/api/services/storefrontTypes';
import { ensureIds, newObjectId } from './clientIds';

describe('client-side ids for new sections and blocks', () => {
  it('makes 24-character hex ids that differ', () => {
    const a = newObjectId();
    expect(a).toMatch(/^[0-9a-f]{24}$/);
    expect(newObjectId()).not.toBe(a);
  });

  it('gives only the items without an id one, keeps the objects and the array', () => {
    const saved = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', type: 'rich_text', settings: {}, blocks: [{ _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', type: 'text', settings: {} }] } as unknown as Section;
    const fresh = { type: 'hero', settings: {}, blocks: [{ type: 'slide', settings: {} }] } as unknown as Section;
    const list = [saved, fresh];
    const out = ensureIds(list);
    expect(out).toBe(list);
    expect(out[0]).toBe(saved);
    expect(saved._id).toBe('aaaaaaaaaaaaaaaaaaaaaaaa');
    expect(saved.blocks[0]._id).toBe('bbbbbbbbbbbbbbbbbbbbbbbb');
    expect(fresh._id).toMatch(/^[0-9a-f]{24}$/);
    expect(fresh.blocks[0]._id).toMatch(/^[0-9a-f]{24}$/);
    const firstId = fresh._id;
    ensureIds(list);
    expect(fresh._id).toBe(firstId);
  });
});
