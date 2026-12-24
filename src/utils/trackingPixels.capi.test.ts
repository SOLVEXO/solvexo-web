import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const report = vi.hoisted(() => ({ fn: vi.fn().mockResolvedValue({ data: { sent: true } }) }));
vi.mock('@/api/services/trackingPixels', () => ({ apiReportMetaPurchase: report.fn }));

const PIXEL = { facebookPixelId: '123456789012345', googleAnalyticsId: null, googleAdsId: null, googleAdsConversionLabel: null, tiktokPixelId: null };
const PURCHASE = { value: 100, currency: 'PKR', transactionId: 'ORD-1001', orderIds: ['aaaaaaaaaaaaaaaaaaaaaaaa'], items: [{ id: 'p1', quantity: 1, price: 100 }] };

async function load() {
  vi.resetModules();
  return import('./trackingPixels');
}
const flush = () => new Promise(r => setTimeout(r, 0));

describe('Purchase: browser pixel + Meta Conversions API', () => {
  let fbq: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    report.fn.mockClear();
    sessionStorage.clear();
    fbq = vi.fn();
    (window as unknown as { fbq: unknown }).fbq = fbq;
    document.getElementById('solvexo-fb-pixel')?.remove();
  });
  afterEach(() => { delete (window as unknown as { fbq?: unknown }).fbq; });

  it('the browser Purchase carries the order number as eventID (what lets Meta count the sale once)', async () => {
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: true }, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    const call = fbq.mock.calls.find(c => c[0] === 'track' && c[1] === 'Purchase')!;
    expect(call[3]).toEqual({ eventID: 'ORD-1001' });
  });

  it('other events have no eventID', async () => {
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: true }, 'store1');
    m.trackPixelEvent('AddToCart', { value: 5, currency: 'PKR' });
    const call = fbq.mock.calls.find(c => c[1] === 'AddToCart')!;
    expect(call.length).toBe(3);
  });

  it('reports the purchase to our server once, with the same event id and the order ids', async () => {
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: true }, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(report.fn).toHaveBeenCalledTimes(1);
    const [storeId, payload] = report.fn.mock.calls[0];
    expect(storeId).toBe('store1');
    expect(payload.eventId).toBe('ORD-1001');
    expect(payload.orderIds).toEqual(['aaaaaaaaaaaaaaaaaaaaaaaa']);
    expect(payload.sourceUrl).toBe(window.location.href);
    // a reload of the confirmation page does not report again
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(report.fn).toHaveBeenCalledTimes(1);
  });

  it('sends the Meta browser cookies when they exist', async () => {
    document.cookie = '_fbp=fb.1.1700000000000.1234567890';
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: true }, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(report.fn.mock.calls[0][1].fbp).toBe('fb.1.1700000000000.1234567890');
    document.cookie = '_fbp=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  it('does not report when the seller has not switched the server side on', async () => {
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: false }, { analytics: true, marketing: true }, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(report.fn).not.toHaveBeenCalled();
  });

  it('does not report without marketing consent (the pixel itself is off then)', async () => {
    const m = await load();
    delete (window as unknown as { fbq?: unknown }).fbq;
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: false }, 'store1');
    m.trackPixelEvent('Purchase', PURCHASE);
    await flush(); await flush();
    expect(report.fn).not.toHaveBeenCalled();
  });

  it('does not report without order ids (nothing for the server to look up)', async () => {
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: true }, 'store1');
    m.trackPixelEvent('Purchase', { ...PURCHASE, orderIds: undefined });
    await flush(); await flush();
    expect(report.fn).not.toHaveBeenCalled();
  });

  it('a failing report never breaks the confirmation page', async () => {
    report.fn.mockRejectedValueOnce(new Error('network'));
    const m = await load();
    m.loadPixelScripts({ ...PIXEL, metaCapi: true }, { analytics: true, marketing: true }, 'store1');
    expect(() => m.trackPixelEvent('Purchase', { ...PURCHASE, transactionId: 'ORD-2002' })).not.toThrow();
    await flush(); await flush();
  });
});
