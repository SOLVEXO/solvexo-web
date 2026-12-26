import client from './client';
import { ENDPOINTS } from './endpoints';

export interface PublicUploadData {
  url:          string;
  publicId:     string;
  resourceType: string;
}

export interface PrivateUploadData {
  publicId:     string;
  resourceType: string;
  fileName:     string;
  fileSize:     number;
  mimeType:     string;
  /** e.g. a password-protected PDF */
  warning?:     string;
}

interface UploadApiResponse<T> { success: boolean; message: string; data: T }

export function apiUploadPublicFile(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  // Videos can be up to 100MB — outlasts the client's default 15s timeout.
  return client.post<never, UploadApiResponse<PublicUploadData>>(ENDPOINTS.UPLOAD.PUBLIC_FILE, fd, { timeout: 600_000 });
}

/** The "paste an image URL" alternative to `apiUploadPublicFile` — re-hosts
 *  the pasted URL through Cloudinary server-side, same response shape. */
export function apiUploadFromUrl(url: string) {
  return client.post<never, UploadApiResponse<PublicUploadData>>(ENDPOINTS.UPLOAD.FROM_URL, { url }, { timeout: 120_000 });
}

/** `purpose` scopes the private storage folder server-side (e.g. 'kyc_document'
 *  for seller-verification documents) — omit for the original digital-products
 *  upload flow, which keeps its existing default folder. */
export function apiUploadPrivateFile(file: File, purpose?: string) {
  const fd = new FormData();
  fd.append('file', file);
  if (purpose) fd.append('purpose', purpose);
  return client.post<never, UploadApiResponse<PrivateUploadData>>(ENDPOINTS.UPLOAD.PRIVATE_FILE, fd, purpose ? { params: { purpose } } : undefined);
}
