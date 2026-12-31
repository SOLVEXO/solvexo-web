import client from '../client';
import { ENDPOINTS } from '../endpoints';
import type { PublicStoreProduct } from './store';

// ── Education taxonomy ──────────────────────────────────────────────────────────

export const EDUCATION_LEVELS = [
  { value: 'preschool',            label: 'Preschool' },
  { value: 'primary_school',       label: 'Primary School' },
  { value: 'middle_school',        label: 'Middle School' },
  { value: 'secondary_school',     label: 'Secondary School' },
  { value: 'college',              label: 'College' },
  { value: 'university',           label: 'University' },
  { value: 'professional_courses', label: 'Professional Courses' },
  { value: 'islamic_education',    label: 'Islamic Education' },
  { value: 'other',                label: 'Other' },
] as const;

export type EducationLevel = (typeof EDUCATION_LEVELS)[number]['value'];

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DigitalFile {
  url:      string;
  name:     string;
  size:     number | null;
  mimeType: string | null;
  label?:   string | null;
  version?: string | null;
  stampPdf?: boolean;
  requiresPlan?: string | null;
  position?: number;
  archived?: boolean;
}

export interface DigitalPreviewMeta {
  enabled:         boolean;
  sourceFileIndex?: number;
  /** Sent when saving: the chosen file by its storage id. */
  sourceFileUrl?:  string;
  pageCount?:      number | null;
  watermarkText?:  string | null;
}

export interface DigitalMeta {
  /** Quantity = number of licences. */
  multiLicense?:        boolean;
  files:                DigitalFile[];
  accessLinks?:         { label: string; url: string; position?: number }[];
  keyStock?:            { enabled: boolean };
  giftCard?:            { enabled: boolean };
  licenseKeys?:         { enabled: boolean; activationLimit: number };
  downloadLimit:        string;          // 'unlimited' or a number as string
  linkExpiryDays:       number | null;
  /** "Only N copies will be sold"; null/absent = unlimited. */
  copiesLimit?:         number | null;
  /** Digital bundle: ids of the digital products this one also gives. */
  bundleProductIds?:    string[];
  ticket?:              { enabled: boolean; startsAt: string | null; venue: string; seatSections?: { id: string; name: string; rows: number; seatsPerRow: number; price?: number | null }[] };
  pdfStampingEnabled:   boolean;
  licenseType:          'personal' | 'single_classroom' | 'school' | 'commercial';
  buyerDeliveryMessage: string;
  preview?:             DigitalPreviewMeta;
}

/** A single seller-defined attribute on a variant, e.g. {name:'Color', value:'Red'} — a
 *  product's variants can mix any attributes (Color, Size, Material…), up to 3 each,
 *  as long as every variant on the same product uses the same set of attribute names. */
export interface VariantOption {
  name:  string;
  value: string;
}

export interface ProductVariant {
  /** Public pre-order view (variant `preorder`): shown only while out of stock. */
  preorder?: { label: string; expectedDate: string | null; message: string | null; remaining: number | null; soldOut: boolean } | null;
  /** Key-stock digital product with no unsold key left (set by the public product endpoint). */
  keysSoldOut?:   boolean;
  _id:            string;
  productId:      string;
  sku:            string;
  barcode?:       string | null;
  price:          number;
  /** The currency `price`/`compareAtPrice` are denominated in — the owning
   *  store's own Store.baseCurrency, stamped server-side at creation. Real,
   *  dynamic currency code (see the Markets architecture), not a fixed
   *  literal union. */
  currency?:      string | null;
  compareAtPrice: number | null;
  options:        VariantOption[];
  stock:          number;
  unlimitedStock: boolean;
  shippingWeight: string | null;
  /** Package dimensions in cm (optional). */
  length?:        number | null;
  width?:         number | null;
  height?:        number | null;
  /** Customs information (optional) — ISO-2 origin country + HS code. */
  countryOfOrigin?:    string | null;
  hsCode?:             string | null;
  customsDescription?: string | null;
  /** Shopify "Charge tax on this product" (default true). */
  taxable?:       boolean;
  images:         string[];
  videoUrl?:      string;
  isDefault:      boolean;
  status:         string;
  isDelete:       boolean;
  createdAt:      string;
  updatedAt:      string;
}

/** Payload for creating (or editing) one variant via the dedicated variant-CRUD endpoints. */
export interface VariantInput {
  price:          number;
  compareAtPrice?: number | null;
  options?:       VariantOption[];
  stock?:         number;
  /** Stock shown when `stock` was typed: the server refuses the write if it moved meanwhile. */
  expectedStock?: number;
  unlimitedStock?: boolean;
  shippingWeight?: string;
  length?:        number | null;
  width?:         number | null;
  height?:        number | null;
  countryOfOrigin?:    string | null;
  hsCode?:             string | null;
  customsDescription?: string | null;
  taxable?:       boolean;
  images?:        string[];
  /** Optional variant video (uploaded file or YouTube / Vimeo link). */
  videoUrl?:      string;
  sku?:           string;
  barcode?:       string;
  isDefault?:     boolean;
  reorderPoint?:  number;
  costPrice?:     number;
  allowBackorder?: boolean;
  trackLots?:     boolean;
  trackSerials?:  boolean;
}

/** Vendor label + order quantity rules + pre-order (physical products). */
export interface ProductSellingOptions {
  /** "Members only": id of one of the store's membership plans (null / absent = sold to everyone). */
  requiresPlan?: string | null;
  vendor?: string;
  /** The seller's own product type ("Shirt", "Sofa"). */
  merchantType?: string;
  /** The seller's own label on this product's card ("New", "Grade-3"). Empty = none. */
  cardBadgeText?: string;
  /** A preset name (accent / dark / green / red / blue / amber) or #RRGGBB. Empty = theme accent. */
  cardBadgeColor?: string;
  orderMinQuantity?: number;
  /** "Name your price" (digital products): the listed price is the suggested price. */
  payWhatYouWant?: { enabled: boolean; minPrice: number };
  orderMaxQuantity?: number | null;
  orderQuantityStep?: number;
  preorder?: { enabled: boolean; availableOn: string | null };
  quantityOffers?: { qty: number; label: string; type: 'percent' | 'fixed'; value: number }[];
}

