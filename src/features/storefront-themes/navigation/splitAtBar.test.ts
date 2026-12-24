import { describe, expect, it } from 'vitest';
import type { Section } from '@/api/services/storefrontTypes';
import { splitAtBar } from './splitAtBar';

const s = (type: string, id: string) => ({ type, _id: id, settings: {}, blocks: [] }) as unknown as Section;
const ids = (list: Section[]) => list.map((x) => x._id);

describe('splitAtBar', () => {
  const a = s('marquee', 'a');
  const b = s('rich_text', 'b');
  const bar = s('chrome_bar', 'bar');

  it('without a marker the old position rule applies (header: below unless above)', () => {
    expect(ids(splitAtBar([a, b], undefined, 'header').below)).toEqual(['a', 'b']);
    expect(splitAtBar([a, b], undefined, 'header').above).toEqual([]);
    expect(ids(splitAtBar([a, b], 'above', 'header').above)).toEqual(['a', 'b']);
  });

  it('without a marker the old position rule applies (footer: above unless below)', () => {
    expect(ids(splitAtBar([a, b], undefined, 'footer').above)).toEqual(['a', 'b']);
    expect(ids(splitAtBar([a, b], 'below', 'footer').below)).toEqual(['a', 'b']);
  });

  it('with a marker the sections before it go above and the ones after it below, whatever the position says', () => {
    const r = splitAtBar([a, bar, b], 'above', 'header');
    expect(ids(r.above)).toEqual(['a']);
    expect(ids(r.below)).toEqual(['b']);
    const f = splitAtBar([bar, a, b], 'below', 'footer');
    expect(f.above).toEqual([]);
    expect(ids(f.below)).toEqual(['a', 'b']);
  });

  it('copes with no list and never returns the marker itself', () => {
    expect(splitAtBar(undefined, null, 'header')).toEqual({ above: [], below: [] });
    expect([...splitAtBar([a, bar, bar, b], null, 'header').above, ...splitAtBar([a, bar, bar, b], null, 'header').below].some((x) => x.type === 'chrome_bar')).toBe(false);
  });
});
