import { describe, expect, it } from 'vitest';
import { bare, eligible, filterBySegments, teaserVisible, frequencyOk, matchPath, pageKind, pagesOk, scheduleOk, type RuleContext } from './campaignRules';
import type { PublicCampaign } from './campaignTypes';

const ctx = (o: Partial<RuleContext> = {}): RuleContext => ({
  pathname: '/', now: new Date('2026-06-10T10:00:00Z'), isMobile: false, loggedIn: false, cartCount: 0, cartValue: 0,
  language: 'en', country: null, visitor: 'new', pageViews: 1, timeZone: 'UTC', ...o,
});
const camp = (rules: PublicCampaign['rules'], kind: PublicCampaign['kind'] = 'popup'): PublicCampaign => ({ id: 'c1', kind, design: { blocks: [] } as never, rules, v: 1 });

describe('paths', () => {
  it('strips a language folder but keeps a real page', () => {
    expect(bare('/ur/product/x')).toBe('/product/x');
    expect(bare('/faq')).toBe('/faq');
    expect(bare('/')).toBe('/');
  });
  it('classifies pages', () => {
    expect(pageKind('/')).toBe('home');
    expect(pageKind('/products/shirt')).toBe('product');
    expect(pageKind('/collections/sale')).toBe('collection');
    expect(pageKind('/cart')).toBe('cart');
    expect(pageKind('/blogs/news')).toBe('blog');
    expect(pageKind('/faqs')).toBe('other');
  });
  it('matches wildcard patterns with or without a trailing slash', () => {
    expect(matchPath('/collections/*', '/collections/sale')).toBe(true);
    expect(matchPath('/blog', '/blog/')).toBe(true);
    expect(matchPath('/blog', '/blogs')).toBe(false);
  });
  it('keeps blocking popups off checkout and sign-in unless listed by hand', () => {
    expect(pagesOk(camp({ pages: 'all' }), ctx({ pathname: '/checkout' }), [])).toBe(false);
    expect(pagesOk(camp({ pages: 'custom', pageList: ['/checkout'] }), ctx({ pathname: '/checkout' }), [])).toBe(true);
    expect(pagesOk(camp({ pages: 'all' }, 'top_bar'), ctx({ pathname: '/checkout' }), [])).toBe(true);
    expect(pagesOk(camp({ pages: 'all', excludePaths: ['/faqs'] }), ctx({ pathname: '/faqs' }), [])).toBe(false);
  });
});

describe('schedule', () => {
  it('respects start / end', () => {
    expect(scheduleOk({ startAt: '2026-06-11T00:00:00Z' }, new Date('2026-06-10T10:00:00Z'), 'UTC')).toBe(false);
    expect(scheduleOk({ endAt: '2026-06-09T00:00:00Z' }, new Date('2026-06-10T10:00:00Z'), 'UTC')).toBe(false);
    expect(scheduleOk({ startAt: '2026-06-01T00:00:00Z', endAt: '2026-06-30T00:00:00Z' }, new Date('2026-06-10T10:00:00Z'), 'UTC')).toBe(true);
  });
  it('days and time-of-day window, including past midnight', () => {
    const wed = new Date('2026-06-10T10:00:00Z'); // Wednesday
    expect(scheduleOk({ days: [3] }, wed, 'UTC')).toBe(true);
    expect(scheduleOk({ days: [0, 6] }, wed, 'UTC')).toBe(false);
    expect(scheduleOk({ fromTime: '09:00', toTime: '12:00' }, wed, 'UTC')).toBe(true);
    expect(scheduleOk({ fromTime: '11:00', toTime: '12:00' }, wed, 'UTC')).toBe(false);
    expect(scheduleOk({ fromTime: '22:00', toTime: '06:00' }, new Date('2026-06-10T23:30:00Z'), 'UTC')).toBe(true);
    expect(scheduleOk({ fromTime: '22:00', toTime: '06:00' }, wed, 'UTC')).toBe(false);
  });
});