export interface StoreProduct extends ProductSellingOptions {
  _id:               string;
  sellerId:          string;
  storeId:           string;
  name:              string;
  slug:              string;
  description:       string;
  productType:       'physical' | 'digital' | 'educational';
  type:              'physical' | 'digital';
  categoryId:        string;
  subCategoryId:     string | null;
  educationLevel:    EducationLevel | null;
  customLevel:       string | null;
  normalizedCustomLevel: string | null;
  images:            string[];
  /** Alt text per gallery image (by URL); missing = the product name. */
  imageAlts?:        { url: string; alt: string }[];
  /** Optional gallery video (uploaded file or YouTube / Vimeo link). */
  videoUrl?:         string;
  videoFirst?:       boolean;
  /** More gallery videos after `videoUrl` (up to 5). */
  moreVideos?:       string[];
  tags:              string[];
  /** Shopify shipping profile (physical products); null/absent = General. */
  shippingProfileId?: string | null;
  /** Preferred supplier (a Supplier id of this store); reorder suggestions group by it. */
  supplierId?: string | null;
  digital:           DigitalMeta | null;
  status:            'draft' | 'active' | 'archived' | 'scheduled';
  scheduledAt:       string | null;
  isListedOnSolvexo: boolean;
  isDelete:          boolean;
  createdAt:         string;
  updatedAt:         string;
  // injected by getProductById
  sellerName:        string | null;
  storeSlug:         string | null;
  storeName:         string | null;
  /** Which of the store's own Product alternate templates this product's detail page renders its surrounding sections through. Defaults to `'default'`. */
  templateKey?:      string;
  /** Products picked to go with this one — shown by a Related Products section set to "complementary". */
  complementaryProductIds?: string[];
  relatedProductIds?: string[];
  relatedMode?: 'ahead' | 'manual';
  shortDescription?: string;
  tabs?: { title: string; content: string }[];
  /** Size chart of a physical product (shown in a pop-up on the product page). `null` clears it when saving. */
  sizeChart?: SizeChart | null;
  optionSwatches?: { option: string; value: string; color: string }[];
}

export interface SizeChart {
  title: string;
  unit?: 'cm' | 'in' | 'mixed';
  columns: string[];
  rows: { label: string; values: string[] }[];
  note?: string;
}

// ── Request payloads ──────────────────────────────────────────────────────────

export interface CreatePhysicalPayload extends ProductSellingOptions {
  shortDescription?: string;
  tabs?: { title: string; content: string }[];
  /** Size chart of a physical product (shown in a pop-up on the product page). `null` clears it when saving. */
  sizeChart?: SizeChart | null;
  optionSwatches?: { option: string; value: string; color: string }[];
  storeId:           string;
  name:              string;
  description:       string;
  /** From the store's own category tree — omitted falls back to the store's legacy fixed category, if any. */
  categoryId?:       string | null;
  subCategoryId:     string | null;
  images:            string[];
  /** Alt text per gallery image (by URL); missing = the product name. */
  imageAlts?:        { url: string; alt: string }[];
  /** Optional gallery video (uploaded file or YouTube / Vimeo link). */
  videoUrl?:         string;
  videoFirst?:       boolean;
  /** More gallery videos after `videoUrl` (up to 5). */
  moreVideos?:       string[];
  tags:              string[];
  isListedOnSolvexo: boolean;
  status:            'draft' | 'active' | 'scheduled' | 'inactive';
  scheduledAt?:      string | null;
  /** Shipping profile id; null/omitted = General profile. */
  shippingProfileId?: string | null;
  /** Preferred supplier (a Supplier id of this store); reorder suggestions group by it. */
  supplierId?: string | null;
  // At least one variant is required — every variant must share the same
  // set of attribute names (e.g. all "Color"+"Size", not a mix).
  variants:          VariantInput[];
}

export interface CreateDigitalPayload {
  requiresPlan?: string | null;
  quantityOffers?: { qty: number; label: string; type: 'percent' | 'fixed'; value: number }[];
  payWhatYouWant?: { enabled: boolean; minPrice: number };
  shortDescription?: string;
  tabs?: { title: string; content: string }[];
  /** Size chart of a physical product (shown in a pop-up on the product page). `null` clears it when saving. */
  sizeChart?: SizeChart | null;
  storeId:           string;
  name:              string;
  description:       string;
  productType:       'digital' | 'educational';
  /** From the store's own category tree — omitted falls back to the store's legacy fixed category, if any. */
  categoryId?:       string | null;
  subCategoryId:     string | null;
  educationLevel?:   EducationLevel | null;
  customLevel?:      string | null;
  images:            string[];
  /** Alt text per gallery image (by URL); missing = the product name. */
  imageAlts?:        { url: string; alt: string }[];
  /** Optional gallery video (uploaded file or YouTube / Vimeo link). */
  videoUrl?:         string;
  videoFirst?:       boolean;
  /** More gallery videos after `videoUrl` (up to 5). */
  moreVideos?:       string[];
  tags:              string[];
  isListedOnSolvexo: boolean;
  status:            'draft' | 'active' | 'scheduled' | 'inactive';
  scheduledAt?:      string | null;
  price:             number;
  compareAtPrice:    number | null;
  digital:           DigitalMeta;
}

