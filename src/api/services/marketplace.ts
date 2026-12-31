import client from '../client';
import { ENDPOINTS } from '../endpoints';
import type { VariantOption, SizeChart } from './product';

export type { VariantOption };

export interface ProductVariant {
  /** Price is per kilogram. */
  soldByWeight?: boolean;
  /** Key-stock digital product with no unsold key left (set by the public product endpoint). */
  keysSoldOut?:   boolean;
  _id:            string;
  productId:      string;
  sku:            string;
  price:          number;
  /** The currency `price`/`compareAtPrice` are denominated in — the owning
   *  store's own Store.baseCurrency. */
  currency?:      string | null;
  compareAtPrice: number | null;
  options:        VariantOption[];
  stock:          number;
  unlimitedStock?: boolean;
  /** Raw inventory components (public product endpoint returns the whole variant); available = stock - committed - damaged - inTransit. */
  committedStock?: number;
  damagedStock?: number;
  inTransitStock?: number;
  /** Shopify "Continue selling when out of stock". */
  allowBackorder?: boolean;
  /** Public variant pre-order view (shown only while out of stock). */
  preorder?: { label: string; expectedDate: string | null; message: string | null; remaining: number | null; soldOut: boolean } | null;
  shippingWeight: string | null;
  images:         string[];
  videoUrl?:      string;
  isDefault?:     boolean;
  status:         string;
  isDelete:       boolean;
  createdAt:      string;
  updatedAt:      string;
}

export interface DigitalProduct {
  files:                 { url: string; name: string; size: number; mimeType: string }[];
  downloadLimit:         string;
  linkExpiryDays:        number;
  pdfStampingEnabled:    boolean;
  licenseType:           string;
  buyerDeliveryMessage:  string;
  previewAvailable?:     boolean;
}

export type ProductPreviewData =
  | { type: 'pdf';   pages: string[]; expiresAt: number }
  | { type: 'image'; url: string;     expiresAt: number }
  | { type: 'video'; url: string;     expiresAt: number }
  | { type: 'audio'; url: string;     expiresAt: number };

export interface MarketplaceProduct {
  _id:               string;
  /** "Name your price" (digital): the listed price is the suggested price, minPrice is the floor. */
  payWhatYouWant?:   { enabled: boolean; minPrice: number };
  /** Set when only members of one plan may buy it (the server enforces it). */
  membersOnly?:      { id: string; name: string } | null;
  quantityOffers?:   { qty: number; label: string; type: 'percent' | 'fixed'; value: number }[];
  /** Brand / vendor label and seller-set selling options. */
  vendor?:           string;
  orderMinQuantity?: number;
  orderMaxQuantity?: number | null;
  orderQuantityStep?: number;
  preorder?:         { enabled: boolean; availableOn: string | null };
  name:              string;
  sellerId:          string;
  storeId?:          string;
  storeSlug?:        string | null;
  slug:              string;
  description:       string;
  productType?:      'physical' | 'digital' | 'educational';
  type?:             'physical' | 'digital';
  categoryId:        string;
  subCategoryId?:    string | null;
  /** Products the seller hand-picked to go with this one (Shopify's "Complementary products"). */
  complementaryProductIds?: string[];
  relatedProductIds?: string[];
  relatedMode?: 'ahead' | 'manual';
  shortDescription?: string;
  tabs?: { title: string; content: string }[];
  /** Size chart of a physical product (opened from a "Size chart" button on the product page). */
  sizeChart?: SizeChart | null;
  /** Seller-chosen swatch colours of option values (Shopify: the colour entry behind a Color value). */
  optionSwatches?: { option: string; value: string; color: string }[];
  educationLevel?:   string | null;
  customLevel?:      string | null;
  normalizedCustomLevel?: string | null;
  images:            string[];
  /** Seller's description per photo (by URL); missing = the product name. */
  imageAlts?:        { url: string; alt: string }[];
  /** Optional gallery video (uploaded file or YouTube / Vimeo link). */
  videoUrl?:         string;
  videoFirst?:       boolean;
  moreVideos?:       string[];
  tags?:             string[];
  digital?:          DigitalProduct | null;
  viewCount:         number;
  wishlistCount:     number;
  purchaseCount:     number;
  averageRating:     number;
  ratingSum?:        number;
  totalRatings?:     number;
  lastWishlistedAt:  string | null;
  status:            string;
  isListedOnSolvexo?: boolean;
  isDelete:          boolean;
  createdAt:         string;
  updatedAt:         string;
  variants:          ProductVariant[];
  sellerName?:       string;
  sellerVerified?:   boolean;
  /** Which of the store's own Product alternate templates (`collection-template` module, `resourceType:'product'`) this product's detail page renders its surrounding sections through — see `StorefrontProductPage`. Defaults to `'default'` when absent (pre-existing data). */
  templateKey?:      string;
}

