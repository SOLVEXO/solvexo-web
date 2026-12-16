import { describe, it, expect } from 'vitest';
import { blockStyle } from './blockStyle';

describe('block Style: rest rotation, flat shadow, straighten on hover', () => {
  it('rotates at rest and straightens on hover', () => {
    const bs = blockStyle({ rotate: -2, hover: 'straighten' })!;
    expect((bs.style as Record<string, unknown>).transform).toBe('rotate(-2deg)');
    expect(bs.className).toContain('bs-hov-straighten');
  });
  it('makes a hard offset shadow with no blur and ignores bad colours', () => {
    const bs = blockStyle({ hardShadowColor: '#000000', hardShadowX: 8, hardShadowY: 10 })!;
    expect((bs.style as Record<string, unknown>).boxShadow).toBe('8px 10px 0 #000000');
    expect(blockStyle({ hardShadowColor: 'black' })).toBeNull();
  });
  it('clamps the rotation', () => {
    expect((blockStyle({ rotate: 999 })!.style as Record<string, unknown>).transform).toBe('rotate(180deg)');
  });
});
