import client from '../client';

/**
 * Owner-only POS routes shared with the till (`api/pos/...`). The backend allows the seller role only, so staff never
 * see these screens (their tools are `posWeb`). Show a feature only when `capabilities()` lists it.
 */
interface Wrapped<T> { success?: boolean; data: T }
const unwrap = async <T,>(p: Promise<unknown>): Promise<T> => ((await p) as Wrapped<T>).data;

export interface PosReceiptOptions {
  showLogo: boolean; showStoreAddress: boolean; showTaxId: boolean; showTaxBreakdown: boolean; showQr: boolean; showCashierName: boolean;
  showCustomerName: boolean; showLoyaltyBalance: boolean; showBarcode: boolean; defaultPaperWidth: 58 | 80; promoText: string | null;
  header: string | null; footer: string | null; logoUrl: string | null;
}
export interface PosAlerts {
  lowStock: boolean; expiringLots: boolean; largeRefund: boolean; cashVariance: boolean; attendanceAnomalies: boolean;
  unsyncedSales: boolean; sealFailure: boolean; priceDifferences: boolean;
}
export interface PosSecurity { autoLockMinutes: number; lockOnBackground: boolean; requirePinForReprint: boolean; hideCostsFromManagers: boolean; blockSalesAtZeroStock: boolean }
export interface PosConnectorFlags { emailReceipts: boolean; smsReceipts: boolean; cardExternalTerminal: boolean; cardGateway: boolean; fiscal: boolean; raastDisabled: boolean }
export interface PosStoreSettings {
  receipt: PosReceiptOptions; alerts: PosAlerts; security: PosSecurity; connectors: PosConnectorFlags;
  priceDifference: { percent: number; fixedMinor: number; currency: string; currencyExponent: number };
  receiptLinks: { days: number; custom: number | null; minDays: number; since: string | null };
  timeZone: string; canEdit: boolean;
}
/** Only changed keys are sent: the server refuses unknown keys and an empty change. */
export interface PosStoreSettingsPatch {
  receipt?: Partial<Omit<PosReceiptOptions, 'logoUrl'>>; alerts?: Partial<PosAlerts>; security?: Partial<PosSecurity>;
  connectors?: Partial<PosConnectorFlags>; priceDifference?: { percent?: number; fixedMinor?: number }; receiptLinks?: { days: number | null };
}
export interface PosConnectorStatus {
  cardGateway: { provider: string | null; testMode: boolean; configured: boolean };
  fiscal: { provider: string | null; testMode: boolean; configured: boolean };
  raast: { enabled?: boolean; reason?: string | null } | null;
}
export interface PosFleetDevice {
  id: string; name: string; status: 'active' | 'revoked'; appVersion: string | null; appBuild: string | null; osVersion: string | null;
  lastSeenAt: string | null; online: boolean; queueSize: number | null; lastEmployeeName: string | null;
  location: { lat: number; lng: number } | null; outdated: boolean; logoutPending: boolean;
}
export interface PosFleetData { newestVersion: string | null; devices: PosFleetDevice[]; summary: { total: number; online: number; outdated: number; queued: number } }
export interface PosOfflineApproval { _id: string; employeeId?: string; createdAt: string; metadata?: { at?: string; deviceId?: string | null } }
export interface PosOfflineApprovals { pagination: { page: number; limit: number; total: number; totalPages: number }; approvals: PosOfflineApproval[] }

export interface PosCatalogVariant {
  id: string; sku: string | null; barcode: string | null; options?: unknown[]; soldByWeight: boolean;
}
export interface PosScaleRule { prefix: string; mode: 'weight' | 'price'; itemDigits: number; valueDigits: number; innerCheck: boolean; weightUnitGrams: number; priceDecimals: number }
export interface PosScaleData { rules: PosScaleRule[]; isDefault: boolean; collisions: { variantId: string; productId: string; sku: string | null; barcode: string }[] }
export interface PosLabelTemplate {
  id?: string; name: string; widthMm: number; heightMm: number; barcodeType: 'ean13' | 'code128'; isDefault: boolean;
  showStoreName: boolean; showVariant: boolean; showPrice: boolean; showSku: boolean; showExpiry: boolean; showLot: boolean;
}
export interface PosLabelSize { id?: string; name: string; widthMm: number; heightMm: number; gapMm: number }
export interface PosLabelData { templates: PosLabelTemplate[]; sizes: PosLabelSize[]; updatedAt: string | null }
export type PosBarcodeBulk =
  | { dryRun: true; count: number; willProcess: number; remainingAfter: number }
  | { dryRun: false; generated: number; skipped: number; remaining: number };

