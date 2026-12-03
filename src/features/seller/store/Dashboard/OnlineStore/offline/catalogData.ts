import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { cloudinaryUrl } from '@/utils/cloudinaryImage';
import type { CatalogInput, CatalogProduct } from './catalogHtml';

/**
 * Reads the store's public products and shrinks their pictures, ready for `buildCatalogHtml`.
 * Uses only what a visitor of the store could already see (no cost price, no customers).
 */
export interface CatalogStoreInfo {
  storeId: string;
  name: string;
  slug?: string;
  logo?: string | null;
  tagline?: string | null;
  baseCurrency: string;
  contactPhone?: string | null;
  defaultLanguage?: string | null;
}

export interface CollectOptions {
  /** Pictures per product: 1 keeps the file small, 3 shows more. */
  photos: 1 | 3;
  includeOutOfStock: boolean;
}

export interface CollectProgress {
  stage: 'products' | 'photos';
  done: number;
  total: number;
}

export const MAX_CATALOG_PRODUCTS = 500;
const PAGE = 50;
const RTL_LANGS = new Set(['ur', 'ar', 'fa', 'he']);

function shrink(src: string, maxSide: number, quality: number, signal?: AbortSignal): Promise<string | null> {
  return new Promise(resolve => {
    if (signal?.aborted) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => { img.src = ''; resolve(null); }, 20_000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(null); return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch { resolve(null); }   // a picture from a host without CORS cannot be read: it is left out
    };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = cloudinaryUrl(src, maxSide);
  });
}

async function pool<T>(items: T[], size: number, work: (item: T, index: number) => Promise<void>, signal?: AbortSignal): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length && !signal?.aborted) {
      const i = next++;
      await work(items[i], i);
    }
  });
  await Promise.all(runners);
}

function optionsOf(p: PublicStoreProduct): CatalogProduct['options'] {
  const map = new Map<string, string[]>();
  for (const v of p.variants ?? []) {
    for (const o of v.options ?? []) {
      if (!o.name || !o.value) continue;
      const list = map.get(o.name) ?? [];
      if (!list.includes(o.value)) list.push(o.value);
      map.set(o.name, list);
    }
  }
  return [...map.entries()].slice(0, 3).map(([name, values]) => ({ name, values: values.slice(0, 30) }));
}

export async function collectCatalog(args: {
  store: CatalogStoreInfo;
  storeUrl: string;
  accent: string;
  whatsapp: string;
  options: CollectOptions;
  onProgress?: (p: CollectProgress) => void;
  signal?: AbortSignal;
}): Promise<CatalogInput> {
  const { store, options, onProgress, signal } = args;

  // 1. Products, page by page.
  const raw: PublicStoreProduct[] = [];
  let page = 1;
  let totalPages: number;
  do {
    const res = await apiGetPublicStoreProducts(store.storeId, { page, limit: PAGE, sort: 'newest' }, signal);
    const data = res.data;
    totalPages = data.pagination?.totalPages ?? 1;
    raw.push(...data.products);
    onProgress?.({ stage: 'products', done: Math.min(raw.length, data.pagination?.total ?? raw.length), total: data.pagination?.total ?? raw.length });
    page += 1;
  } while (page <= totalPages && raw.length < MAX_CATALOG_PRODUCTS && !signal?.aborted);

  const chosen = raw
    .filter(p => options.includeOutOfStock || p.inStock !== false)
    .slice(0, MAX_CATALOG_PRODUCTS);

  // 2. Pictures, shrunk in the browser. Light = 1 small picture, full = up to 3 bigger ones.
  const side = options.photos === 1 ? 420 : 640;
  const quality = options.photos === 1 ? 0.62 : 0.72;
  const jobs: { product: number; index: number; src: string }[] = [];
  chosen.forEach((p, product) => (p.images ?? []).slice(0, options.photos).forEach((src, index) => jobs.push({ product, index, src })));
  const pictures: (string | null)[][] = chosen.map(() => []);
  let done = 0;
  onProgress?.({ stage: 'photos', done: 0, total: jobs.length });
  await pool(jobs, 6, async job => {
    pictures[job.product][job.index] = await shrink(job.src, side, quality, signal);
    done += 1;
    if (done % 5 === 0 || done === jobs.length) onProgress?.({ stage: 'photos', done, total: jobs.length });
  }, signal);
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');

  const logo = store.logo ? await shrink(store.logo, 120, 0.8, signal) : null;

  const products: CatalogProduct[] = chosen.map((p, i) => ({
    id: String(p._id),
    name: p.name,
    price: p.defaultVariantPrice ?? null,
    compareAt: p.compareAtPrice ?? null,
    inStock: p.inStock !== false,
    vendor: p.vendor || undefined,
    category: p.categoryName || undefined,
    tags: (p.tags ?? []).slice(0, 8),
    images: pictures[i].filter((x): x is string => !!x),
    options: optionsOf(p),
    url: `${args.storeUrl.replace(/\/$/, '')}/product/${encodeURIComponent(p.slug)}`,
  }));

  const language = (store.defaultLanguage ?? 'en').toLowerCase();
  return {
    id: store.storeId,
    storeName: store.name,
    tagline: store.tagline ?? undefined,
    logo,
    accent: args.accent,
    currency: store.baseCurrency,
    whatsapp: args.whatsapp,
    rtl: RTL_LANGS.has(language),
    lang: language === 'ur' ? 'ur' : 'en',
    createdAt: new Date().toISOString(),
    storeUrl: args.storeUrl,
    products,
  };
}

/** Digits for a wa.me link, with the country code. A local number (03001234567) gets the store country's code when it is known. */
export function toWhatsappNumber(phone: string | null | undefined, country?: string | null): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (trimmed.startsWith('+')) return digits;
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) {
    const code = COUNTRY_CODES[(country ?? '').toUpperCase()];
    return code ? code + digits.slice(1) : digits;
  }
  return digits;
}

const COUNTRY_CODES: Record<string, string> = { PK: '92', IN: '91', BD: '880', AE: '971', SA: '966', GB: '44', US: '1', CA: '1', AU: '61', NG: '234', KE: '254', ZA: '27', EG: '20', TR: '90' };