// Physical products manage price/stock/options per-variant exclusively through
// the variant CRUD endpoints below now — this payload only touches
// product-level fields (name/images/status/etc), never price or variants.
export interface EditPhysicalPayload extends ProductSellingOptions {
  productId:         string;
  name:              string;
  description:       string;
  categoryId?:       string | null;
  subCategoryId:     string | null;
  images:            string[];
  /** Alt text per gallery image (by URL); missing = the product name. */
  imageAlts?:        { url: string; alt: string }[];
  /** Optional gallery video (uploaded file or YouTube / Vimeo link). */
  videoUrl?:         string;
  videoFirst?:       boolean;
  /** More gallery videos after `videoUrl` (up to 5). */
  moreVideos?:       string[];
  tags:              string[];
  isListedOnSolvexo: boolean;
  status:            'draft' | 'active' | 'scheduled' | 'inactive';
  scheduledAt?:      string | null;
  templateKey?:      string;
  complementaryProductIds?: string[];
  relatedProductIds?: string[];
  relatedMode?: 'ahead' | 'manual';
  shortDescription?: string;
  tabs?: { title: string; content: string }[];
  /** Size chart of a physical product (shown in a pop-up on the product page). `null` clears it when saving. */
  sizeChart?: SizeChart | null;
  optionSwatches?: { option: string; value: string; color: string }[];
  /** Shipping profile id; null = General profile. */
  shippingProfileId?: string | null;
  /** Preferred supplier (a Supplier id of this store); reorder suggestions group by it. */
  supplierId?: string | null;
}

export interface EditDigitalPayload {
  requiresPlan?: string | null;
  quantityOffers?: { qty: number; label: string; type: 'percent' | 'fixed'; value: number }[];
  payWhatYouWant?: { enabled: boolean; minPrice: number };
  productId:      string;
  variantId:      string | null;
  name:           string;
  description:    string;
  categoryId?:    string | null;
  subCategoryId:  string | null;
  videoUrl?:      string;
  videoFirst?:    boolean;
  moreVideos?:    string[];
  educationLevel?: EducationLevel | null;
  customLevel?:   string | null;
  status:         'draft' | 'active' | 'scheduled' | 'inactive';
  scheduledAt?:   string | null;
  price:          number;
  compareAtPrice: number | null;
  digital:        DigitalMeta;
  templateKey?:   string;
  complementaryProductIds?: string[];
  relatedProductIds?: string[];
  relatedMode?: 'ahead' | 'manual';
  shortDescription?: string;
  tabs?: { title: string; content: string }[];
  /** Size chart of a physical product (shown in a pop-up on the product page). `null` clears it when saving. */
  sizeChart?: SizeChart | null;
}

// ── Response shapes ───────────────────────────────────────────────────────────

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data:    T;
}

export interface CreateProductData {
  product:        StoreProduct;
  defaultVariant: ProductVariant;
}

export interface EditProductData {
  product: StoreProduct;
  variant: ProductVariant;
}

export interface GetProductData {
  /** Bundle contents + derived availability (null = unlimited); absent for normal products. */
  bundle?: { components: { name: string; image: string | null; quantity: number }[]; available: number | null } | null;
  product:        StoreProduct;
  variants:       ProductVariant[];
  defaultVariant: ProductVariant | null;
}


export interface InventoryProduct {
  productId:    string;
  sku:          string;
  name:         string;
  image:        string | null;
  type:         'physical' | 'digital';
  productType?: 'physical' | 'digital' | 'educational';
  stock:        number | string;
  stockStatus:  string;
  status:       'active' | 'draft' | 'archived';
  price:        number;
  allTimeSales: number;
}

export interface InventoryStats {
  totalProducts: number;
  inStock:       number;
  lowStock:      number;
  outOfStock:    number;
}

export interface InventoryPagination {
  page:          number;
  limit:         number;
  totalPages:    number;
  totalProducts: number;
}

export interface GetInventoryData {
  stats:      InventoryStats;
  pagination: InventoryPagination;
  products:   InventoryProduct[];
}

export interface LowStockItem {
  productId: string;
  name:      string;
  stock:     number;
}

export interface LowStockSummaryData {
  count:     number;
  threshold: number;
  items:     LowStockItem[];
}

// ── API functions ─────────────────────────────────────────────────────────────

export function apiCreatePhysicalProduct(payload: CreatePhysicalPayload) {
  return client.post<never, ApiResponse<CreateProductData>>(
    ENDPOINTS.PRODUCT.CREATE_PHYSICAL, payload,
  );
}

export function apiCreateDigitalProduct(payload: CreateDigitalPayload) {
  return client.post<never, ApiResponse<CreateProductData>>(
    ENDPOINTS.PRODUCT.CREATE_DIGITAL, payload,
  );
}

export function apiEditPhysicalProduct(_id: string, payload: EditPhysicalPayload) {
  return client.post<never, ApiResponse<EditProductData>>(
    ENDPOINTS.PRODUCT.EDIT_PRODUCT, payload,
  );
}

export function apiEditDigitalProduct(_id: string, payload: EditDigitalPayload) {
  return client.post<never, ApiResponse<EditProductData>>(
    ENDPOINTS.PRODUCT.EDIT_PRODUCT, payload,
  );
}

export function apiGetMyProductById(id: string) {
  return client.get<never, ApiResponse<GetProductData>>(
    ENDPOINTS.PRODUCT.GET_MY_PRODUCT_BY_ID(id),
  );
}

export function apiDeleteProduct(id: string) {
  return client.delete<never, ApiResponse<null>>(
    ENDPOINTS.PRODUCT.DELETE_PRODUCT(id),
  );
}

/** POST /api/products/duplicate-product/:id — real "Duplicate" (copies the
 *  product + every real variant into a new draft) — was previously missing
 *  entirely from the Products list. */
export function apiDuplicateProduct(id: string) {
  return client.post<never, ApiResponse<StoreProduct>>(
    ENDPOINTS.PRODUCT.DUPLICATE_PRODUCT(id),
  );
}

/** GET /api/products/store-products/:storeId/export — real CSV of the whole
 *  store's product catalog. The Products list had no bulk export at all
 *  (found during the Catalog audit). */
export function apiExportProductsCsv(storeId: string) {
  return client.get<never, Blob>(ENDPOINTS.PRODUCT.EXPORT_CSV(storeId), {
    params: { format: 'xlsx' },
    responseType: 'blob',
  });
}

