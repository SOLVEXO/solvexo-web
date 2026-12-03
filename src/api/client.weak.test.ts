import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function jwt(sub: string): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256' })}.${b64({ sub })}.sig`;
}

type Adapter = (config: InternalAxiosRequestConfig) => Promise<unknown>;

async function load() {
  vi.resetModules();
  vi.stubEnv('VITE_API_URL', 'http://api.test');
  const mod = await import('./client');
  const net = await import('@/utils/netStatus');
  return { client: mod.default, net };
}

const ok = (config: InternalAxiosRequestConfig, data: unknown) => ({ data, status: 200, statusText: 'OK', headers: {}, config });
const down = (config: InternalAxiosRequestConfig) => Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config));

beforeEach(() => {
  window.localStorage.clear();
  document.cookie = `accessToken=${jwt('seller-a')}; path=/`;
  window.history.pushState({}, '', '/store/s1/orders');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  Object.defineProperty(window.navigator, 'onLine', { value: true, configurable: true });
});

describe('weak network handling in the API client', () => {
  it('repeats a read that fails on the network and then succeeds', async () => {
    vi.useFakeTimers();
    const { client } = await load();
    let calls = 0;
    client.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      calls += 1;
      return calls < 3 ? down(config) : ok(config, { success: true, data: ['order'] });
    }) as Adapter as never;
    const p = client.get('/api/orders/seller-orders/s1');
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(p).resolves.toEqual({ success: true, data: ['order'] });
    expect(calls).toBe(3);
  });

  it('shows the last saved read when the connection is gone', async () => {
    const { client, net } = await load();
    let healthy = true;
    client.defaults.adapter = (async (config: InternalAxiosRequestConfig) => (healthy ? ok(config, { success: true, data: ['saved'] }) : down(config))) as Adapter as never;
    await client.get('/api/orders/seller-orders/s1');
    healthy = false;
    Object.defineProperty(window.navigator, 'onLine', { value: false, configurable: true });
    await expect(client.get('/api/orders/seller-orders/s1')).resolves.toEqual({ success: true, data: ['saved'] });
    expect(net.getNetSnapshot().savedCopy).toBe(true);
  });

  it('keeps an opted-in change on the device instead of failing', async () => {
    const { client, net } = await load();
    client.defaults.adapter = ((config: InternalAxiosRequestConfig) => down(config)) as Adapter as never;
    const res = await client.put('/api/orders/update-status', { orderId: 'o1', status: 'shipped' }, { queueOffline: true, queueLabel: 'Order status' });
    expect(res).toMatchObject({ success: true, queued: true });
    expect(net.getNetSnapshot().pending).toBe(1);
  });

  it('still fails a normal write (money, forms) so nothing is hidden from the seller', async () => {
    const { client } = await load();
    client.defaults.adapter = ((config: InternalAxiosRequestConfig) => down(config)) as Adapter as never;
    await expect(client.put('/api/orders/mark-paid/s1/o1', {})).rejects.toMatchObject({ isNetworkError: true });
  });

  it('sends an Idempotency-Key only on calls that may be queued offline', async () => {
    const { client } = await load();
    let key: unknown;
    client.defaults.adapter = (async (config: InternalAxiosRequestConfig) => { key = config.headers['Idempotency-Key']; return ok(config, { success: true }); }) as Adapter as never;
    await client.post('/api/anything', {});
    expect(key).toBeUndefined();
    await client.put('/api/orders/update-status', {}, { queueOffline: true });
    expect(typeof key).toBe('string');
    expect((key as string).length).toBeGreaterThan(8);
  });
});
