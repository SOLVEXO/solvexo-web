import { afterEach, describe, expect, it, vi } from 'vitest';

const PIXEL = { facebookPixelId: '123456789012345', googleAnalyticsId: null, googleAdsId: null, googleAdsConversionLabel: null, tiktokPixelId: null };

type Stub = { queue: unknown[][]; callMethod?: (...args: unknown[]) => void; loaded: boolean; version: string };

/** fbevents.js only reads `queue` / `callMethod`; a stub with any other shape sends nothing. */
describe('Meta pixel loader stub', () => {
  afterEach(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w.fbq; delete w._fbq;
    document.getElementById('solvexo-fb-pixel')?.remove();
  });

  async function load() {
    vi.resetModules();
    const m = await import('./trackingPixels');
    m.loadPixelScripts(PIXEL, { analytics: true, marketing: true }, 's1');
    return { m, fbq: (window as unknown as { fbq: Stub }).fbq };
  }

  it('queues init and events where the library will read them', async () => {
    const { m, fbq } = await load();
    m.trackPixelEvent('PageView');
    expect(fbq.loaded).toBe(true);
    expect(fbq.version).toBe('2.0');
    expect(fbq.queue.map(c => c[0])).toEqual(['init', 'track']);
    expect((window as unknown as { _fbq: unknown })._fbq).toBe(fbq);
  });

  it('hands calls to callMethod once the library has loaded', async () => {
    const { m, fbq } = await load();
    const callMethod = vi.fn();
    fbq.callMethod = callMethod;
    m.trackPixelEvent('AddToCart', { value: 10, currency: 'PKR' });
    expect(callMethod).toHaveBeenCalledWith('track', 'AddToCart', expect.anything());
    expect(fbq.queue).toHaveLength(1);
  });
});
