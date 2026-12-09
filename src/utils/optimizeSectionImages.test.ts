import { describe, expect, it } from 'vitest';
import { optimizeImages, optimizeImageUrl } from './optimizeSectionImages';

const PLAIN = 'https://res.cloudinary.com/demo/image/upload/v1796/uploads/a.jpg';

describe('optimizeImageUrl', () => {
  it('adds a size cap and modern format to a plain upload', () => {
    expect(optimizeImageUrl(PLAIN)).toBe('https://res.cloudinary.com/demo/image/upload/w_2000,c_limit,q_auto,f_auto/v1796/uploads/a.jpg');
  });
  it('leaves an already transformed URL alone', () => {
    const own = 'https://res.cloudinary.com/demo/image/upload/c_fill,w_400,h_300/v1/a.jpg';
    expect(optimizeImageUrl(own)).toBe(own);
  });
  it('leaves other hosts, videos, gifs, svgs and plain text alone', () => {
    for (const v of ['https://example.com/a.jpg', 'https://res.cloudinary.com/demo/video/upload/v1/a.mp4', 'https://res.cloudinary.com/demo/image/upload/v1/a.gif', 'https://res.cloudinary.com/demo/image/upload/v1/a.svg', 'Hello', '']) {
      expect(optimizeImageUrl(v)).toBe(v);
    }
  });
});

describe('optimizeImages', () => {
  it('rewrites nested section settings and blocks', () => {
    const section = { _id: 's1', settings: { imageUrl: PLAIN, heading: 'Hi' }, blocks: [{ settings: { imageUrl: PLAIN } }] };
    const out = optimizeImages(section);
    expect(out.settings.imageUrl).toContain('w_2000');
    expect(out.blocks[0].settings.imageUrl).toContain('w_2000');
    expect(out.settings.heading).toBe('Hi');
    expect(section.settings.imageUrl).toBe(PLAIN); // input untouched
  });
  it('returns the same object when nothing changes (keeps React memoisation stable)', () => {
    const section = { _id: 's2', settings: { heading: 'No pictures here' }, blocks: [] };
    expect(optimizeImages(section)).toBe(section);
  });
});
