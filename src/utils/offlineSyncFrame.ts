/** True inside the hidden frames that "Save this store for offline" uses to visit pages (see offlineStoreSync.ts). */
export function isOfflineSyncFrame(): boolean {
  try { return typeof window !== 'undefined' && window.self !== window.top && window.name === 'sx-offline-sync'; } catch { return false; }
}