export interface ProductsByCategoryResponse {
  message: string;
  success: boolean;
  data: {
    total:    number;
    page:     number | string;
    limit:    number | string;
    products: MarketplaceProduct[];
  };
}

interface ProductByIdResponse {
  message: string;
  success: boolean;
  data: {
    product:        MarketplaceProduct & { sellerName: string };
    variants:       ProductVariant[];
    defaultVariant: ProductVariant;
    /** Bundle contents + derived availability (null = unlimited); absent for normal products. */
    bundle?: { components: { name: string; image: string | null; quantity: number }[]; available: number | null } | null;
  };
}

export type MarketplaceSortBy = 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'popularity';

export function apiGetAllProducts(
  page = 1, limit = 10, categoryId?: string,
  productType?: 'physical' | 'digital' | 'educational',
  educationLevel?: string, normalizedCustomLevel?: string,
  minPrice?: number, maxPrice?: number, minRating?: number, sortBy?: MarketplaceSortBy,
) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (categoryId) params.set('id', categoryId);
  if (productType) params.set('productType', productType);
  if (educationLevel) params.set('educationLevel', educationLevel);
  if (normalizedCustomLevel) params.set('normalizedCustomLevel', normalizedCustomLevel);
  if (minPrice != null) params.set('minPrice', String(minPrice));
  if (maxPrice != null) params.set('maxPrice', String(maxPrice));
  if (minRating != null) params.set('minRating', String(minRating));
  if (sortBy) params.set('sortBy', sortBy);
  return client.get<never, ProductsByCategoryResponse>(
    `${ENDPOINTS.MARKETPLACE.PRODUCTS_BY_CATEGORY}?${params.toString()}`,
  );
}

export interface EducationFacetLevel { level: string; count: number }
export interface EducationFacetOtherLevel { slug: string; displayName: string; count: number }
interface EducationFacetsResponse {
  success: boolean;
  data: { levels: EducationFacetLevel[]; otherLevels: EducationFacetOtherLevel[] };
}

/** GET /api/products/education/facets — public; backs the Education marketplace's dynamic filter chips. */
export function apiGetEducationFacets() {
  return client.get<never, EducationFacetsResponse>(ENDPOINTS.PRODUCT.EDUCATION_FACETS);
}

export function apiGetProductById(id: string, storeId?: string) {
  return client.get<never, ProductByIdResponse>(
    ENDPOINTS.MARKETPLACE.PRODUCT_BY_ID(id),
    // Product handles are only unique inside one store: a storefront must always say which store it is.
    storeId ? { params: { storeId } } : undefined,
  );
}

/** GET /api/products/preview/:id — watermarked/trimmed preview of a digital product, never the original file. */
export function apiGetProductPreview(id: string) {
  return client.get<never, { success: boolean; data: ProductPreviewData }>(
    ENDPOINTS.MARKETPLACE.PRODUCT_PREVIEW(id),
  );
}