/** GET /api/products/store-products/:storeId/digital-export — the digital products in the same columns the digital import reads. */
export function apiExportDigitalProductsCsv(storeId: string) {
  return client.get<never, Blob>(`/api/products/store-products/${storeId}/digital-export`, { params: { format: 'xlsx' }, responseType: 'blob' });
}

// ── Variant CRUD (physical products only, seller-owned) ────────────────────────
// Add/edit/remove a variant after the product already exists — used by the
// "Manage Variants" section on the Edit Product page. Creation of the first
// variant(s) happens inline as part of apiCreatePhysicalProduct above.

export function apiListVariants(productId: string) {
  return client.get<never, ApiResponse<ProductVariant[]>>(ENDPOINTS.PRODUCT.VARIANTS.LIST(productId));
}

export function apiCreateVariant(productId: string, payload: VariantInput) {
  return client.post<never, ApiResponse<ProductVariant>>(ENDPOINTS.PRODUCT.VARIANTS.CREATE(productId), payload);
}

export function apiUpdateVariant(productId: string, variantId: string, payload: Partial<VariantInput>) {
  return client.patch<never, ApiResponse<ProductVariant>>(ENDPOINTS.PRODUCT.VARIANTS.UPDATE(productId, variantId), payload);
}

/** Changes the option structure in one step: listed variants are kept with new options, the rest are removed. */
export function apiSetVariantOptions(productId: string, variants: { variantId: string; options: VariantOption[] }[]) {
  return client.put<never, ApiResponse<ProductVariant[]>>(ENDPOINTS.PRODUCT.VARIANTS.OPTIONS(productId), { variants });
}

export function apiDeleteVariant(productId: string, variantId: string) {
  return client.delete<never, ApiResponse<ProductVariant[]>>(ENDPOINTS.PRODUCT.VARIANTS.DELETE(productId, variantId));
}

export interface StoreInventoryQueryOpts {
  q?:      string;
  /** Product status as stored: active | draft | inactive (= Archived) | scheduled. */
  status?: string;
  type?:   'physical' | 'digital';
  sort?:   'newest' | 'oldest' | 'title_asc' | 'title_desc';
}

export function apiGetStoreInventory(storeId: string, page = 1, limit = 10, opts?: StoreInventoryQueryOpts) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (opts?.q?.trim()) params.set('q', opts.q.trim());
  if (opts?.status)    params.set('status', opts.status);
  if (opts?.type)      params.set('type', opts.type);
  if (opts?.sort)      params.set('sort', opts.sort);
  return client.get<never, ApiResponse<GetInventoryData>>(
    `${ENDPOINTS.INVENTORY.GET_STORE_INVENTORY(storeId)}?${params.toString()}`,
  );
}

/** GET /api/inventory/low-stock-summary/:storeId — seller/admin only. */
export function apiGetLowStockSummary(storeId: string) {
  return client.get<never, ApiResponse<LowStockSummaryData>>(
    ENDPOINTS.INVENTORY.LOW_STOCK_SUMMARY(storeId),
  );
}

export interface ReorderSuggestionItem {
  productId: string;
  variantId: string;
  productName: string;
  image: string | null;
  sku: string;
  available: number;
  reorderPoint: number;
  daysOfStockLeft: number | null;
  /** 'trend_seasonal' = a real trend+day-of-week forecast (enough sales
   *  history existed); 'simple_average' = the plain last-30-days average
   *  fallback (not enough history yet to forecast responsibly). */
  forecastMethod: 'trend_seasonal' | 'simple_average';
  /** Enough to cover the supplier's lead time plus two weeks of sales. */
  suggestedQty?: number;
  /** Stock runs out before a new order could arrive (days left <= lead time). */
  urgent?: boolean;
}

export interface ReorderSuggestionGroup {
  supplierId: string | null;
  supplierName: string;
  leadTimeDays?: number | null;
  paymentTerms?: string | null;
  items: ReorderSuggestionItem[];
}

/** GET /api/inventory/:storeId/reorder-suggestions — every low/out-of-stock
 *  SKU grouped by its last-received supplier, so one click can generate one
 *  Purchase Order per supplier instead of one per SKU. */
export function apiGetReorderSuggestions(storeId: string) {
  return client.get<never, ApiResponse<{ groups: ReorderSuggestionGroup[] }>>(
    ENDPOINTS.INVENTORY.REORDER_SUGGESTIONS(storeId),
  );
}

export interface DeadStockItem {
  productId: string; variantId: string; productName: string; variantLabel?: string | null; sku: string | null; stock: number; value: number | null;
}
export interface TopMoverItem {
  variantId: string; productName: string; variantLabel?: string | null; sku: string | null; qty: number;
}
export interface InventoryValuationData {
  totalValue: number;
  /** value / units sitting in lots past their expiry date — NOT included in totalValue */
  expiredValue?: number;
  expiredUnits?: number;
  valuedSkuCount: number;
  totalSkuCount: number;
  deadStock: DeadStockItem[];
  topMovers: TopMoverItem[];
}

/** GET /api/inventory/:storeId/valuation — real inventory-value/dead-stock/
 *  top-movers reporting. */
export function apiGetInventoryValuation(storeId: string) {
  return client.get<never, ApiResponse<InventoryValuationData>>(ENDPOINTS.INVENTORY.VALUATION(storeId));
}

/** GET /api/inventory/export/:storeId — real CSV of the whole store's
 *  inventory (unpaginated), seller/admin only. The Inventory page's
 *  "Export" button previously had no handler at all. */
export function apiExportInventoryCsv(storeId: string) {
  return client.get<never, Blob>(ENDPOINTS.INVENTORY.EXPORT_CSV(storeId), {
    responseType: 'blob',
  });
}

// ── Real, variant-level Inventory management ────────────────────────────────
// The Inventory page previously just re-showed the Products list's own
// aggregated-per-product data (found during the Catalog deep-audit) — no
// per-SKU rows, no way to adjust stock without opening the full Edit
// Product form, no audit trail. This is the real, dedicated stock-line API.

