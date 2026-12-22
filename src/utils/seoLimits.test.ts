import { describe, expect, it } from 'vitest';
import { SEO_LIMITS, seoCounterTone } from './seoLimits';

describe('seoCounterTone', () => {
  it('follows ideal then max', () => {
    const { ideal, max } = SEO_LIMITS.title;
    expect(seoCounterTone(0, ideal, max)).toBe('empty');
    expect(seoCounterTone(ideal, ideal, max)).toBe('ok');
    expect(seoCounterTone(ideal + 1, ideal, max)).toBe('warn');
    expect(seoCounterTone(max, ideal, max)).toBe('warn');
    expect(seoCounterTone(max + 1, ideal, max)).toBe('over');
  });
});
