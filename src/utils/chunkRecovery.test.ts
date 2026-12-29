import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGIN = window.location.origin;
const FILE = `${ORIGIN}/assets/StoreDashboard-abc.js`;

async function load() {
  vi.resetModules();
  return import('./chunkRecovery');
}

describe('chunk recovery', () => {
  const reload = vi.fn();
  const fetchMock = vi.fn(() => Promise.resolve(new Response('')));

  beforeEach(() => {
    sessionStorage.clear();
    reload.mockClear();
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('location', { origin: ORIGIN, href: `${ORIGIN}/store/1`, reload });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('recognises failed build files and leaves ordinary errors alone', async () => {
    const { isChunkLoadError } = await load();
    expect(isChunkLoadError(new TypeError(`Failed to fetch dynamically imported module: ${FILE}`))).toBe(true);
    expect(isChunkLoadError(new TypeError('Expected a JavaScript module script but got a MIME type of "text/html"'))).toBe(true);
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'name')"))).toBe(false);
  });

  it('fetches the failed file again past the caches, then reloads once', async () => {
    const { recoverFromChunkError, isRecovering } = await load();
    expect(recoverFromChunkError(new TypeError(`Failed to fetch dynamically imported module: ${FILE}`))).toBe(true);
    expect(isRecovering()).toBe(true);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(FILE, { cache: 'reload' });
  });

  it('does not reload again within 30 seconds', async () => {
    sessionStorage.setItem('chunk-reload-at', String(Date.now()));
    const { recoverFromChunkError, isRecovering } = await load();
    expect(recoverFromChunkError(new Error('ChunkLoadError'))).toBe(false);
    expect(isRecovering()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
