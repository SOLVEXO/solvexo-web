import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const PIXEL = { facebookPixelId: '123456789012345', googleAnalyticsId: 'G-ABCD1234', googleAdsId: null, googleAdsConversionLabel: null, tiktokPixelId: null };

async function load() {
  vi.resetModules();
  return import('./trackingPixels');
}

/** Meta and TikTok match events to the catalog by the feed item id, which is the VARIANT id (as on Shopify). */
describe('catalog ids in pixel events', () => {
  let fbq: ReturnType<typeof vi.fn>;
  let gtag: ReturnType<typeof vi.fn>;
  let ttqTrack: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fbq = vi.fn(); gtag = vi.fn(); ttqTrack = vi.fn();
    const w = window as unknown as Record<string, unknown>;
    w.fbq = fbq; w.gtag = gtag; w.ttq = { track: ttqTrack, page: vi.fn(), load: vi.fn() };
    document.getElementById('solvexo-fb-pixel')?.remove();
  });
  afterEach(() => { const w = window as unknown as Record<string, unknown>; delete w.fbq; delete w.gtag; delete w.ttq; });

  const ITEM = { id: 'p1', variantId: 'v1', name: 'Blue Shirt', price: 100, quantity: 2 };

  it('Meta gets the variant id in content_ids and contents', async () => {
    const m = await load();
    m.loadPixelScripts(PIXEL, { analytics: true, marketing: true }, 's1');
    m.trackPixelEvent('AddToCart', { value: 200, currency: 'PKR', items: [ITEM] });
    const data = fbq.mock.calls.find(c => c[1] === 'AddToCart')![2];
    expect(data.content_ids).toEqual(['v1']);
    expect(data.content_type).toBe('product');
    expect(data.contents).toEqual([{ id: 'v1', quantity: 2, item_price: 100 }]);
  });

  it('TikTok gets the variant id too', async () => {
    const m = await load();
    (window as unknown as { ttq: { track: unknown } }).ttq.track = ttqTrack;
    m.loadPixelScripts({ ...PIXEL, tiktokPixelId: 'C4A1B2C3D4E5F6G7H8I9' }, { analytics: true, marketing: true }, 's1');
    m.trackPixelEvent('AddToCart', { value: 200, currency: 'PKR', items: [ITEM] });
    const data = ttqTrack.mock.calls.find(c => c[0] === 'AddToCart')![1];
    expect(data.contents[0].content_id).toBe('v1');
  });

  it('Google Analytics and Ads use the variant id too (the Google feed item id)', async () => {
    const m = await load();
    m.loadPixelScripts(PIXEL, { analytics: true, marketing: true }, 's1');
    m.trackPixelEvent('AddToCart', { value: 200, currency: 'PKR', items: [ITEM] });
    const call = gtag.mock.calls.find(c => c[0] === 'event' && c[1] === 'add_to_cart')!;
    expect(call[2].items[0].item_id).toBe('v1');
  });

  it('a line with no variant id falls back to the product id (older data keeps working)', async () => {
    const m = await load();
    m.loadPixelScripts(PIXEL, { analytics: true, marketing: true }, 's1');
    m.trackPixelEvent('ViewContent', { items: [{ id: 'p9', name: 'X' }] });
    const data = fbq.mock.calls.find(c => c[1] === 'ViewContent')![2];
    expect(data.content_ids).toEqual(['p9']);
    expect(data.contents).toEqual([{ id: 'p9', quantity: 1, item_price: undefined }]);
  });

  it('plain contentIds (no items) are passed through untouched', async () => {
    const m = await load();
    m.loadPixelScripts(PIXEL, { analytics: true, marketing: true }, 's1');
    m.trackPixelEvent('ViewContent', { contentIds: ['a', 'b'] });
    expect(fbq.mock.calls.find(c => c[1] === 'ViewContent')![2].content_ids).toEqual(['a', 'b']);
  });
});