export type StockAdjustmentReason = 'restocked' | 'damaged' | 'return' | 'correction' | 'other' | 'purchase_received' | 'write_off' | 'supplier_return' | 'expired';

export interface StockLine {
  variantId:      string;
  productId:      string;
  productName:    string;
  image:          string | null;
  sku:            string;
  options:        { name: string; value: string }[];
  price:          number;
  stock:          number;
  committedStock: number;
  damagedStock:   number;
  inTransitStock: number;
  /** units in lots past their expiry date — on hand but not sellable */
  expiredStock?:  number;
  available:      number;
  unlimitedStock: boolean;
  status:         'in_stock' | 'low_stock' | 'out_of_stock' | 'unlimited';
  reorderPoint:   number | null;
  costPrice:      number | null;
  allowBackorder: boolean;
  trackLots:      boolean;
  trackSerials:   boolean;
}

export type StockLineStatusFilter = 'in_stock' | 'low_stock' | 'out_of_stock' | 'unlimited';

export interface StockLinesData {
  stats: { totalLines: number; inStock: number; lowStock: number; outOfStock: number };
  pagination: { page: number; limit: number; total: number };
  lines: StockLine[];
}

/** GET /api/inventory/:storeId/stock-lines — one row per SKU, not one row
 *  per product summed across its variants. Real DB-level pagination —
 *  `status` narrows to one status bucket (in_stock/low_stock/out_of_stock/
 *  unlimited), omit for every status. */
export function apiGetStockLines(storeId: string, page = 1, limit = 20, search = '', status?: StockLineStatusFilter) {
  const statusParam = status ? `&status=${status}` : '';
  return client.get<never, ApiResponse<StockLinesData>>(
    `${ENDPOINTS.INVENTORY.STOCK_LINES(storeId)}?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}${statusParam}`,
  );
}

export interface StockAdjustment {
  _id:            string;
  storeId:        string;
  productId:      string;
  variantId:      string;
  productName:    string;
  sku:            string | null;
  previousStock:  number;
  newStock:       number;
  delta:          number;
  reason:         StockAdjustmentReason;
  note:           string | null;
  adjustedBy:     string;
  adjustedByName: string | null;
  createdAt:      string;
}

export interface AdjustStockResult {
  /** true when a staff adjustment was queued for manager approval instead of being applied */
  pending?:      boolean;
  variantId:     string;
  previousStock: number;
  newStock:      number;
  adjustment:    StockAdjustment;
}

/** PATCH /api/inventory/:storeId/variant/:variantId/adjust — real,
 *  reason-coded stock adjustment directly from the Inventory table (no
 *  more opening Edit Product just to fix a stock count). `locationId` is
 *  only passed once a store has 2+ real locations. */
export function apiAdjustStock(storeId: string, variantId: string, delta: number, reason: StockAdjustmentReason, note?: string, locationId?: string) {
  return client.patch<never, ApiResponse<AdjustStockResult>>(
    ENDPOINTS.INVENTORY.ADJUST_STOCK(storeId, variantId),
    { delta, reason, note, locationId },
  );
}

export interface StockHistoryData {
  pagination: { page: number; limit: number; total: number };
  items: StockAdjustment[];
}

/** GET /api/inventory/:storeId/variant/:variantId/history — the real,
 *  permanent per-SKU audit trail (who changed stock, when, why) that
 *  never existed before this pass. */
export function apiGetStockHistory(storeId: string, variantId: string, page = 1, limit = 20) {
  return client.get<never, ApiResponse<StockHistoryData>>(
    `${ENDPOINTS.INVENTORY.STOCK_HISTORY(storeId, variantId)}?page=${page}&limit=${limit}`,
  );
}

// ── Multi-location stock (only relevant once a store has 2+ real
// StoreLocations — location CRUD reuses the existing POS endpoints
// as-is, not duplicated). ─────────────────────────────────────────────────

export interface StoreLocation {
  _id:          string;
  storeId:      string;
  name:         string;
  addressLine1: string | null;
  city:         string | null;
  phone:        string | null;
  /** Ship-from address parts (shipping profile origin). */
  addressLine2?: string | null;
  state?:        string | null;
  zipCode?:      string | null;
  country?:      string | null;
  latitude?:     number | null;
  longitude?:    number | null;
  type:         'store' | 'warehouse';
  isDefault:    boolean;
  status:       'active' | 'archived';
}

/** GET /api/inventory/:storeId/locations — active locations, used to decide
 *  whether to show any location-aware UI at all (0/1 = stay simple). */
export function apiListActiveLocations(storeId: string) {
  return client.get<never, ApiResponse<StoreLocation[]>>(ENDPOINTS.INVENTORY.LOCATIONS(storeId));
}

/** GET /api/pos/locations/:storeId — real location CRUD (built for POS,
 *  reused here as-is for Inventory's own "Manage Locations"). */
export function apiListLocations(storeId: string) {
  return client.get<never, ApiResponse<StoreLocation[]>>(ENDPOINTS.POS_LOCATIONS.LIST(storeId));
}

export function apiCreateLocation(storeId: string, payload: { name: string; addressLine1?: string; city?: string; phone?: string; type?: 'store' | 'warehouse' }) {
  return client.post<never, ApiResponse<StoreLocation>>(ENDPOINTS.POS_LOCATIONS.CREATE(storeId), payload);
}

export function apiUpdateLocation(storeId: string, locationId: string, payload: Partial<{ name: string; addressLine1: string; addressLine2: string; city: string; state: string; zipCode: string; country: string; latitude: number | null; longitude: number | null; phone: string; type: 'store' | 'warehouse'; status: 'active' | 'archived' }>) {
  return client.patch<never, ApiResponse<StoreLocation>>(ENDPOINTS.POS_LOCATIONS.UPDATE(storeId, locationId), payload);
}

export function apiArchiveLocation(storeId: string, locationId: string, force = false) {
  return client.delete<never, ApiResponse<null>>(`${ENDPOINTS.POS_LOCATIONS.ARCHIVE(storeId, locationId)}?force=${force}`);
}

