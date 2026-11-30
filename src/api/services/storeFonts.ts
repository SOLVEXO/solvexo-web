import client from '../client';

interface ApiResponse<T> { success: boolean; message?: string; data: T }

export type FontFormat = 'woff2' | 'woff' | 'ttf' | 'otf';
export interface PublicStoreFont { family: string; weight: number; style: 'normal' | 'italic'; format: FontFormat; url: string }
export interface StoreFont extends PublicStoreFont { _id: string; bytes: number }

/** The fonts a store uploaded, for the storefront (no login). */
export function apiGetPublicStoreFonts(storeId: string) {
  return client.get<never, ApiResponse<PublicStoreFont[]>>(`/api/public/store-fonts/${storeId}`);
}
export function apiListStoreFonts(storeId: string) {
  return client.get<never, ApiResponse<StoreFont[]>>(`/api/store-fonts/${storeId}`);
}
export function apiUploadStoreFont(storeId: string, file: File, meta: { family: string; weight: number; style: 'normal' | 'italic' }) {
  const form = new FormData();
  form.append('file', file);
  form.append('family', meta.family);
  form.append('weight', String(meta.weight));
  form.append('style', meta.style);
  return client.post<never, ApiResponse<StoreFont>>(`/api/store-fonts/${storeId}`, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60_000 });
}
export function apiDeleteStoreFont(storeId: string, fontId: string) {
  return client.delete<never, ApiResponse<null>>(`/api/store-fonts/${storeId}/${fontId}`);
}
