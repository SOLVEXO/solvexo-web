/**
 * Keeps the finished catalog page on this device (IndexedDB), so the "offline catalog" opens without internet.
 * One entry per store. Falls back to nothing (never throws) when the browser blocks storage (private tabs).
 */
export interface SavedCatalog {
  storeId: string;
  html: string;
  createdAt: string;
  productCount: number;
  bytes: number;
}

const DB = 'sx-offline-catalog';
const TABLE = 'catalogs';

function open(): Promise<IDBDatabase | null> {
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(TABLE, { keyPath: 'storeId' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}

export async function readSavedCatalog(storeId: string): Promise<SavedCatalog | null> {
  const db = await open();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const req = db.transaction(TABLE).objectStore(TABLE).get(storeId);
      req.onsuccess = () => { db.close(); resolve((req.result as SavedCatalog | undefined) ?? null); };
      req.onerror = () => { db.close(); resolve(null); };
    } catch { db.close(); resolve(null); }
  });
}

/** True when saved. False when the browser refused (storage full / blocked): the catalog can still be shown this once. */
export async function writeSavedCatalog(entry: SavedCatalog): Promise<boolean> {
  const db = await open();
  if (!db) return false;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(TABLE, 'readwrite');
      tx.objectStore(TABLE).put(entry);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
      tx.onabort = () => { db.close(); resolve(false); };
    } catch { db.close(); resolve(false); }
  });
}

export function sizeLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