export interface VariantLocationBreakdown {
  variantId:      string;
  totalStock:     number;
  inTransitStock: number;
  damagedStock:   number;
  locations: { locationId: string; locationName: string; locationType: 'store' | 'warehouse'; isDefault: boolean; stock: number }[];
}

/** GET /api/inventory/:storeId/variant/:variantId/locations — real
 *  per-branch stock breakdown for one SKU. */
export function apiGetVariantLocations(storeId: string, variantId: string) {
  return client.get<never, ApiResponse<VariantLocationBreakdown>>(
    ENDPOINTS.INVENTORY.VARIANT_LOCATIONS(storeId, variantId),
  );
}

export type StockTransferStatus = 'in_transit' | 'partially_received' | 'received' | 'cancelled';

export interface StockTransfer {
  _id: string;
  variantId: string;
  productName: string;
  variantLabel?: string | null;
  sku: string | null;
  fromLocationId: string;
  fromLocationName: string;
  toLocationId: string;
  toLocationName: string;
  quantity: number;
  receivedQuantity: number;
  status: StockTransferStatus;
  note: string | null;
  transferredByName: string | null;
  receivedByName: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  createdAt: string;
}

/** POST /api/inventory/:storeId/variant/:variantId/transfer/ship — real
 *  branch-to-branch stock move, a genuine 2-step lifecycle (ship now,
 *  receive later at the destination once it actually arrives) — Shopify's
 *  own "Transfer" equivalent, not an instant teleport. */
export function apiShipTransfer(
  storeId: string, variantId: string, fromLocationId: string, toLocationId: string, quantity: number, note?: string,
  shipping?: { carrier?: string; trackingNumber?: string; trackingUrl?: string },
) {
  return client.post<never, ApiResponse<StockTransfer>>(
    ENDPOINTS.INVENTORY.SHIP_TRANSFER(storeId, variantId),
    { fromLocationId, toLocationId, quantity, note, ...shipping },
  );
}

/** PATCH /api/inventory/:storeId/transfer/:transferId/shipping — add/edit
 *  carrier/tracking on an already-shipped, still-in-transit transfer. */
export function apiUpdateTransferShipping(storeId: string, transferId: string, shipping: { carrier?: string; trackingNumber?: string; trackingUrl?: string }) {
  return client.patch<never, ApiResponse<StockTransfer>>(ENDPOINTS.INVENTORY.UPDATE_TRANSFER_SHIPPING(storeId, transferId), shipping);
}

/** POST /api/inventory/:storeId/transfer/:transferId/receive — settle some
 *  or all of an in-transit transfer at its destination; callable more than
 *  once for a real partial/multi-box delivery. `idempotencyKey` should be
 *  fresh per distinct receive attempt (a retry of the SAME attempt reuses
 *  it) so a slow request retried can't double-credit the destination. */
