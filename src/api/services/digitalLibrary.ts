import client from '../client';

export interface LibraryFile {
  fileIndex: number;
  name: string;
  label: string | null;
  version: string | null;
  updatedAt: string | null;
  changelog: string | null;
  size: number | null;
  mimeType?: string | null;
  /** video / audio: the library can play it. */
  canStream?: boolean;
  /** play only: no download button, the server refuses a download. */
  streamOnly?: boolean;
}

export interface LibraryLink { label: string; url: string }

export interface LibraryItem {
  accessId: string;
  productId: string;
  name: string;
  image: string | null;
  expiresAt: string | null;
  downloadLimit: string;
  downloadsUsed: number;
  files: LibraryFile[];
  accessLinks?: LibraryLink[];
}

const BASE = '/api/digital';

/** Buyer is signed in (JWT) or holds a guest recovery token; both return the same shapes. */
export const apiGetLibrary = (storeId: string, recoveryToken?: string): Promise<LibraryItem[]> =>
  recoveryToken
    ? (client.get(`${BASE}/recovered/${encodeURIComponent(recoveryToken)}/library`) as Promise<LibraryItem[]>)
    : (client.get(`${BASE}/library`, { params: { storeId } }) as Promise<LibraryItem[]>);

/** The server always answers `{ sent: true }`; the access link only travels by email. */
export const apiRecoverLibrary = (storeId: string, orderRef: string, email: string): Promise<{ sent: boolean }> =>
  client.post(`${BASE}/recover`, { storeId, orderRef, email }) as Promise<{ sent: boolean }>;

/** Player address for a bought video / audio file (the server re-checks access on every request of the stream). */
export const apiStreamUrl = (storeId: string, productId: string, fileIndex: number, recoveryToken?: string): Promise<{ url: string; mimeType: string; name: string }> =>
  (recoveryToken
    ? client.post(`${BASE}/recovered/${encodeURIComponent(recoveryToken)}/stream-token`, { productId, fileIndex })
    : client.post(`${BASE}/stream-token`, { storeId, productId, fileIndex })) as Promise<{ url: string; mimeType: string; name: string }>;

/** Mints a single-use token, then returns the browser download URL for it. */
export async function apiDownloadUrl(storeId: string, productId: string, fileIndex: number, recoveryToken?: string): Promise<string> {
  const res = (recoveryToken
    ? await client.post(`${BASE}/recovered/${encodeURIComponent(recoveryToken)}/download-token`, { productId, fileIndex })
    : await client.post(`${BASE}/download-token`, { storeId, productId, fileIndex })) as { token: string };
  const base = (client.defaults.baseURL ?? '').replace(/\/$/, '');
  return `${base}${BASE}/download/${encodeURIComponent(res.token)}`;
}
