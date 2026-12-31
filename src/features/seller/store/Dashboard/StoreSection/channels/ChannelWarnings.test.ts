import { describe, expect, it } from 'vitest';
import { buildWarnings } from './channelWarningRules';

describe('buildWarnings', () => {
  it('says nothing when the store can sell', () => {
    expect(buildWarnings({ privacyMode: 'public', zoneCount: 1, publishedPolicies: ['refund_policy', 'shipping_policy', 'privacy_policy'] })).toEqual([]);
  });
  it('reports a closed store, no shipping zone and missing policies', () => {
    const w = buildWarnings({ privacyMode: 'coming_soon', zoneCount: 0, publishedPolicies: ['privacy_policy'] });
    expect(w.map(x => x.id)).toEqual(['locked', 'shipping', 'policies']);
    expect(w[2].text).toContain('refund, shipping');
  });
  it('claims nothing about what could not be read', () => {
    expect(buildWarnings({ privacyMode: 'public', zoneCount: null, publishedPolicies: null })).toEqual([]);
  });
});