export function apiReceiveTransfer(storeId: string, transferId: string, receivedQty: number, idempotencyKey: string) {
  return client.post<never, ApiResponse<StockTransfer>>(
    ENDPOINTS.INVENTORY.RECEIVE_TRANSFER(storeId, transferId),
    { receivedQty },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
}

/** POST /api/inventory/:storeId/transfer/:transferId/cancel — only while
 *  still fully in-transit; returns the shipped quantity to the source. */
export function apiCancelTransfer(storeId: string, transferId: string) {
  return client.post<never, ApiResponse<StockTransfer>>(ENDPOINTS.INVENTORY.CANCEL_TRANSFER(storeId, transferId), {});
}

/** GET /api/inventory/:storeId/transfers — in-transit + recent transfer
 *  history for the whole store. */
export function apiListTransfers(storeId: string, status?: StockTransferStatus | 'all') {
  const q = status ? `?status=${status}` : '';
  return client.get<never, ApiResponse<StockTransfer[]>>(`${ENDPOINTS.INVENTORY.TRANSFERS(storeId)}${q}`);
}

// ── Seller Orders types ───────────────────────────────────────────────────────

export interface SellerOrderCustomer {
  name:  string;
  email: string;
}

export interface SellerOrder {
  orderId:     string;
  orderNumber: string;
  customer:    SellerOrderCustomer;
  product:     string;
  type:        'physical' | 'digital';
  productType?: 'physical' | 'digital' | 'educational';
  date:        string;
  amount:      number;
  /** Currency `amount` is denominated in (the order's own currency, fixed per store). */
  currency:    string | null;
  /** What the customer was charged for this store's part (items + tax) and in which currency; absent on old API builds. */
  orderAmount?:   number;
  orderCurrency?: string;
  status:      string;
  isPaid:      boolean;
  paymentType: string;
  refundStatus?: 'none' | 'partially_refunded' | 'refunded';
  /** Where the order was created; absent on old API builds. */
  channel?: 'online' | 'pos' | 'draft' | 'exchange' | 'import';
}

export interface SellerOrderStats {
  totalOrders: number;
  revenue:     number;
  pending:     number;
  /** Shipped / delivered / completed but not yet marked paid (COD, bank transfer). */
  unpaidDelivered?: number;
  avgOrder:    number;
}

export interface SellerOrderPagination {
  page:        number;
  limit:       number;
  totalPages:  number;
  totalOrders: number;
}

export interface GetSellerOrdersData {
  stats:      SellerOrderStats;
  pagination: SellerOrderPagination;
  orders:     SellerOrder[];
}

export function apiGetSellerOrders(
  storeId: string, page = 1, limit = 10, userId?: string,
  filters?: { status?: string; type?: string; q?: string; preorder?: boolean; localDelivery?: boolean; view?: string; channel?: string },
) {
  const userIdParam = userId ? `&userId=${encodeURIComponent(userId)}` : '';
  // status / type / search run on the SERVER over the whole order history, not on the loaded page.
  const filterParams =
    (filters?.status ? `&status=${encodeURIComponent(filters.status)}` : '') +
    (filters?.type ? `&type=${encodeURIComponent(filters.type)}` : '') +
    (filters?.q ? `&q=${encodeURIComponent(filters.q)}` : '') +
    (filters?.view ? `&view=${encodeURIComponent(filters.view)}` : '') +
    (filters?.channel ? `&channel=${encodeURIComponent(filters.channel)}` : '') +
    (filters?.preorder ? '&preorder=true' : '') +
    (filters?.localDelivery ? '&localDelivery=true' : '');
  return client.get<never, ApiResponse<GetSellerOrdersData>>(
    `${ENDPOINTS.SELLER_ACCOUNT.GET_SELLER_ORDERS(storeId)}?page=${page}&limit=${limit}${userIdParam}${filterParams}`,
  );
}

/** Orders across every store the seller owns — used by the cross-store seller dashboard. */
export function apiGetMySellerOrders(page = 1, limit = 10) {
  return client.get<never, ApiResponse<GetSellerOrdersData>>(
    `${ENDPOINTS.SELLER_ACCOUNT.GET_MY_SELLER_ORDERS}?page=${page}&limit=${limit}`,
  );
}

// ── Seller Order Detail ─────────────────────────────────────────────────────

export interface SellerOrderDetailItem {
  /** Bundle snapshot (per ONE bundle) and pre-order flags captured at purchase time. */
  bundleComponents?: { productId: string; variantId: string; quantity: number; name?: string | null }[];
  isPreorder?: boolean;
  /** Quantity offer that priced this line ("2 PCS"). */
  quantityOfferLabel?: string | null;
  preorderExpectedDate?: string | null;
  preorderMessage?: string | null;
  _id:          string;
  productId:    string;
  variantId:    string | null;
  type:         'physical' | 'digital';
  productType:  'physical' | 'digital' | 'educational' | null;
  name:         string;
  image:        string | null;
  sku:          string | null;
  options:      { name: string; value: string }[];
  quantity:     number;
  price:        number;
  totalPrice:   number;
  status:       string;
  cancelledAt:  string | null;
  cancelReason: string | null;
  refundedAmount: number;
  /** none | requested | approved | received | refunded | exchanged | rejected | closed (older approved+refunded lines read as refunded). */
  returnStatus: string;
  /** Units being sent back; null = the whole line. */
  returnQuantity?: number | null;
  returnReason: string | null;
  returnRejectReason?: string | null;
  returnApprovedAt?: string | null;
  returnReceivedAt?: string | null;
  returnResolvedAt?: string | null;
  returnResolution?: 'refund' | 'exchange' | 'closed' | null;
  returnRefundTo?: 'original' | 'store_credit' | null;
  returnRestock?: 'restock' | 'damaged' | 'none' | null;
  /** Set when this return was resolved by an EXCHANGE: the replacement order. */
  exchangeOrderId?: string | null;
  exchangeOrderNumber?: string | null;
  /** Shippo return label bought for an approved return (merchant view: includes cost). */
  returnLabel?: {
    labelUrl:       string | null;
    trackingNumber: string | null;
    trackingUrl:    string | null;
    carrier:        string | null;
    cost:           number | null;
    currency:       string | null;
    purchasedAt:    string | null;
  } | null;
}

export interface SellerOrderDetailTracking {
  carrier:        string | null;
  trackingNumber: string | null;
  trackingUrl:    string | null;
  /** Merchant-only label details — present only when bought via Shippo. */
  labelUrl?:      string | null;
  labelCost?:     number | null;
  labelCurrency?: string | null;
}

/** One Shopify-style fulfilment: some units of some lines leaving together under one tracking record. */
export interface OrderShipment {
  _id:         string;
  items:       { itemId: string; quantity: number }[];
  tracking:    SellerOrderDetailTracking | null;
  shippedAt:   string | null;
  deliveredAt: string | null;
  createdAt?:  string | null;
}

export interface PickupLocationInfo { name: string | null; address: string | null; instructions: string | null }

export interface SellerOrderDetailSellerOrder {
  _id:             string;
  fulfillmentType: 'physical' | 'digital' | 'mixed';
  items:           SellerOrderDetailItem[];
  subtotal:        number;
  status:          string;
  tracking:        SellerOrderDetailTracking | null;
  /** Empty/absent on orders that never used the shipment flow — fall back to `tracking`. */
  shipments?:      OrderShipment[];
  /** Local pickup: when the order was marked ready for pickup. */
  pickupReadyAt?:  string | null;
  shippedAt:       string | null;
  deliveredAt:     string | null;
  cancelledAt:     string | null;
  cancelReason:    string | null;
  returnStatus:    string;
  /** This store's part converted into the store currency at the order's frozen rate (items + tax). */
  settlementAmount?:   number | null;
  settlementCurrency?: string | null;
  /** Running total already refunded on this sub-order, in the ORDER's currency. */
  refundedTotal?:      number;
  taxAmount?:          number;
}

export interface SellerOrderDetailShippingAddress {
  recipientName: string;
  phoneNumber:   string;
  addressLine1:  string;
  addressLine2:  string | null;
  city:          string;
  state:         string;
  zipCode:       string;
}

export interface SellerOrderDetailBuyer {
  name:  string;
  email: string;
  phone: string;
  isGuest?: boolean;
}

export interface SellerOrderDetail {
  /** COD protection verdict (merchant-only). */
  codProtection?: {
    score: number; level: 'low' | 'medium' | 'high'; decision: 'allow' | 'confirm';
    reasons: { code: string; label: string; points: number }[];
    confirmation: null | { status: 'awaiting' | 'confirmed' | 'cancelled' | 'expired'; expiresAt: string; sentAt: string | null; channels: string[]; resolvedAt: string | null; resolvedBy: 'customer' | 'seller' | 'system' | null };
    override: null | { by: string; at: string; note: string | null };
  } | null;
  orderId:         string;
  orderNumber:     string;
  createdAt:       string;
  currency:        string;
  /** The store's own currency and the rate frozen on this order (units of order currency per 1 USD). */
  storeCurrency?:  string | null;
  ratePerUSD?:     number | null;
  paymentType:     string;
  paymentStatus:   string;
  isPaid:          boolean;
  paidAt:          string | null;
  shippingAddress: SellerOrderDetailShippingAddress | null;
  /** Only when the buyer gave one that differs from the delivery address. */
  billingAddress?: (SellerOrderDetailShippingAddress & { country?: string }) | null;
  /** 'pickup' orders have no shippingAddress; the pickup point is in `pickupLocation`. */
  fulfillmentMethod?: 'ship' | 'pickup';
  localDelivery?: boolean;
  localDeliveryEta?: string | null;
  pickupLocation?: PickupLocationInfo | null;
  buyer:           SellerOrderDetailBuyer;
  /** Present on an exchange order: the original order and the return lines it replaces. */
  exchangeOf?:     { orderId: string; orderNumber: string; itemIds: string[] } | null;
  sellerOrder:     SellerOrderDetailSellerOrder;
  /** Newest first. Absent on the admin detail route. */
  timeline?:       OrderTimelineEntry[];
  /** Seller-only internal note. */
  note?:           string;
  /** What the buyer wrote at checkout (Shopify cart note). */
  customerNote?:   string;

  customFields?: { id: string; label: string; value: string }[];
  /** Print-ready money lines (server computed; this store's part of the order). */
  /** Missing on an older API. */
  refund?:         { refunded: number; remaining: number; status: 'none' | 'partially_refunded' | 'refunded'; goodsRefunded: boolean };
  totals?:         { currency: string; subtotal: number; discount: number; shipping: number | null; tax: number; includedTax: number; tip?: number; total: number; giftCard: number; storeCredit: number; payable: number; couponCode: string | null };
  /** Seller-defined manual payment method name the buyer picked, if any. */
  paymentMethodName?: string | null;
}

export type OrderTimelineType = 'email' | 'placed' | 'exchange' | 'edit' | 'status' | 'payment' | 'cancel' | 'refund' | 'comment' | 'note' | 'address';

export interface OrderTimelineEntry {
  type:      OrderTimelineType;
  message:   string;
  actorId:   string | null;
  actorRole: string | null;
  createdAt: string;
}

export function apiGetSellerOrderDetail(storeId: string, orderId: string) {
  return client.get<never, ApiResponse<SellerOrderDetail>>(
    ENDPOINTS.SELLER_ACCOUNT.GET_SELLER_ORDER_DETAIL(storeId, orderId),
  );
}

/** Admin equivalent — Clients workspace's Orders tab (the seller-tagged route above 403s for an admin caller). */
export function apiAdminGetOrderDetail(storeId: string, orderId: string) {
  return client.get<never, ApiResponse<SellerOrderDetail>>(
    ENDPOINTS.ORDERS.ADMIN_ORDER_DETAIL(storeId, orderId),
  );
}

/** Same status/type/time filters as `apiGetSellerOrders` — capped at 5000 rows server-side. Was previously a permanently-disabled "Coming Soon" button with no backend route behind it. */
export function apiExportOrdersCsv(storeId: string, params?: { status?: string; type?: string; time?: string; channel?: string }) {
  return client.get<never, Blob>(ENDPOINTS.SELLER_ACCOUNT.EXPORT_ORDERS_CSV(storeId), {
    params,
    responseType: 'blob',
  });
}

/** GET /api/products/education/custom-level-suggestions?q= — seller-only autocomplete for the "Other" custom level input. */
export function apiGetCustomLevelSuggestions(q: string) {
  return client.get<never, ApiResponse<string[]>>(
    `${ENDPOINTS.PRODUCT.EDUCATION_CUSTOM_LEVEL_SUGGESTIONS}?q=${encodeURIComponent(q)}`,
  );
}

// ── Storefront promotion sections (public) ─────────────────────────────────────
interface StorefrontProductsData { products: PublicStoreProduct[] }

/** Seller-pinned products ("Manual Pin"/"Seller Featured"), in the seller's chosen order. */
export function apiGetPinnedProducts(storeId: string) {
  return client.get<never, ApiResponse<StorefrontProductsData>>(ENDPOINTS.PRODUCT.STORE_PINNED(storeId));
}

export function apiGetNewArrivals(storeId: string, limit = 12) {
  return client.get<never, ApiResponse<StorefrontProductsData>>(ENDPOINTS.PRODUCT.STORE_NEW_ARRIVALS(storeId), { params: { limit } });
}

/** All-time unit-sales leaderboard for the store. */
export function apiGetBestSellers(storeId: string, limit = 12) {
  return client.get<never, ApiResponse<StorefrontProductsData>>(ENDPOINTS.PRODUCT.STORE_BEST_SELLERS(storeId), { params: { limit } });
}

/** Same leaderboard narrowed to the last 7 days. */
export function apiGetTrendingProducts(storeId: string, limit = 12) {
  return client.get<never, ApiResponse<StorefrontProductsData>>(ENDPOINTS.PRODUCT.STORE_TRENDING(storeId), { params: { limit } });
}


/** What archiving products would leave pointing at them (GET .../store-products/:storeId/archive-impact). */
export interface ArchiveImpact { draftOrders: number; purchaseOrders: number; menus: number; carts: number; total: number }
export function apiArchiveImpact(storeId: string, ids: string[]) {
  return client.get<never, ApiResponse<ArchiveImpact>>(`/api/products/store-products/${storeId}/archive-impact`, { params: { ids: ids.join(',') } });
}

// ── Quantity offers ("2 pcs = 5% off") ──
export interface QuantityTierData { qty: number; label: string; type: 'percent' | 'fixed'; value: number }
export interface StoreQuantityOfferData { enabled: boolean; collectionIds: string[]; tiers: QuantityTierData[] }
export function apiGetStoreQuantityOffer(storeId: string) {
  return client.get<never, StoreQuantityOfferData>(`/api/products/store-quantity-offer/${storeId}`);
}
export function apiSetStoreQuantityOffer(storeId: string, body: StoreQuantityOfferData) {
  return client.put<never, StoreQuantityOfferData>(`/api/products/store-quantity-offer/${storeId}`, body);
}
