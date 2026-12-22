import { describe, expect, it } from 'vitest';
import { imageAlt } from './imageAlt';

const p = { name: 'Shoe', imageAlts: [{ url: 'a.jpg', alt: 'Red shoe, side view' }] };

describe('imageAlt', () => {
  it('uses the seller description for that photo', () => expect(imageAlt(p, 'a.jpg')).toBe('Red shoe, side view'));
  it('falls back to the product name', () => {
    expect(imageAlt(p, 'b.jpg')).toBe('Shoe');
    expect(imageAlt({ name: 'Shoe' }, 'a.jpg')).toBe('Shoe');
  });
  it('is safe with nothing', () => expect(imageAlt(null, undefined)).toBe(''));
});