describe('audience + eligibility', () => {
  it('filters by device, login, cart and visitor kind', () => {
    expect(eligible(camp({ audience: { devices: 'mobile' } }), ctx(), [])).toBe(false);
    expect(eligible(camp({ audience: { devices: 'mobile' } }), ctx({ isMobile: true }), [])).toBe(true);
    expect(eligible(camp({ audience: { auth: 'logged_in' } }), ctx(), [])).toBe(false);
    expect(eligible(camp({ audience: { cart: 'has_items' } }), ctx({ cartCount: 2 }), [])).toBe(true);
    expect(eligible(camp({ audience: { cartMinValue: 100 } }), ctx({ cartCount: 1, cartValue: 50 }), [])).toBe(false);
    expect(eligible(camp({ audience: { visitor: 'returning' } }), ctx(), [])).toBe(false);
    expect(eligible(camp({ minPageViews: 3 }), ctx({ pageViews: 2 }), [])).toBe(false);
  });
});

describe('frequency memory', () => {
  const now = 1_800_000_000_000;
  it('once / session / always', () => {
    expect(frequencyOk('popup', { mode: 'once' }, {}, false, now)).toBe(true);
    expect(frequencyOk('popup', { mode: 'once' }, { seen: now - 1 }, false, now)).toBe(false);
    expect(frequencyOk('popup', { mode: 'session' }, {}, true, now)).toBe(false);
    expect(frequencyOk('popup', { mode: 'always' }, { seen: now - 1 }, true, now)).toBe(true);
  });
  it('days: waits N days after it was seen or closed', () => {
    expect(frequencyOk('popup', { mode: 'days', days: 7 }, { seen: now - 3 * 86_400_000 }, false, now)).toBe(false);
    expect(frequencyOk('popup', { mode: 'days', days: 7 }, { closed: now - 8 * 86_400_000 }, false, now)).toBe(true);
  });
  it('a converted shopper is not asked again, but an age gate still re-asks after its days', () => {
    expect(frequencyOk('popup', { mode: 'always' }, { converted: now - 1 }, false, now)).toBe(false);
    expect(frequencyOk('popup', { mode: 'always', afterConvert: 'normal' }, { converted: now - 1 }, false, now)).toBe(true);
    expect(frequencyOk('age_gate', undefined, { seen: now - 31 * 86_400_000, converted: now - 31 * 86_400_000 }, false, now)).toBe(true);
    expect(frequencyOk('age_gate', undefined, { seen: now - 5 * 86_400_000 }, false, now)).toBe(false);
  });
});

describe('segment-targeted campaigns', () => {
  const plain = camp({});
  const seg = { ...camp({ audience: { segmentId: 'a'.repeat(24) } }), id: 'c2' };
  it('keeps everything for a customer who is in the segment', () => {
    expect(filterBySegments([plain, seg], ['a'.repeat(24)]).map(c => c.id)).toEqual(['c1', 'c2']);
  });
  it('drops the segment campaign for someone outside it, and for anyone we cannot place (guest or failed lookup)', () => {
    expect(filterBySegments([plain, seg], ['b'.repeat(24)]).map(c => c.id)).toEqual(['c1']);
    expect(filterBySegments([plain, seg], []).map(c => c.id)).toEqual(['c1']);
    expect(filterBySegments([plain, seg], null).map(c => c.id)).toEqual(['c1']);
  });
});

describe('teaser tab', () => {
  const popup = (minimizable: boolean, kind: PublicCampaign['kind'] = 'popup') => ({ ...camp({}, kind), design: { blocks: [], minimizable } as never });
  it('shows after a close, not before, and never after the visitor converted', () => {
    expect(teaserVisible(popup(true), { closed: 1 })).toBe(true);
    expect(teaserVisible(popup(true), {})).toBe(false);
    expect(teaserVisible(popup(true), { closed: 1, converted: 2 })).toBe(false);
  });
  it('only when the seller switched it on, and never for bars, banners or gates', () => {
    expect(teaserVisible(popup(false), { closed: 1 })).toBe(false);
    expect(teaserVisible(popup(true, 'top_bar'), { closed: 1 })).toBe(false);
    expect(teaserVisible(popup(true, 'notice_banner'), { closed: 1 })).toBe(false);
    expect(teaserVisible(popup(true, 'age_gate'), { closed: 1 })).toBe(false);
  });
});