export interface PosHomeTile { id?: string; type: 'product' | 'category' | 'action'; refId: string; label: string | null; color: string | null }
export interface PosHomeGrid { tiles: PosHomeTile[]; registers: Record<string, PosHomeTile[]> }
export interface PosTileSuggestion { type: 'product'; refId: string; label: string | null; qty: number }

export const posStore = {
  homeGrid: (s: string) => unwrap<PosHomeGrid>(client.get(`/api/pos/store/home-grid/${s}`)),
  saveHomeGrid: (s: string, body: PosHomeGrid) => unwrap<PosHomeGrid>(client.put(`/api/pos/store/home-grid/${s}`, body)),
  homeGridSuggestions: (s: string) => unwrap<{ items: PosTileSuggestion[] }>(client.get(`/api/pos/store/home-grid/${s}/suggestions`)),

  catalogProduct: (s: string, productId: string) =>
    unwrap<{ product: { variants: PosCatalogVariant[] }; canEdit: boolean }>(client.get(`/api/pos/catalog-admin/products/${s}/${productId}`)),
  setSoldByWeight: (s: string, productId: string, variantId: string, soldByWeight: boolean) =>
    client.patch(`/api/pos/catalog-admin/products/${s}/${productId}/variants/${variantId}`, { soldByWeight }),
  generateBarcode: (s: string, variantId: string) =>
    unwrap<{ barcode: string }>(client.post(`/api/pos/catalog-admin/barcodes/${s}/variants/${variantId}/generate`, {})),
  bulkBarcodes: (s: string, body: { dryRun: boolean; expectedCount?: number }) =>
    unwrap<PosBarcodeBulk>(client.post(`/api/pos/catalog-admin/barcodes/${s}/bulk-generate`, body, { timeout: 120_000 })),

  scale: (s: string) => unwrap<PosScaleData>(client.get(`/api/pos/store/scale/${s}`)),
  saveScale: (s: string, rules: PosScaleRule[]) => unwrap<PosScaleData>(client.put(`/api/pos/store/scale/${s}`, { rules })),
  labels: (s: string) => unwrap<PosLabelData>(client.get(`/api/pos/store/label-templates/${s}`)),
  saveLabels: (s: string, body: { templates: PosLabelTemplate[]; sizes: PosLabelSize[] }) =>
    unwrap<PosLabelData>(client.put(`/api/pos/store/label-templates/${s}`, body)),

  capabilities: async () => (await unwrap<{ features: string[] }>(client.get('/api/pos/capabilities'))).features,

  settings: (s: string) => unwrap<PosStoreSettings>(client.get(`/api/pos/store/settings/${s}`)),
  updateSettings: (s: string, body: PosStoreSettingsPatch) => unwrap<PosStoreSettings>(client.patch(`/api/pos/store/settings/${s}`, body)),
  uploadLogo: (s: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return unwrap<PosStoreSettings>(client.post(`/api/pos/store/settings/${s}/receipt-logo`, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60_000 }));
  },
  removeLogo: (s: string) => unwrap<PosStoreSettings>(client.post(`/api/pos/store/settings/${s}/receipt-logo/remove`, {})),

  timeZone: (s: string) => unwrap<{ timeZone: string; explicit: boolean }>(client.get(`/api/pos/store/time-zone/${s}`)),
  setTimeZone: (s: string, timeZone: string) => unwrap<{ timeZone: string }>(client.patch(`/api/pos/store/time-zone/${s}`, { timeZone })),

  connectors: (s: string) => unwrap<PosConnectorStatus>(client.get(`/api/pos/connectors/${s}`)),

  fleet: (s: string) => unwrap<PosFleetData>(client.get(`/api/pos/fleet/store/${s}`)),
  remoteSignOut: (s: string, deviceId: string) => client.post(`/api/pos/fleet/store/${s}/${deviceId}/logout`, {}),

  offlineApprovals: (s: string, page: number, limit = 20) => unwrap<PosOfflineApprovals>(client.get(`/api/pos/offline-approvals/${s}`, { params: { page, limit } })),
};
