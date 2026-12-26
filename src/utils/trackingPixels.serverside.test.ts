import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  tiktok: vi.fn().mockResolvedValue({ data: { sent: true } }),
  google: vi.fn(),
}));
vi.mock('@/api/services/trackingPixels', () => ({ apiReportTikTokPurchase: api.tiktok, apiGetGoogleEnhancedData: api.google }));

const BASE = { facebookPixelId: null, googleAnalyticsId: null, googleAdsId: null, googleAdsConversionLabel: null, tiktokPixelId: 'C4A1B2C3D4E5F6G7H8I9' };
const PURCHASE = { value: 100, currency: 'PKR', transactionId: 'ORD-1001', orderIds: ['aaaaaaaaaaaaaaaaaaaaaaaa'], items: [{ id: 'p1', variantId: 'v1', quantity: 1, price: 100 }] };
const ALL = { analytics: true, marketing: true };

async function load() { vi.resetModules(); return import('./trackingPixels'); }
const flush = () => new Promise(r => setTimeout(r, 0));

describe('TikTok Purchase: browser pixel + Events API', () => {
  let track: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    api.tiktok.mockClear(); sessionStorage.clear();
    track = vi.fn();
    (window as unknown as { ttq: unknown }).ttq = { track, page: vi.fn(), load: vi.fn() };
    document.getElementById('solvexo-tt-pixel')?.remove();
    document.cookie = '_ttp=abcdefghij1234567890; path=/';
  });
  afterEach(() => { delete (window as unknown as { ttq?: unknown }).ttq; document.cookie = '_ttp=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; });

  it('the browser Purchase uses TikTok\'s standard name and carries the order number as event_id (what lets TikTok count the sale once)', async () => {
    const m = await load();
    m.loadPixelScripts({ ...BASE, tiktokEvents: true }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    const call = track.mock.calls.find(c => c[0] === 'Purchase')!;
    expect(call).toBeTruthy();
    expect(call[2]).toEqual({ event_id: 'ORD-1001' });
    expect(track.mock.calls.some(c => c[0] === 'CompletePayment')).toBe(false);
  });

  it('other events have no event_id', async () => {
    const m = await load();
    m.loadPixelScripts({ ...BASE, tiktokEvents: true }, ALL, 'store1');
    m.trackPixelEvent('AddToCart', { value: 5, currency: 'PKR' });
    expect(track.mock.calls.find(c => c[0] === 'AddToCart')!.length).toBe(2);
  });

  it('reports the purchase to our server once, with the _ttp cookie and the click id from the landing url', async () => {
    window.history.replaceState({}, '', '/?ttclid=E.C.P.abc123');
    const m = await load();
    m.loadPixelScripts({ ...BASE, tiktokEvents: true }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    m.trackPixelEvent('Purchase', PURCHASE); // a reload / second call on the same device
    await flush(); await flush();
    expect(api.tiktok).toHaveBeenCalledTimes(1);
    const [storeId, body] = api.tiktok.mock.calls[0];
    expect(storeId).toBe('store1');
    expect(body.orderIds).toEqual(PURCHASE.orderIds);
    expect(body.eventId).toBe('ORD-1001');
    expect(body.ttp).toBe('abcdefghij1234567890');
    expect(body.ttclid).toBe('E.C.P.abc123');
    window.history.replaceState({}, '', '/');
  });

  it('does not report when the seller has it off, or the visitor did not accept marketing cookies', async () => {
    const off = await load();
    off.loadPixelScripts({ ...BASE, tiktokEvents: false }, ALL, 'store1');
    off.trackPixelEvent('Purchase', PURCHASE);
    sessionStorage.clear();
    const noConsent = await load();
    noConsent.loadPixelScripts({ ...BASE, tiktokEvents: true }, { analytics: true, marketing: false }, 'store1');
    noConsent.trackPixelEvent('Purchase', PURCHASE);
    await flush();
    expect(api.tiktok).not.toHaveBeenCalled();
  });

  it('a click id that is not plain token characters is never stored or sent', async () => {
    window.history.replaceState({}, '', '/?ttclid=%3Cscript%3E');
    const m = await load();
    m.loadPixelScripts({ ...BASE, tiktokEvents: true }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(api.tiktok.mock.calls[0][1].ttclid).toBe(undefined);
    window.history.replaceState({}, '', '/');
  });
});

describe('Google Ads conversion: enhanced conversions', () => {
  let gtag: ReturnType<typeof vi.fn>;
  const ADS = { ...BASE, tiktokPixelId: null, googleAnalyticsId: 'G-ABCD1234', googleAdsId: 'AW-1234567', googleAdsConversionLabel: 'abcd1234' };
  beforeEach(() => { api.google.mockReset(); sessionStorage.clear(); gtag = vi.fn(); (window as unknown as { gtag: unknown }).gtag = gtag; });
  afterEach(() => { delete (window as unknown as { gtag?: unknown }).gtag; });
  const conversion = () => gtag.mock.calls.filter(c => c[0] === 'event' && c[1] === 'conversion');
  const idx = (pred: (c: unknown[]) => boolean) => gtag.mock.calls.findIndex(pred);

  it('with it on, the buyer\'s details are set as user_data BEFORE the conversion is sent', async () => {
    api.google.mockResolvedValue({ data: { email: 'ali@example.com', phone_number: '+923001234567' } });
    const m = await load();
    m.loadPixelScripts({ ...ADS, googleEnhancedConversions: true }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(api.google).toHaveBeenCalledWith('store1', PURCHASE.orderIds);
    expect(conversion().length).toBe(1);
    expect(conversion()[0][2].send_to).toBe('AW-1234567/abcd1234');
    expect(conversion()[0][2].transaction_id).toBe('ORD-1001');
    const setAt = idx(c => c[0] === 'set' && c[1] === 'user_data');
    const sendAt = idx(c => c[0] === 'event' && c[1] === 'conversion');
    expect(setAt).toBeGreaterThanOrEqual(0);
    expect(setAt < sendAt).toBe(true);
    expect(gtag.mock.calls[setAt][2]).toEqual({ email: 'ali@example.com', phone_number: '+923001234567' });
  });

  it('if the lookup fails the plain conversion is still sent', async () => {
    api.google.mockRejectedValue(new Error('network'));
    const m = await load();
    m.loadPixelScripts({ ...ADS, googleEnhancedConversions: true }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(conversion().length).toBe(1);
    expect(idx(c => c[0] === 'set' && c[1] === 'user_data')).toBe(-1);
  });

  it('if the server has nothing for this buyer the plain conversion is sent', async () => {
    api.google.mockResolvedValue({ data: null });
    const m = await load();
    m.loadPixelScripts({ ...ADS, googleEnhancedConversions: true }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(conversion().length).toBe(1);
    expect(idx(c => c[0] === 'set' && c[1] === 'user_data')).toBe(-1);
  });

  it('with it off nothing is looked up and the conversion goes out at once, as before', async () => {
    const m = await load();
    m.loadPixelScripts({ ...ADS, googleEnhancedConversions: false }, ALL, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    expect(conversion().length).toBe(1); // synchronous, no waiting
    expect(api.google).not.toHaveBeenCalled();
  });

  it('without marketing consent there is no conversion and no lookup', async () => {
    const m = await load();
    m.loadPixelScripts({ ...ADS, googleEnhancedConversions: true }, { analytics: true, marketing: false }, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(conversion().length).toBe(0);
    expect(api.google).not.toHaveBeenCalled();
  });
});
