import client from '../client';
import { ENDPOINTS } from '../endpoints';
interface ApiResponse<T> { success: boolean; data: T }

export interface Brand { _id: string; name: string; nameKey: string; logoUrl: string | null }

export const apiGetPublicBrands = (storeId: string) =>
  client.get<never, ApiResponse<Brand[]>>(ENDPOINTS.BRANDS.PUBLIC(storeId));
export const apiListBrands = (storeId: string) =>
  client.get<never, ApiResponse<Brand[]>>(ENDPOINTS.BRANDS.LIST(storeId));
export const apiSaveBrand = (storeId: string, body: { name: string; logoUrl: string | null }) =>
  client.post<never, ApiResponse<Brand>>(ENDPOINTS.BRANDS.LIST(storeId), body);
export const apiDeleteBrand = (storeId: string, brandId: string) =>
  client.delete<never, ApiResponse<null>>(ENDPOINTS.BRANDS.DELETE(storeId, brandId));
