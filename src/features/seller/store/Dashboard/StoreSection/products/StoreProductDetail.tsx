import { inStoreZone } from '@/utils/storeTimeZone';
import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Edit2, Package, Download, Tag, Globe,
  Calendar, CheckCircle, XCircle, Hash,
} from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { useStoreDocumentTitle } from '@/hooks/store/useStoreDocumentTitle';
import { apiGetMyProductById } from '@/api/services/product';
import { getCachedProducts, type ProductEntry } from './_cache';
import { SkeletonBox } from '@/components/comman/ui';
import { markAmount } from '@/utils/currency';

// ── Helpers ───────────────────────────────────────────────────────────────────
// A phone puts the page's primary action in a bar pinned above the store tab
// bar (`--store-tabbar-h` is only set while that nav is mounted, so it falls
// back to 0 anywhere else). `sm:contents` dissolves the wrapper from `sm` up,
// leaving the button a direct child of the header row — its position today.
const actionBarClass =
  'fixed left-0 right-0 bottom-[calc(var(--store-tabbar-h,0px)+env(safe-area-inset-bottom))] z-[999] bg-white border-t border-bone px-4 py-3 flex items-center gap-2 max-sm:[&>*]:flex-1 sm:contents';

function formatDate(iso: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-PK', inStoreZone(iso, { day: 'numeric', month: 'short', year: 'numeric' }));
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    active:    { label: 'Active',    color: '#1E7A3C', bg: '#E3F4EA' },
    draft:     { label: 'Draft',     color: '#B36200', bg: '#FFF0E0' },
    scheduled: { label: 'Scheduled', color: '#2156A8', bg: '#EAF0FB' },
    archived:  { label: 'Archived',  color: '#6B7280', bg: '#F3F4F6' },
  };
  const s = map[status] ?? { label: status, color: '#6B7280', bg: '#F3F4F6' };
  return (
    <span className="inline-flex items-center px-[10px] py-[3px] rounded-[5px] text-[11px] font-semibold" style={{ color: s.color, background: s.bg }}>
      {s.label}
    </span>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-bone last:border-b-0">
      <span className="text-[12px] text-slate shrink-0">{label}</span>
      <span className="text-[12px] font-medium text-charcoal text-right">{value ?? '—'}</span>
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-bone rounded-[10px] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-bone flex items-center gap-2">
        {Icon && <Icon size={14} className="text-brand-orange shrink-0" />}
        <p className="text-[12px] font-bold text-charcoal uppercase tracking-[0.06em]">{title}</p>
      </div>
      <div className="px-5 py-1">{children}</div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function StoreProductDetail() {
  useStoreDocumentTitle('Product Detail');
  const navigate           = useNavigate();
  const { state }          = useLocation() as { state: { entry?: ProductEntry } | null };
  const { productId = '' } = useParams<{ productId: string }>();
  const { storeId, store } = useStoreWorkspace();

  const [entry,    setEntry]    = useState<ProductEntry | null>(state?.entry ?? null);
  const [fetching, setFetching] = useState(!state?.entry);

  useEffect(() => {
    if (state?.entry) return;
    const cached = getCachedProducts(storeId).find(e => e.product._id === productId);
    if (cached) { setEntry(cached); setFetching(false); return; }
    apiGetMyProductById(productId)
      // Source of truth for a product's real price is `defaultVariant` (or,
      // failing that, the first real variant) from GetProductData — same
      // field the Products list and Edit Product page both read. This used
      // to build a hardcoded zero-priced placeholder variant here instead of
      // reading either of those, which is why "View Detail" (which never
      // passes cached/navigation state — see `StoreProductList.tsx`'s
      // `goDetail`) always showed "Rs0" while the list/storefront showed the
      // real price from this exact same endpoint.
      .then(res => setEntry({
        product: res.data.product,
        variant: res.data.defaultVariant ?? res.data.variants?.[0] ?? {
          _id: '', productId, sku: '—', price: 0, compareAtPrice: null, options: [], stock: 0, unlimitedStock: false, shippingWeight: null, images: [], isDefault: true, status: 'active', isDelete: false, createdAt: '', updatedAt: '',
        },
      }))
      .catch(() => navigate(`/store/${storeId}/products`, { replace: true }))
      .finally(() => setFetching(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (fetching) {
    return (
      <div className="bg-cream min-h-dvh">

        {/* ── Header skeleton ── */}
        <div className="sticky top-0 z-30 bg-white border-b border-bone px-7 py-[14px] flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <SkeletonBox width={220} height={17} rounded="6px" />
            <SkeletonBox width={90} height={18} rounded="5px" />
          </div>
          <div className={actionBarClass}>
            <SkeletonBox width={150} height={38} rounded="9px" />
          </div>
        </div>

        <div className="px-7 py-5 max-sm:pb-[calc(60px+env(safe-area-inset-bottom))] flex flex-col gap-4">

          {/* ── Hero skeleton ── */}
          <div className="bg-white border border-bone rounded-[10px] overflow-hidden flex">
            <SkeletonBox width={200} height={200} rounded="0px" className="shrink-0" />
            <div className="flex-1 px-6 py-5 flex flex-col gap-3">
              <SkeletonBox width="55%" height={20} rounded="6px" />
              <SkeletonBox width="30%" height={14} rounded="5px" />
              <SkeletonBox width="90%" height={14} rounded="5px" />
              <div className="flex items-center gap-6 pt-4 mt-4 border-t border-bone">
                <SkeletonBox width={70} height={30} rounded="5px" />
                <SkeletonBox width={70} height={30} rounded="5px" />
                <SkeletonBox width={70} height={30} rounded="5px" />
                <SkeletonBox width={70} height={30} rounded="5px" />
              </div>
            </div>
          </div>

          {/* ── Content grid skeleton ── */}
          <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">

            {/* Left column */}
            <div className="flex flex-col gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white border border-bone rounded-[10px] px-5 py-4 flex flex-col gap-3">
                  <SkeletonBox width={140} height={12} rounded="4px" />
                  <SkeletonBox width="100%" height={14} rounded="5px" />
                  <SkeletonBox width="100%" height={14} rounded="5px" />
                  <SkeletonBox width="60%" height={14} rounded="5px" />
                </div>
              ))}
            </div>

            {/* Right sidebar */}
            <div className="flex flex-col gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white border border-bone rounded-[10px] px-5 py-4 flex flex-col gap-3">
                  <SkeletonBox width={100} height={12} rounded="4px" />
                  <SkeletonBox width="100%" height={14} rounded="5px" />
                  <SkeletonBox width="50%" height={14} rounded="5px" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (!entry) return null;

  const { product: p, variant: v } = entry;
  const isPhysical = p.productType === 'physical';
  const isDigital  = !isPhysical;
  const typeLabel  = isPhysical ? 'Physical' : p.productType === 'educational' ? 'Educational' : 'Digital';
  const discountPct = v.compareAtPrice != null && v.compareAtPrice > v.price
    ? Math.round(((v.compareAtPrice - v.price) / v.compareAtPrice) * 100)
    : null;

  return (
    <div className="bg-cream min-h-dvh">

      {/* ── Header ── */}
      <div className="sticky top-0 z-30 bg-white border-b border-bone px-7 py-[14px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-[17px] font-bold text-charcoal leading-tight">{p.name}</h1>
            <div className="flex items-center gap-2 mt-[3px]">
              <StatusBadge status={p.status} />
              {p.slug && <span className="text-[11px] text-slate">/{p.slug}</span>}
            </div>
          </div>
        </div>
        <div className={actionBarClass}>
          <button
            onClick={() => navigate(`/store/${storeId}/products/edit/${p._id}`, { state: { entry } })}
            className="flex items-center gap-1.5 bg-brand-orange text-white border-none rounded-[9px] px-5 py-[10px] text-[13px] font-semibold cursor-pointer hover:opacity-90 transition-opacity max-sm:pointer-coarse:min-h-11"
          >
            <Edit2 size={14} /> Edit Product
          </button>
        </div>
      </div>

      {/* max-sm extra bottom room: the pinned action bar sits on top of the tab
          bar, and the layout's own pb-[100px] only clears the tab bar. */}
      <div className="px-7 py-5 max-sm:pb-[calc(60px+env(safe-area-inset-bottom))] flex flex-col gap-4">

        {/* ── Hero ── */}
        <div className="bg-white border border-bone rounded-[10px] overflow-hidden flex">
          {/* Image */}
          <div className="w-[200px] shrink-0 bg-[#f5f4ef] flex items-center justify-center border-r border-bone">
            {p.images?.[0]
              ? <img loading="lazy" decoding="async" src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
              : (
                <div className="flex flex-col items-center gap-2 p-6">
                  {isDigital ? <Download size={28} className="text-dark-text" /> : <Package size={28} className="text-dark-text" />}
                  <span className="text-[11px] text-slate">No image</span>
                </div>
              )}
          </div>

          {/* Key info */}
          <div className="flex-1 px-6 py-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="text-[18px] font-bold text-charcoal leading-tight">{p.name}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <StatusBadge status={p.status} />
                    <span className="text-[11px] text-slate flex items-center gap-1">
                      {isDigital ? <Download size={11} /> : <Package size={11} />}
                      {typeLabel} Product
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[24px] font-bold text-brand-orange">{markAmount(v.price.toLocaleString(), store?.baseCurrency)}</p>
                  {v.compareAtPrice != null && (
                    <p className="text-[12px] text-slate line-through mt-0.5">{markAmount(v.compareAtPrice.toLocaleString(), store?.baseCurrency)}</p>
                  )}
                  {discountPct !== null && (
                    <span className="inline-block text-[11px] font-bold text-[#1e7a3c] bg-[#e3f4ea] px-2 py-0.5 rounded-[5px] mt-1">{discountPct}% OFF</span>
                  )}
                </div>
              </div>

              {p.description && (
                <p className="text-[12px] text-slate leading-[1.6] line-clamp-2">{p.description}</p>
              )}
            </div>

            {/* Quick stats row */}
            <div className="flex items-center gap-6 pt-4 mt-4 border-t border-bone">
              {!isDigital && (
                <div>
                  <p className="text-[10px] text-slate uppercase tracking-[0.06em] font-semibold">Stock</p>
                  <p className="text-[14px] font-bold text-charcoal mt-0.5">{v.stock} units</p>
                </div>
              )}
              <div>
                <p className="text-[10px] text-slate uppercase tracking-[0.06em] font-semibold">Marketplace</p>
                <p className="text-[14px] font-bold text-charcoal mt-0.5">{p.isListedOnSolvexo ? 'Listed' : 'Not listed'}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate uppercase tracking-[0.06em] font-semibold">Tags</p>
                <p className="text-[14px] font-bold text-charcoal mt-0.5">{(p.tags ?? []).length}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate uppercase tracking-[0.06em] font-semibold">Created</p>
                <p className="text-[14px] font-bold text-charcoal mt-0.5">{formatDate(p.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Content grid ── */}
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">

          {/* ── Left column ── */}
          <div className="flex flex-col gap-4">

            {/* Basic Info */}
            <Card title="Basic Information" icon={Package}>
              <InfoRow label="Product Name" value={<strong>{p.name}</strong>} />
              <InfoRow label="Product Type" value={
                <span className="flex items-center gap-1.5 justify-end">
                  {isDigital ? <Download size={12} className="text-brand-orange" /> : <Package size={12} className="text-brand-orange" />}
                  {typeLabel}{isPhysical ? ' Product' : ' Download'}
                </span>
              } />
              <InfoRow label="Category"    value={p.categoryId || '—'} />
              <InfoRow label="Sub-Category" value={p.subCategoryId || '—'} />
              {p.description && (
                <div className="py-3">
                  <p className="text-[11px] text-slate mb-1.5">Description</p>
                  <p className="text-[13px] text-charcoal leading-[1.7]">{p.description}</p>
                </div>
              )}
            </Card>

            {/* Pricing */}
            <Card title="Pricing" icon={Tag}>
              <InfoRow label="Selling Price" value={
                <span className="font-bold text-charcoal">{markAmount(v.price.toLocaleString(), store?.baseCurrency)}</span>
              } />
              <InfoRow label="Compare At Price" value={
                v.compareAtPrice != null
                  ? <span className="line-through text-slate">{markAmount(v.compareAtPrice.toLocaleString(), store?.baseCurrency)}</span>
                  : '—'
              } />
              {discountPct !== null && (
                <InfoRow label="Discount" value={
                  <span className="font-semibold text-[#1e7a3c]">{discountPct}% off</span>
                } />
              )}
            </Card>

            {/* Physical: Inventory */}
            {!isDigital && (
              <Card title="Inventory & Shipping" icon={Package}>
                <InfoRow label="SKU"             value={<code className="text-[11px] bg-bone px-[6px] py-[2px] rounded font-mono">{v.sku}</code>} />
                <InfoRow label="Stock"           value={`${v.stock} units`} />
                {(v.options ?? []).map(o => (
                  <InfoRow key={o.name} label={o.name} value={o.value} />
                ))}
                <InfoRow label="Shipping Weight" value={v.shippingWeight || '—'} />
                {(v.length != null || v.width != null || v.height != null) && (
                  <InfoRow label="Package Dimensions" value={[v.length, v.width, v.height].map(d => d ?? '—').join(' × ') + ' cm'} />
                )}
              </Card>
            )}

            {/* Digital delivery */}
            {isDigital && p.digital && (
              <Card title="Digital Delivery" icon={Download}>
                {(p.digital.files ?? []).length > 0 ? (
                  <div className="py-3 border-b border-bone">
                    <p className="text-[11px] text-slate mb-2">Attached File</p>
                    {(p.digital.files ?? []).map((f, i) => (
                      <div key={i} className="flex items-center gap-2.5 bg-[#f5f4ef] border border-bone rounded-lg px-3 py-2.5">
                        <Download size={14} className="text-brand-orange shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-medium text-charcoal truncate">{f.name}</p>
                          <p className="text-[11px] text-slate mt-0.5">{f.mimeType} · {(f.size ?? 0) > 0 ? `${((f.size ?? 0) / 1024 / 1024).toFixed(2)} MB` : '—'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <InfoRow label="File" value="No file attached" />
                )}
                <InfoRow label="Download Limit" value={p.digital.downloadLimit === 'unlimited' ? 'Unlimited' : p.digital.downloadLimit} />
                <InfoRow label="Link Expiry"    value={p.digital.linkExpiryDays ? `${p.digital.linkExpiryDays} days` : 'No expiry'} />
                <InfoRow label="License"        value={<span className="capitalize">{p.digital.licenseType}</span>} />
                <InfoRow label="PDF Stamping"   value={
                  p.digital.pdfStampingEnabled
                    ? <span className="flex items-center gap-1 text-[#1e7a3c] justify-end"><CheckCircle size={13} /> Enabled</span>
                    : <span className="flex items-center gap-1 text-slate justify-end"><XCircle size={13} /> Disabled</span>
                } />
                {p.digital.buyerDeliveryMessage && (
                  <div className="py-3">
                    <p className="text-[11px] text-slate mb-1.5">Buyer Delivery Message</p>
                    <p className="text-[12px] text-charcoal leading-[1.6] italic bg-[#f5f4ef] px-3 py-2.5 rounded-lg border border-bone">
                      "{p.digital.buyerDeliveryMessage}"
                    </p>
                  </div>
                )}
              </Card>
            )}

            {/* Tags */}
            {(p.tags ?? []).length > 0 && (
              <Card title="Tags" icon={Tag}>
                <div className="flex flex-wrap gap-1.5 py-3">
                  {(p.tags ?? []).map((t, i) => (
                    <span key={i} className="bg-brand-pale-orange text-brand-orange border border-brand-orange/20 rounded-[6px] px-[10px] py-[4px] text-[12px] font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* ── Right sidebar ── */}
          <div className="flex flex-col gap-4">

            {/* Additional images */}
            {(p.images ?? []).length > 1 && (
              <div className="bg-white border border-bone rounded-[10px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-bone">
                  <p className="text-[12px] font-bold text-charcoal uppercase tracking-[0.06em]">Images</p>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(p.images ?? []).map((img, i) => (
                    <div key={i} className="aspect-square rounded-lg overflow-hidden bg-[#f5f4ef] border border-bone">
                      <img loading="lazy" decoding="async" src={img} alt={`${p.name} ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Settings */}
            <Card title="Settings" icon={Globe}>
              <InfoRow label="Marketplace" value={
                p.isListedOnSolvexo
                  ? <span className="flex items-center gap-1 text-[#1e7a3c] justify-end"><CheckCircle size={13} /> Listed</span>
                  : <span className="flex items-center gap-1 text-slate justify-end"><XCircle size={13} /> Not listed</span>
              } />
              {!isDigital && <InfoRow label="SKU" value={<code className="text-[11px] bg-bone px-[6px] py-[2px] rounded font-mono">{v.sku}</code>} />}
            </Card>

            {/* Timeline */}
            <Card title="Timeline" icon={Calendar}>
              <InfoRow label="Created"      value={formatDate(p.createdAt)} />
              <InfoRow label="Last Updated" value={formatDate(p.updatedAt)} />
            </Card>

            {/* Product ID */}
            <Card title="Product ID" icon={Hash}>
              <div className="py-3">
                <p className="text-[11px] text-slate font-mono break-all leading-[1.6]">{p._id}</p>
              </div>
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
}
