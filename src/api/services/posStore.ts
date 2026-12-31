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

export interface PosPriceDifferenceRow {
  _id: string; saleNumber: string; provisionalNumber?: string | null; invoice?: { number?: string } | null; createdAt: string; employeeName?: string | null;
  total: number; currency?: string; currencyExponent?: number; needsReview?: boolean;
  priceDifference?: { alert?: boolean; differenceMinor?: number } | null; promotionBelowCost?: { totalBelowByMinor?: number } | null;
}
export interface PosFiscalIssue {
  documentType: 'invoice' | 'credit_note'; documentId: string; documentNumber: string | null; status: string; message: string | null;
  attempts: number; lastAttemptAt: string; retryable: boolean;
}
export interface PosInsights {
  days: number; costsHidden: boolean;
  bestSellers: { variantId: string; name: string; qty: number; unit?: string; netMinor: number }[];
  reorder: { variantId: string; sku: string | null; name: string | null; unit?: string; stock: number; perDay: number; daysOfCover: number | null; suggestedQty: number; estimatedCostMinor?: number | null }[];
  slowMovers: { variantId: string; name?: string | null; sku?: string | null; stock?: number; daysOfCover?: number | null }[];
  deadStock: { variantId: string; name?: string | null; sku?: string | null; stock?: number }[];
  marginAlerts: { variantId: string; name?: string | null; sku?: string | null; marginPercent?: number; belowCost?: boolean }[];
}
export interface PosDaySummary { salesCount: number; netMinor: number; yesterdayNetMinor: number; top: string | null; lowStock: number; text: string }
export interface PosInsightsEmail { enabled: boolean; to: string | null; hour: number; canEdit: boolean }

export type PosOrderType = 'pickup' | 'local_delivery' | 'ship';
export type PosStage = 'new' | 'preparing' | 'ready' | 'out_for_delivery' | 'handed_over' | 'delivered' | 'cancelled';
export interface PosOnlineOrder {
  id: string; orderNumber: string; type: PosOrderType; stage: PosStage; channel: string; customerName: string | null; customerPhone: string | null;
  address: string | null; currency: string; subtotal: number; shippingFee: number; tax: number; total: number; isPaid: boolean; paymentType: string | null;
  items: { itemId: string; name: string; sku: string | null; qty: number; total: number; returnedQty: number }[];
  notes: string | null; createdAt: string;
  log: { stage: string; at: string; employeeName: string | null }[];
  shipping: { carrier: string | null; trackingNumber: string | null; trackingUrl: string | null } | null;
  cancelRefund?: { note?: string } | null;
}
export interface PosStageBody {
  stage: PosStage; requestId: string; reason?: string;
  tracking?: { carrier?: string; trackingNumber?: string; trackingUrl?: string };
  collect?: { method: string };
}
export interface PosApiKey { id: string; name: string; prefix: string; scopes: string[]; status: 'active' | 'expired' | 'revoked'; createdAt: string; expiresAt: string; lastUsedAt: string | null }
export interface PosApiKeys { keys: PosApiKey[]; scopes: string[]; maxActive: number }

/** The list is built for the till's sync (oldest change first), so the web reads every page of the period and sorts itself. */
const MAX_ORDER_PAGES = 10;

export const posStore = {
  onlineOrders: async (s: string, sinceDays: number, courier: boolean): Promise<{ orders: PosOnlineOrder[]; truncated: boolean }> => {
    const since = new Date(Date.now() - sinceDays * 86_400_000).toISOString();
    const orders: PosOnlineOrder[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < MAX_ORDER_PAGES; page++) {
      const data = await unwrap<{ items: PosOnlineOrder[]; hasMore: boolean; nextCursor: string | null }>(
        client.get(`/api/pos/online-orders/${s}`, { params: { since, limit: 200, ...(courier ? { scope: 'all' } : {}), ...(cursor ? { cursor } : {}) } }),
      );
      orders.push(...data.items);
      cursor = data.nextCursor ?? undefined;
      if (!data.hasMore || !cursor) return { orders: orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), truncated: false };
    }
    return { orders: orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), truncated: true };
  },
  setOrderStage: (s: string, orderId: string, body: PosStageBody) =>
    unwrap<PosOnlineOrder & { refund?: { note: string }; unchanged?: boolean }>(client.post(`/api/pos/online-orders/${s}/${orderId}/status`, body)),
  apiKeys: (s: string) => unwrap<PosApiKeys>(client.get(`/api/pos/api-keys/${s}`)),
  createApiKey: (s: string, body: { name: string; scopes: string[]; expiresInDays: number }) => unwrap<{ key: string }>(client.post(`/api/pos/api-keys/${s}`, body)),
  revokeApiKey: (s: string, keyId: string) => client.post(`/api/pos/api-keys/${s}/${keyId}/revoke`, {}),
  pushStatus: () => unwrap<{ configured: boolean; ready: boolean; problem?: string | null }>(client.get('/api/pos/push/status')),

  priceDifferences: (s: string, params: { from: string; to: string; page: number; limit: number; alertOnly?: true }) =>
    unwrap<{ pagination: { page: number; total: number }; sales: PosPriceDifferenceRow[] }>(client.get(`/api/pos/reports/price-differences/${s}`, { params })),
  /** CSV of invoices, credit notes, expenses and supplier payments between two store days. */
  accountingExport: async (s: string, from: string, to: string): Promise<Blob> =>
    (await client.get(`/api/pos/reports/accounting-export/${s}`, { params: { from, to }, responseType: 'blob', timeout: 120_000 })) as unknown as Blob,
  fiscalIssues: (s: string) => unwrap<{ items: PosFiscalIssue[] }>(client.get(`/api/pos/fiscal/${s}/issues`)),
  retryFiscal: (s: string, documentType: PosFiscalIssue['documentType'], documentId: string) => client.post(`/api/pos/fiscal/${s}/retry`, { documentType, documentId }),
  insights: (s: string, days: number) => unwrap<PosInsights>(client.get(`/api/pos/insights/${s}`, { params: { days } })),
  daySummary: (s: string) => unwrap<PosDaySummary>(client.get(`/api/pos/insights/${s}/summary`)),
  insightsEmail: (s: string) => unwrap<PosInsightsEmail>(client.get(`/api/pos/insights/${s}/email`)),
  saveInsightsEmail: (s: string, body: { enabled: boolean; to: string; hour: number }) => client.put(`/api/pos/insights/${s}/email`, body),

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
