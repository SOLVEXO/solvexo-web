import { inStoreZone, toStoreInput, fromStoreInput } from '@/utils/storeTimeZone';
import { useState, type ReactNode } from 'react';
import { SupplierField } from './SupplierField';
import { ProductSpecsEditor } from './ProductSpecsEditor';
import { saveProductSpecs } from './productSpecs';
import { ProductRichEditor, ProductTabsEditor, type ProductTabInput } from './ProductContentFields';
import { ProductSizeChartEditor } from './ProductSizeChartEditor';
import type { SizeChart } from '@/api/services/product';
import { Link, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Package, Download, Loader2, CalendarClock } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { useStoreDocumentTitle } from '@/hooks/store/useStoreDocumentTitle';
import { apiCreatePhysicalProduct, apiCreateDigitalProduct, EDUCATION_LEVELS, type EducationLevel, type VariantInput } from '@/api/services/product';
import { addCachedProduct } from './_cache';
import { invalidateMyStoresCache } from '@/hooks/store/useMyStores';
import { SubcategoryField } from './SubcategoryField';
import { can } from '@/hooks/auth/useCan';
import { ProductCollectionsField } from './ProductCollectionsField';
import { apiSetProductCollections } from '@/api/services/collections';
import { useToast } from '@/contexts/ToastContext';
import { CustomLevelInput } from './CustomLevelInput';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import { ImageUpload, DateTimePickerModal } from '@/components/comman/ui';
import { ImageAltFields, altsPayload } from './ImageAltFields';
import { TicketFields, ticketPayload, type SeatSectionForm } from './TicketFields';
import { DigitalBundleFields } from './DigitalBundleFields';
import { DigitalFilesEditor, DigitalDeliveryFields, DigitalLinksEditor, LicenseKeyFields } from './DigitalFilesEditor';
import { DigitalPreviewFields } from './DigitalPreviewFields';
import { filesPayload, linksPayload, type AccessLinkRow, type DigitalFileRow } from './digitalFiles';
import { KeyStockFields } from './KeyStockFields';
import { GiftCardProductField } from './GiftCardProductField';
import { PayWhatYouWantFields } from './PayWhatYouWantFields';
import { QuantityTiersEditor, tierRowsPayload, type TierRow } from './QuantityTiersEditor';
import { Modal } from '@/components/comman/ui/Modal';
import { currencySymbol as symbolForCurrency } from '@/utils/currency';
import { VariantOptionsEditor, VariantTableEditor } from './VariantMatrixEditor';
import { photoLabels, tagText } from './variantPhotos';
import { MAX_VARIANT_COMBINATIONS, pruneSwatches, type OptionSwatch, type OptionType, type VariantRow } from './variantMatrix';

type ProductType   = 'physical' | 'digital' | 'educational';
type ProductStatus = 'draft' | 'active' | 'scheduled';
type LicenseType   = 'personal' | 'single_classroom' | 'school' | 'commercial';

import { PackageDimensionsFields } from './PackageDimensionsFields';
import { CustomsInformationFields } from './CustomsInformationFields';
import { customsPayload } from './customsInfo';
import { ShippingProfileField } from './ShippingProfileField';
import { MembersOnlyField } from './MembersOnlyField';
import { SellingOptionsField, initSellingOptions, sellingOptionsPayload } from './SellingOptionsField';
import { ProductVideoField } from './ProductVideoField';
import { dimensionPayload } from './packageDimensions';
const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white placeholder:text-[#b5b3ac] outline-none';
const ta  = `${inp} resize-y min-h-[100px]`;

function L({ children, req }: { children: ReactNode; req?: boolean }) {
  return (
    <label className="text-[12px] font-semibold text-graphite block mb-1.5">
      {children}{req && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}
function F({ label, req, error, children }: { label: string; req?: boolean; error?: string; children: ReactNode }) {
  return <div><L req={req}>{label}</L>{children}{error && <p className="text-[11.5px] text-error mt-1">{error}</p>}</div>;
}
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-white border border-bone rounded-[10px] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-bone">
        <p className="text-[13px] font-bold text-charcoal">{title}</p>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  );
}
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!checked)}
      className="w-10 h-[22px] rounded-[11px] border-none cursor-pointer p-0 relative shrink-0 transition-colors duration-[180ms]"
      style={{ background: checked ? '#D97757' : '#D1D5DB' }}>
      <span className="absolute top-[3px] w-4 h-4 rounded-full bg-white border border-charcoal/10 transition-[left] duration-[180ms]"
        style={{ left: checked ? 21 : 3 }} />
    </button>
  );
}
function TagInput({ tags, input, onInput, onAdd, onRemove }: {
  tags: string[]; input: string;
  onInput: (v: string) => void; onAdd: () => void; onRemove: (i: number) => void;
}) {
  return (
    <div className="border border-bone rounded-lg px-[10px] py-[7px] flex flex-wrap gap-[6px] bg-white min-h-[42px]">
      {tags.map((t, i) => (
        <span key={i} className="bg-brand-pale-orange text-brand-orange border border-brand-orange/20 rounded-[6px] px-2 py-[2px] text-[12px] font-medium flex items-center gap-1">
          {t}
          <button type="button" onClick={() => onRemove(i)} className="bg-transparent border-none cursor-pointer p-0 text-brand-orange/50 text-[14px] leading-none hover:text-brand-orange">×</button>
        </span>
      ))}
      <input value={input} onChange={e => onInput(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); onAdd(); } }}
        placeholder={tags.length === 0 ? 'Type a tag and press Enter…' : ''}
        className="border-none outline-none text-[12px] flex-[1_1_80px] min-w-[80px] bg-transparent text-charcoal placeholder:text-[#b5b3ac]"
      />
    </div>
  );
}

const initPhys = {
  name: '', description: '', shortDescription: '', tabs: [] as ProductTabInput[], sizeChart: null as SizeChart | null, price: '', compareAtPrice: '',
  stock: '', sku: '', barcode: '', shippingWeight: '', length: '', width: '', height: '', countryOfOrigin: '', hsCode: '', customsDescription: '', taxable: 'yes', categoryId: '', subCategoryId: '',
  status: 'active' as ProductStatus, isListedOnSolvexo: false,
  scheduledAt: '', tagInput: '', tags: [] as string[], images: [] as string[], imageAlts: {} as Record<string, string>,
  videoUrl: '', videoFirst: false, moreVideos: [] as string[],
  shippingProfileId: '',
  supplierId: '',
  selling: initSellingOptions,
  // Non-empty optionTypes switches the Pricing/Inventory cards over to the
  // real variant matrix (VariantMatrixEditor) — see the "Variants" card
  // below. Empty (the common case: most products don't need variants) keeps
  // the simple single Price/Stock/SKU fields above unchanged.
  optionTypes: [] as OptionType[],
  variantRows: [] as VariantRow[],
  optionSwatches: [] as OptionSwatch[],
};
const initDig = {
  name: '', description: '', shortDescription: '', tabs: [] as ProductTabInput[], price: '', compareAtPrice: '', categoryId: '', subCategoryId: '',
  status: 'active' as ProductStatus, isListedOnSolvexo: false,
  scheduledAt: '', tagInput: '', tags: [] as string[], images: [] as string[], imageAlts: {} as Record<string, string>,
  videoUrl: '', videoFirst: false, moreVideos: [] as string[],
  files: [] as DigitalFileRow[],
  links: [] as AccessLinkRow[],
  giftCard: false,
  keyStock: false,
  pwywEnabled: false, pwywMin: '',
  offers: [] as TierRow[],
  licenseEnabled: false, licenseLimit: '1',
  downloadLimit: 'unlimited', linkExpiryDays: '', copiesLimit: '', bundleProductIds: [] as string[], ticketEnabled: false, ticketStartsAt: '', ticketVenue: '', ticketSeats: [] as SeatSectionForm[],
  pdfStampingEnabled: false, licenseType: 'personal' as LicenseType,
  buyerDeliveryMessage: '', educationLevel: '' as EducationLevel | '', customLevel: '',
  previewEnabled: false,
  previewFileUrl: '',
  multiLicense: false,
  previewPages: '',
  previewWatermark: '',
};
type PhysForm = typeof initPhys;
type DigForm  = typeof initDig;

export default function StoreAddProduct() {
  useStoreDocumentTitle('Add Product');
  const navigate           = useNavigate();
  const { storeId, store } = useStoreWorkspace();
  // Every price on this form is in the STORE's own currency (locked at
  // onboarding, see OnboardingPage's currency selector) — never assume PKR.
  // Uses the shared currencySymbol() util (supports every SupportedCurrency,
  // not just a PKR/USD ternary that mislabeled any other currency as "Rs").
  const currencySymbol = symbolForCurrency(store?.baseCurrency);

  const supportsPhysical    = !store || (store.productTypes ?? []).includes('physical_products');
  const supportsDigital     = !store || (store.productTypes ?? []).includes('digital_downloads');

  const { tree: categoryTree, loading: catLoading, refetch: refetchCats } = useStoreCategoryTree(storeId);

  const [pType,             setPType]             = useState<ProductType>('physical');
  const [saving,            setSaving]            = useState(false);
  const toast = useToast();
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [specValues, setSpecValues] = useState<Record<string, string>>({});
  const [error,             setError]             = useState('');
  const [nameError,         setNameError]         = useState('');
  const [requiresPlan, setRequiresPlan] = useState('');
  const [phys,              setPhys]              = useState<PhysForm>(initPhys);
  const [dig,               setDig]               = useState<DigForm>(initDig);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  // The real option/value editor + generated price-per-variant table needs
  // real width to be usable (a data table with 7 columns) — cramming it into
  // the same narrow single-column card every other field lives in truncated
  // its own headers/inputs and was confirmed confusing. A wide `Modal`
  // (`Manage Variants`, below) gives it a real page's worth of room; this
  // card is just a compact summary + entry point into it. Inside the modal,
  // building options and then setting price/stock per row are two genuinely
  // different tasks, so they're presented as a 2-step wizard (same
  // progress-header pattern as the admin Create Plan wizard) instead of one
  // long scroll — a seller adding "Size: S/M/L, Color: Red/Blue" no longer
  // has to scroll past a half-built option list to find the price table.
  const VARIANT_STEPS = ['Options', 'Price & Stock'] as const;
  const [variantsModalOpen, setVariantsModalOpen] = useState(false);
  const [variantStep, setVariantStep] = useState(1);
  const openVariantsModal = () => { setVariantStep(1); setVariantsModalOpen(true); };

  const sp = <K extends keyof PhysForm>(k: K, v: PhysForm[K]) => setPhys(f => ({ ...f, [k]: v }));
  const sd = <K extends keyof DigForm> (k: K, v: DigForm[K])  => setDig(f  => ({ ...f, [k]: v }));

  const cur = pType === 'physical' ? phys : dig;

  const addPhysTag = () => { const v = phys.tagInput.replace(',', '').trim(); if (v && !phys.tags.includes(v)) sp('tags', [...phys.tags, v]); sp('tagInput', ''); };
  const addDigTag  = () => { const v = dig.tagInput.replace(',', '').trim();  if (v && !dig.tags.includes(v))  sd('tags', [...dig.tags, v]);  sd('tagInput', '');  };

  const discountPct = (() => {
    const p = Number(cur.price), c = Number(cur.compareAtPrice);
    return p > 0 && c > p ? Math.round((1 - p / c) * 100) : null;
  })();

  const hasVariants = pType === 'physical' && phys.optionTypes.length > 0;

  const handleSubmit = async (statusOverride?: ProductStatus) => {
    setError('');
    setNameError('');
    if (pType === 'physical' && !phys.name) { setNameError('Product name is required.'); return; }
    if (pType !== 'physical' && !dig.name) { setNameError('Product name is required.'); return; }
    if (pType === 'physical' && !hasVariants && (!phys.price || !phys.stock)) { setError('Price and stock are required.'); return; }
    if (hasVariants) {
      if (phys.variantRows.length === 0) { setError('Add at least one value to your variant options, or remove them to use a single price/stock instead.'); return; }
      if (phys.variantRows.length > MAX_VARIANT_COMBINATIONS) { setError(`Too many variants (${phys.variantRows.length}) — Solvexo supports up to ${MAX_VARIANT_COMBINATIONS} per product.`); return; }
      const incomplete = phys.variantRows.find(r => !r.price || (!r.unlimitedStock && !r.stock));
      if (incomplete) { setError(`Set a price and stock for the "${incomplete.options.map(o => o.value).join(' / ')}" variant.`); return; }
    }
    if (pType !== 'physical' && dig.pwywEnabled && !(Number(dig.pwywMin) >= 1)) { setError('Name-your-price needs a minimum price of at least 1.'); return; }
    if (pType !== 'physical' && !dig.price)                                  { setError('Price is required.'); return; }
    if (pType === 'educational' && !dig.educationLevel)                      { setError('Education level is required for educational resources.'); return; }
    if (pType === 'educational' && dig.educationLevel === 'other' && !dig.customLevel.trim()) { setError('Please describe the custom education level.'); return; }
    setSaving(true);
    try {
      // "Publish Listing" publishes (or keeps a chosen schedule); only "Save Draft" saves a draft.
      const chosen = pType === 'physical' ? phys.status : dig.status;
      const finalStatus = statusOverride ?? (chosen === 'scheduled' ? 'scheduled' : 'active');
      let newProductId = '';
      if (pType === 'physical') {
        const variants: VariantInput[] = hasVariants
          ? phys.variantRows.map(r => ({
              price: Number(r.price),
              compareAtPrice: r.compareAtPrice ? Number(r.compareAtPrice) : null,
              options: r.options,
              stock: r.unlimitedStock ? 0 : Number(r.stock),
              unlimitedStock: r.unlimitedStock,
              shippingWeight: phys.shippingWeight,
              length: dimensionPayload(phys.length),
              width: dimensionPayload(phys.width),
              height: dimensionPayload(phys.height),
              ...customsPayload(phys),
              sku: r.sku.trim() || undefined,
              barcode: r.barcode.trim() || undefined,
              images: r.images, videoUrl: r.video.trim(),
            }))
          : [{
              price: Number(phys.price),
              compareAtPrice: phys.compareAtPrice ? Number(phys.compareAtPrice) : null,
              options: [],
              stock: Number(phys.stock),
              shippingWeight: phys.shippingWeight,
              length: dimensionPayload(phys.length),
              width: dimensionPayload(phys.width),
              height: dimensionPayload(phys.height),
              ...customsPayload(phys),
              sku: phys.sku.trim() || undefined,
              barcode: phys.barcode.trim() || undefined,
            }];
        const res = await apiCreatePhysicalProduct({
          storeId, name: phys.name, description: phys.description, shortDescription: phys.shortDescription, tabs: phys.tabs, sizeChart: phys.sizeChart, optionSwatches: pruneSwatches(phys.optionTypes, phys.optionSwatches),
          categoryId: phys.categoryId || null,
          subCategoryId: phys.subCategoryId || null, images: phys.images, imageAlts: altsPayload(phys.images, phys.imageAlts), videoUrl: phys.videoUrl, videoFirst: phys.videoFirst, moreVideos: phys.moreVideos, tags: phys.tags,
          isListedOnSolvexo: phys.isListedOnSolvexo, status: finalStatus,
          scheduledAt: finalStatus === 'scheduled' ? phys.scheduledAt || null : null,
          shippingProfileId: phys.shippingProfileId || null,
          supplierId: phys.supplierId || null,
          ...sellingOptionsPayload(phys.selling),
          requiresPlan: requiresPlan || null,
          variants,
        });
        addCachedProduct(storeId, { product: res.data.product, variant: res.data.defaultVariant });
        newProductId = res.data.product._id;
      } else {
        const files = filesPayload(dig.files);
        const res = await apiCreateDigitalProduct({
          storeId, name: dig.name, description: dig.description, shortDescription: dig.shortDescription, tabs: dig.tabs,
          productType: pType === 'educational' ? 'educational' : 'digital',
          categoryId: dig.categoryId || null,
          subCategoryId: dig.subCategoryId || null, images: dig.images, imageAlts: altsPayload(dig.images, dig.imageAlts), videoUrl: dig.videoUrl, videoFirst: dig.videoFirst, moreVideos: dig.moreVideos, tags: dig.tags,
          educationLevel: pType === 'educational' ? (dig.educationLevel || null) : null,
          customLevel: pType === 'educational' && dig.educationLevel === 'other' ? dig.customLevel : null,
          isListedOnSolvexo: dig.isListedOnSolvexo, status: finalStatus,
          scheduledAt: finalStatus === 'scheduled' ? dig.scheduledAt || null : null,
          price: Number(dig.price), compareAtPrice: dig.compareAtPrice ? Number(dig.compareAtPrice) : null,
          payWhatYouWant: { enabled: dig.pwywEnabled, minPrice: dig.pwywEnabled ? Number(dig.pwywMin) || 0 : 0 },
          requiresPlan: requiresPlan || null,
          quantityOffers: dig.pwywEnabled ? [] : tierRowsPayload(dig.offers),
          digital: { files, accessLinks: linksPayload(dig.links), giftCard: { enabled: dig.giftCard }, keyStock: { enabled: dig.keyStock }, licenseKeys: { enabled: dig.licenseEnabled, activationLimit: Math.max(1, Number(dig.licenseLimit) || 1) }, downloadLimit: dig.downloadLimit, linkExpiryDays: dig.linkExpiryDays ? Number(dig.linkExpiryDays) : null, copiesLimit: dig.copiesLimit ? Number(dig.copiesLimit) : null, bundleProductIds: dig.bundleProductIds, ticket: ticketPayload({ enabled: dig.ticketEnabled, startsAt: dig.ticketStartsAt, venue: dig.ticketVenue, seats: dig.ticketSeats }), pdfStampingEnabled: dig.pdfStampingEnabled, multiLicense: dig.multiLicense, licenseType: dig.licenseType, buyerDeliveryMessage: dig.buyerDeliveryMessage, preview: { enabled: dig.previewEnabled, sourceFileUrl: dig.previewFileUrl || undefined, pageCount: dig.previewPages ? Number(dig.previewPages) : null, watermarkText: dig.previewWatermark } },
        });
        addCachedProduct(storeId, { product: res.data.product, variant: res.data.defaultVariant });
        newProductId = res.data.product._id;
      }
      if (newProductId && collectionIds.length > 0) {
        try { await apiSetProductCollections(storeId, newProductId, collectionIds); }
        catch { toast.error('The product was saved, but it could not be added to the chosen collections. Open it to retry.'); }
      }
      if (newProductId && !(await saveProductSpecs(storeId, newProductId, specValues))) {
        toast.error('The product was saved, but its specifications could not be saved. Open the product to add them again.');
      }
      invalidateMyStoresCache();
      navigate(`/store/${storeId}/products`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-cream min-h-dvh">

      {/* ── Header ── */}
      <div className="px-7 max-sm:px-4 py-5 bg-white border-b border-bone flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-charcoal leading-tight">Add New Product</h1>
          <p className="text-[12px] text-slate mt-0.5">Fill in product details to create your listing.</p>
        </div>
        <div className="flex items-center gap-3 max-sm:hidden">
          {error && <p className="text-[12px] text-red-500 font-medium">{error}</p>}
          <button onClick={() => handleSubmit('draft')} disabled={saving}
            className="px-4 py-[9px] rounded-[9px] text-[13px] font-semibold text-slate bg-white border border-bone cursor-pointer hover:bg-cream transition-colors">
            Save Draft
          </button>
          <button onClick={() => handleSubmit()} disabled={saving}
            className="flex items-center gap-1.5 border-none rounded-[9px] px-5 py-[9px] text-[13px] font-semibold"
            style={{ background: saving ? '#E8E6DC' : '#D97757', color: saving ? '#8C8A82' : '#fff', cursor: saving ? 'not-allowed' : 'pointer' }}>
            {saving ? <><Loader2 size={13} className="animate-spin" />Saving…</> : 'Publish Listing'}
          </button>
        </div>
      </div>

      {/* ── 2-column body ── */}
      <div className="px-4 sm:px-7 py-6 max-sm:pb-[calc(96px+env(safe-area-inset-bottom))] grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_296px] gap-5 items-start">

        {/* Left column */}
        <div className="flex flex-col gap-5">

          {/* Product Type */}
          <Card title="Product Type">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                { t: 'physical'    as const, Icon: Package,       label: 'Physical Product',    desc: 'Shipped to the customer',      enabled: supportsPhysical    },
                { t: 'digital'     as const, Icon: Download,      label: 'Digital Download',     desc: 'Instant downloadable file',    enabled: supportsDigital     },
              ]).map(({ t, Icon: TIcon, label, desc, enabled }) => {
                const sel = pType === t;
                return (
                  <button key={t} type="button"
                    onClick={() => enabled && setPType(t)} disabled={!enabled}
                    className="flex flex-col items-center gap-2 py-5 rounded-[10px] text-center transition-all duration-150"
                    style={{ cursor: enabled ? 'pointer' : 'not-allowed', border: `2px solid ${sel ? '#D97757' : '#E8E6DC'}`, background: sel ? '#FBECE4' : '#FAFAF8', opacity: enabled ? 1 : 0.5 }}>
                    <div className="w-10 h-10 rounded-[10px] flex items-center justify-center" style={{ background: sel ? '#fff' : '#F0EEE8' }}>
                      <TIcon size={20} style={{ color: sel ? '#D97757' : '#8C8A82' }} />
                    </div>
                    <p className="text-[13px] font-semibold" style={{ color: sel ? '#D97757' : '#141413' }}>{label}</p>
                    <p className="text-[11px] text-slate">{enabled ? desc : 'Turn on in Settings → Product Types'}</p>
                  </button>
                );
              })}
            </div>
            {!(supportsPhysical && supportsDigital) && (
              <p className="text-[11.5px] text-slate mt-3">
                Greyed-out types are switched off for this store.{' '}
                <Link to={`/store/${storeId}/settings/product-types`} className="text-brand-orange font-semibold hover:underline">Manage product types</Link>
              </p>
            )}
          </Card>

          {/* Basic Information */}
          <Card title="Basic Information">
            <div className="flex flex-col gap-4">
              <F label="Product Title" req error={nameError}>
                <input value={cur.name}
                  onChange={e => { if (nameError && e.target.value.trim()) setNameError(''); pType === 'physical' ? sp('name', e.target.value) : sd('name', e.target.value); }}
                  placeholder={pType === 'physical' ? 'e.g. Premium Cotton T-Shirt' : 'e.g. Complete Web Design Course'}
                  className={clsx(inp, nameError && 'border-error')} />
              </F>
              <F label="Short description">
                <textarea value={cur.shortDescription} maxLength={500} rows={2}
                  onChange={e => pType === 'physical' ? sp('shortDescription', e.target.value) : sd('shortDescription', e.target.value)}
                  placeholder="One or two lines shown under the price"
                  className={ta} />
              </F>
              <F label="Description">
                <ProductRichEditor label="Description" value={cur.description} onChange={v => pType === 'physical' ? sp('description', v) : sd('description', v)}
                  placeholder="Describe your product — what it includes, who it's for, and what makes it special…" />
              </F>
              <F label="Extra tabs">
                <ProductTabsEditor tabs={cur.tabs} onChange={v => pType === 'physical' ? sp('tabs', v) : sd('tabs', v)} />
              </F>
              {pType === 'physical' && (
                <F label="Size chart">
                  <ProductSizeChartEditor value={phys.sizeChart} onChange={v => sp('sizeChart', v)} />
                </F>
              )}
            </div>
          </Card>

          <ProductSpecsEditor storeId={storeId} onValuesChange={setSpecValues} categoryIds={[cur.categoryId, cur.subCategoryId]} />

          {/* Category */}
          <Card title="Category">
            <SubcategoryField
              storeId={storeId}
              tree={categoryTree}
              loading={catLoading}
              categoryId={cur.categoryId}
              subCategoryId={cur.subCategoryId}
              onCategoryChange={id => {
                if (pType === 'physical') { sp('categoryId', id); sp('subCategoryId', ''); }
                else { sd('categoryId', id); sd('subCategoryId', ''); }
              }}
              onSubCategoryChange={id => pType === 'physical' ? sp('subCategoryId', id) : sd('subCategoryId', id)}
              refetch={refetchCats}
            />
          </Card>

          {/* Collections (a product can be in many; Category above stays one) */}
          {can('collections.manage') && (
            <Card title="Collections">
              <ProductCollectionsField storeId={storeId} value={collectionIds} onChange={setCollectionIds} />
            </Card>
          )}

          {/* Product Images */}
          <Card title="Product Images">
            <p className="text-[12px] text-slate mb-3">Upload up to 250 images (JPG, PNG or WebP, max 20 MB each) — select several at once. First image is the cover shown to buyers; drag images to reorder. Photos for one colour? Upload them inside Variants: tap Add photos on that colour. Shared photos (box, size chart) stay here.</p>
            <ImageUpload
              value={cur.images}
              onChange={urls => pType === 'physical' ? sp('images', urls) : sd('images', urls)}
              maxFiles={250}
              showCover={!(cur.videoUrl && cur.videoFirst)}
              storeId={storeId}
              tags={pType === 'physical' ? Object.fromEntries(Object.entries(photoLabels(phys.variantRows)).map(([u, l]) => [u, tagText(l)])) : undefined}
            />
            <ImageAltFields images={cur.images} alts={cur.imageAlts} onChange={a => pType === 'physical' ? sp('imageAlts', a) : sd('imageAlts', a)} productName={cur.name} />
            <ProductVideoField
              value={{ videoUrl: cur.videoUrl, videoFirst: cur.videoFirst, moreVideos: cur.moreVideos }}
              onChange={v => {
                if (pType === 'physical') { sp('videoUrl', v.videoUrl); sp('videoFirst', v.videoFirst); sp('moreVideos', v.moreVideos ?? []); }
                else { sd('videoUrl', v.videoUrl); sd('videoFirst', v.videoFirst); sd('moreVideos', v.moreVideos ?? []); }
              }}
            />
          </Card>

          {/* Digital/Educational: File Upload */}
          {(pType === 'digital' || pType === 'educational') && !dig.giftCard && (
            <Card title={pType === 'educational' ? 'Resource Files' : 'Digital Files'}>
              <p className="text-[12px] text-slate mb-3">Upload the files buyers will receive after purchase. Add labels and versions, and reorder them.</p>
              <DigitalFilesEditor value={dig.files} onChange={v => sd('files', v)} />
              <div className="mt-4 pt-4 border-t border-bone">
                <p className="text-[12.5px] font-medium mb-1">Access links (optional)</p>
                <p className="text-[12px] text-slate mb-2">Private links buyers see after paying: a community, Discord / WhatsApp / Telegram invite, Notion page or video page. Only https links.</p>
                <DigitalLinksEditor value={dig.links} onChange={v => sd('links', v)} />
              </div>
            </Card>
          )}

          {/* Educational: Education Level (controlled Tier-1 + optional Tier-2 custom label) */}
          {pType === 'educational' && (
            <Card title="Education Level">
              <div className="flex flex-col gap-4">
                <F label="Education Level" req>
                  <div className="flex gap-2 flex-wrap">
                    {EDUCATION_LEVELS.map(l => {
                      const sel = dig.educationLevel === l.value;
                      return (
                        <button key={l.value} type="button" onClick={() => sd('educationLevel', l.value)}
                          className="px-3 py-[7px] rounded-full cursor-pointer text-[12px] font-medium transition-all duration-150"
                          style={{ border: `1.5px solid ${sel ? '#D97757' : '#E8E6DC'}`, background: sel ? '#FBECE4' : '#fff', color: sel ? '#D97757' : '#8C8A82' }}>
                          {l.label}
                        </button>
                      );
                    })}
                  </div>
                </F>
                {dig.educationLevel === 'other' && (
                  <F label="Custom Education Level" req>
                    <CustomLevelInput value={dig.customLevel} onChange={v => sd('customLevel', v)} />
                  </F>
                )}
              </div>
            </Card>
          )}

          {/* Digital/Educational: Delivery Settings */}
          {(pType === 'digital' || pType === 'educational') && (
            <Card title="Delivery Settings">
              <div className="flex flex-col gap-4">
                <GiftCardProductField enabled={dig.giftCard} onEnabled={v => sd('giftCard', v)} />
                {/* A gift card needs none of the delivery options below: it is only a code. */}
                {!dig.giftCard && (<>
                <DigitalDeliveryFields downloadLimit={dig.downloadLimit} linkExpiryDays={dig.linkExpiryDays} onLimit={v => sd('downloadLimit', v)} onExpiry={v => sd('linkExpiryDays', v)} copiesLimit={dig.copiesLimit} onCopies={v => sd('copiesLimit', v)} />
                <LicenseKeyFields enabled={dig.licenseEnabled} limit={dig.licenseLimit} onEnabled={v => sd('licenseEnabled', v)} onLimit={v => sd('licenseLimit', v)} />
                <PayWhatYouWantFields enabled={dig.pwywEnabled} min={dig.pwywMin} onEnabled={v => sd('pwywEnabled', v)} onMin={v => sd('pwywMin', v)} />
                {!dig.pwywEnabled && (
                  <div className="space-y-2">
                    <p className="text-[13px] font-semibold text-charcoal">Quantity offers</p>
                    <p className="text-[12px] text-ash">Discount when buyers take more, e.g. 2 copies = 5% off.</p>
                    <QuantityTiersEditor rows={dig.offers} onChange={v => sd('offers', v)} />
                  </div>
                )}
                <KeyStockFields enabled={dig.keyStock} onEnabled={v => sd('keyStock', v)} storeId={storeId} />
                <DigitalBundleFields storeId={storeId} value={dig.bundleProductIds} onChange={v => sd('bundleProductIds', v)} />
                <TicketFields value={{ enabled: dig.ticketEnabled, startsAt: dig.ticketStartsAt, venue: dig.ticketVenue, seats: dig.ticketSeats }} onChange={t => { sd('ticketEnabled', t.enabled); sd('ticketStartsAt', t.startsAt); sd('ticketVenue', t.venue); sd('ticketSeats', t.seats); }} />
                <F label="License Type">
                  <div className="flex gap-2 mt-0.5 flex-wrap">
                    {(pType === 'educational'
                      ? (['personal', 'single_classroom', 'school', 'commercial'] as const)
                      : (['personal', 'commercial'] as const)
                    ).map(l => {
                      const sel = dig.licenseType === l;
                      return (
                        <button key={l} type="button" onClick={() => sd('licenseType', l)}
                          className="flex-1 py-2 rounded-lg cursor-pointer text-[12px] font-semibold capitalize transition-all duration-150"
                          style={{ border: `1.5px solid ${sel ? '#D97757' : '#E8E6DC'}`, background: sel ? '#FBECE4' : '#fff', color: sel ? '#D97757' : '#8C8A82' }}>
                          {l.replace('_', ' ')}
                        </button>
                      );
                    })}
                  </div>
                </F>
                <F label="Buyer Delivery Message">
                  <textarea value={dig.buyerDeliveryMessage} onChange={e => sd('buyerDeliveryMessage', e.target.value)}
                    placeholder="Thank you for your purchase! Here is your download link…" className={ta} />
                </F>
                <div className="flex items-center justify-between py-0.5">
                  <div>
                    <p className="text-[13px] font-semibold text-charcoal">PDF Stamping</p>
                    <p className="text-[11px] text-slate mt-0.5">Watermark PDFs with the buyer's name</p>
                  </div>
                  <Toggle checked={dig.pdfStampingEnabled} onChange={v => sd('pdfStampingEnabled', v)} />
                </div>
                <div className="flex items-center justify-between py-0.5">
                  <div>
                    <p className="text-[13px] font-semibold text-charcoal">Sell by the licence</p>
                    <p className="text-[11px] text-slate mt-0.5">Quantity = number of users (e.g. teachers). For a discount on more licences use Discounts → Quantity offers.</p>
                  </div>
                  <Toggle checked={dig.multiLicense} onChange={v => sd('multiLicense', v)} />
                </div>
                <div className="flex items-center justify-between py-0.5">
                  <div>
                    <p className="text-[13px] font-semibold text-charcoal">Buyer Preview</p>
                    <p className="text-[11px] text-slate mt-0.5">Let buyers see a watermarked/trimmed preview before purchase</p>
                  </div>
                  <Toggle checked={dig.previewEnabled} onChange={v => sd('previewEnabled', v)} />
                </div>
                {dig.previewEnabled && (
                  <DigitalPreviewFields files={dig.files} value={{ fileUrl: dig.previewFileUrl, pages: dig.previewPages, watermark: dig.previewWatermark }}
                    onChange={v => { sd('previewFileUrl', v.fileUrl); sd('previewPages', v.pages); sd('previewWatermark', v.watermark); }} />
                )}
                </>)}
              </div>
            </Card>
          )}

          {pType === 'physical' && <SellingOptionsField value={phys.selling} onChange={v => sp('selling', v)} />}

          {pType === 'physical' && (
            <ShippingProfileField storeId={storeId} value={phys.shippingProfileId} onChange={v => sp('shippingProfileId', v)} />
          )}

          {pType === 'physical' && <SupplierField storeId={storeId} value={phys.supplierId} onChange={v => sp('supplierId', v)} />}

          {/* Tags */}
          <Card title="Tags & SEO">
            <p className="text-[12px] text-slate mb-3">Help buyers discover your product through search and filters.</p>
            <TagInput
              tags={cur.tags} input={cur.tagInput}
              onInput={v => pType === 'physical' ? sp('tagInput', v) : sd('tagInput', v)}
              onAdd={pType === 'physical' ? addPhysTag : addDigTag}
              onRemove={i => pType === 'physical'
                ? sp('tags', phys.tags.filter((_, idx) => idx !== i))
                : sd('tags', dig.tags.filter((_, idx) => idx !== i))}
            />
            <p className="text-[11px] text-slate mt-2">Press Enter or comma to add a tag</p>
          </Card>
        </div>

        {/* ── Right sidebar ── */}
        <div className="flex flex-col gap-4">

          {/* Pricing — hidden once real variants exist, since each variant
              then has its own price/compare-at in the matrix below instead
              of one product-level price. */}
          {!hasVariants && (
            <Card title="Pricing">
              <div className="flex flex-col gap-3">
                <F label={`Price (${currencySymbol})`} req>
                  <input type="number" min="0" value={cur.price}
                    onChange={e => { if (Number(e.target.value) < 0) return; const v = e.target.value; pType === 'physical' ? sp('price', v) : sd('price', v); }}
                    placeholder="0.00" className={inp} />
                </F>
                <F label={`Compare-at Price (${currencySymbol})`}>
                  <input type="number" min="0" value={cur.compareAtPrice}
                    onChange={e => { if (Number(e.target.value) < 0) return; const v = e.target.value; pType === 'physical' ? sp('compareAtPrice', v) : sd('compareAtPrice', v); }}
                    placeholder="0.00" className={inp} />
                </F>
                {discountPct !== null && (
                  <div className="flex items-center gap-1.5 px-3 py-2 bg-[#e3f4ea] border border-[#b7e2c7] rounded-[7px]">
                    <span className="text-[12px] font-bold text-[#1e7a3c]">{discountPct}% OFF</span>
                    <span className="text-[11px] text-success">shown to buyers</span>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Inventory & Shipping (physical only) */}
          {pType === 'physical' && !hasVariants && (
            <Card title="Inventory & Shipping">
              <div className="flex flex-col gap-3">
                <F label="Stock Quantity" req>
                  <input type="number" min="0" value={phys.stock} onChange={e => { if (Number(e.target.value) < 0) return; sp('stock', e.target.value); }} placeholder="0" className={inp} />
                </F>
                <div className="grid grid-cols-2 gap-3">
                  <F label="SKU">
                    <input value={phys.sku} onChange={e => sp('sku', e.target.value)} placeholder="Auto-generated if left blank" className={inp} />
                  </F>
                  <F label="Barcode">
                    <input value={phys.barcode} onChange={e => sp('barcode', e.target.value)} placeholder="Optional" className={inp} />
                  </F>
                </div>
                <F label="Shipping Weight">
                  <input value={phys.shippingWeight} onChange={e => sp('shippingWeight', e.target.value)} placeholder="e.g. 0.5 kg" className={inp} />
                </F>
                <PackageDimensionsFields length={phys.length} width={phys.width} height={phys.height} onChange={(k, v) => sp(k, v)} />
                <CustomsInformationFields countryOfOrigin={phys.countryOfOrigin} hsCode={phys.hsCode} customsDescription={phys.customsDescription} taxable={phys.taxable} onChange={(k, v) => sp(k, v)} />
              </div>
            </Card>
          )}

          {/* Explains, rather than just silently omits, why Pricing/Inventory &
             Shipping aren't shown once variants exist — each variant row in
             the Variants card below now carries its own price/SKU/stock, so
             the single product-level fields would be redundant/misleading.
             Same convention every real platform (Shopify included) uses. */}
          {pType === 'physical' && hasVariants && (
            <div className="rounded-[10px] border border-bone bg-cream/40 px-4 py-3">
              <p className="text-[12px] text-charcoal leading-[1.6]">
                <strong>Pricing &amp; Inventory moved into Variants below.</strong> Since this product has variants (e.g. {phys.optionTypes.map(t => t.name).join(', ')}),
                each one gets its own price, SKU, and stock instead of one shared value for the whole product.
              </p>
            </div>
          )}

          {/* Variants — always available for physical products. Adding an
              option (Size, Color…) here is what switches Pricing/Inventory
              above into the per-variant matrix instead. The real editor
              (option/value builder + generated price/SKU/stock table) opens
              in a wide Modal (see below this card) instead of living inline
              — this card is just a compact summary + entry point. */}
          {pType === 'physical' && (
            <Card title="Variants">
              <div className="flex flex-col gap-3">
                {hasVariants ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {phys.optionTypes.map(t => (
                        <span key={t.name} className="bg-cream border border-bone rounded-[6px] px-2.5 py-1 text-[12px] text-charcoal">
                          <strong>{t.name}:</strong> {t.values.join(', ') || '—'}
                        </span>
                      ))}
                    </div>
                    <p className="text-[12px] text-slate">
                      {phys.variantRows.length} variant{phys.variantRows.length === 1 ? '' : 's'} generated — each has its own price, SKU, and stock.
                    </p>
                  </>
                ) : (
                  <p className="text-[12.5px] text-slate leading-[1.5]">
                    No variants yet. Add options like Size or Color if you sell multiple versions of this product — each combination gets its own price and stock. Leave this empty for a simple, single-price product.
                  </p>
                )}
                <button
                  type="button" onClick={openVariantsModal}
                  className="self-start px-3.5 py-2 rounded-lg border-none text-[12.5px] font-semibold cursor-pointer"
                  style={{ background: '#D97757', color: '#fff' }}
                >
                  {hasVariants ? 'Edit Variants' : '+ Add Variants'}
                </button>
              </div>
            </Card>
          )}

          {variantsModalOpen && (
            <Modal
              mobileSheet title="Manage Variants" width={1180} onClose={() => setVariantsModalOpen(false)}
              footer={
                <>
                  {variantStep > 1 && (
                    <button type="button" onClick={() => setVariantStep(1)}
                      className="px-4 py-2 rounded-lg border border-bone bg-white text-[13px] font-semibold cursor-pointer text-charcoal">
                      Back
                    </button>
                  )}
                  {variantStep < VARIANT_STEPS.length ? (
                    <button
                      type="button" onClick={() => setVariantStep(2)} disabled={phys.variantRows.length === 0}
                      className="px-4 py-2 rounded-lg border-none text-[13px] font-semibold cursor-pointer disabled:cursor-not-allowed"
                      style={{ background: phys.variantRows.length === 0 ? '#E8E6DC' : '#D97757', color: phys.variantRows.length === 0 ? '#A8A6A0' : '#fff' }}
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="button" onClick={() => setVariantsModalOpen(false)}
                      className="px-4 py-2 rounded-lg border-none text-[13px] font-semibold cursor-pointer"
                      style={{ background: '#D97757', color: '#fff' }}
                    >
                      Done
                    </button>
                  )}
                </>
              }
            >
              <div className="flex flex-col gap-4">
                {/* Progress header — same visual pattern as the admin Create
                   Plan wizard: numbered circles, orange = current, green
                   check = done. */}
                <div className="flex items-center gap-2">
                  {VARIANT_STEPS.map((label, i) => {
                    const n = i + 1;
                    const active = n === variantStep;
                    const done = n < variantStep;
                    return (
                      <div key={label} className={clsx('flex items-center gap-2', n < VARIANT_STEPS.length ? 'flex-1' : '')}>
                        <div className={clsx('flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap', active ? 'text-brand-orange' : done ? 'text-success' : 'text-slate')}>
                          <span className={clsx(
                            'size-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0',
                            active ? 'bg-brand-orange text-white' : done ? 'bg-success text-white' : 'bg-bone text-slate',
                          )}>
                            {done ? '✓' : n}
                          </span>
                          {label}
                        </div>
                        {n < VARIANT_STEPS.length && <div className={clsx('h-px flex-1', done ? 'bg-success' : 'bg-bone')} />}
                      </div>
                    );
                  })}
                </div>

                {variantStep === 1 && (
                  <VariantOptionsEditor
                    optionTypes={phys.optionTypes}
                    onOptionTypesChange={v => sp('optionTypes', v)}
                    rows={phys.variantRows}
                    onRowsChange={v => sp('variantRows', v)}
                    swatches={phys.optionSwatches}
                    onSwatchesChange={v => sp('optionSwatches', v)}
                  />
                )}
                {variantStep === 2 && (
                  <>
                    <VariantTableEditor
                      rows={phys.variantRows}
                      onRowsChange={v => sp('variantRows', v)}
                      currencySymbol={currencySymbol}
                      productImages={phys.images}
                      onProductImagesChange={v => sp('images', v)}
                      storeId={storeId}
                    />
                    {hasVariants && (
                      <>
                        <F label="Shipping Weight">
                          <input value={phys.shippingWeight} onChange={e => sp('shippingWeight', e.target.value)} placeholder="e.g. 0.5 kg — applies to every variant" className={inp} />
                        </F>
                        <PackageDimensionsFields length={phys.length} width={phys.width} height={phys.height} onChange={(k, v) => sp(k, v)} />
                        <CustomsInformationFields countryOfOrigin={phys.countryOfOrigin} hsCode={phys.hsCode} customsDescription={phys.customsDescription} taxable={phys.taxable} onChange={(k, v) => sp(k, v)} />
                      </>
                    )}
                  </>
                )}
              </div>
            </Modal>
          )}

          <Card title="Who can buy">
            <MembersOnlyField storeId={storeId} value={requiresPlan} onChange={setRequiresPlan} label="Who can buy this" hint="Everyone, or only members of one of your membership plans. Others can still see the product but cannot add it to the cart; they are told which plan to join." />
          </Card>

          {/* Listing Status */}
          <Card title="Listing Status">
            <div className="flex flex-col gap-4">
              <div>
                <L>Status</L>
                <div className="flex flex-col gap-1.5">
                  {([
                    { val: 'draft'     as const, label: 'Draft',     dotCls: 'bg-[#b5b3ac]',    selCls: 'bg-[#f5f4ef] border-[#b5b3ac]',    chkCls: 'bg-[#b5b3ac]'    },
                    { val: 'active'    as const, label: 'Active',    dotCls: 'bg-[#22c55e]',    selCls: 'bg-[#edfbf3] border-[#22c55e]',    chkCls: 'bg-[#22c55e]'    },
                    { val: 'scheduled' as const, label: 'Scheduled', dotCls: 'bg-brand-orange',  selCls: 'bg-brand-pale-orange border-brand-orange', chkCls: 'bg-brand-orange' },
                  ]).map(({ val, label, dotCls, selCls, chkCls }) => {
                    const sel = cur.status === val;
                    return (
                      <button key={val} type="button"
                        onClick={() => {
                          if (pType === 'physical') sp('status', val); else sd('status', val);
                          if (val === 'scheduled') setShowScheduleModal(true);
                        }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-[9px] border-[1.5px] cursor-pointer text-left transition-all duration-150 w-full ${sel ? selCls : 'bg-cream border-bone hover:border-[#c5c3bb]'}`}>
                        <span className={`w-[7px] h-[7px] rounded-full shrink-0 ${dotCls}`} />
                        <span className={`flex-1 text-[12px] font-semibold ${sel ? 'text-charcoal' : 'text-slate'}`}>{label}</span>
                        <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${sel ? `${chkCls} border-transparent` : 'border-[#d1d5db] bg-white'}`}>
                          {sel && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {cur.status === 'scheduled' && (
                <button type="button" onClick={() => setShowScheduleModal(true)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-bone bg-cream text-[12px] text-charcoal cursor-pointer hover:border-brand-orange/40 transition-colors w-full text-left">
                  <CalendarClock size={13} className="text-brand-orange shrink-0" />
                  <span className="truncate">
                    {cur.scheduledAt
                      ? new Date(cur.scheduledAt).toLocaleString('en-US', inStoreZone(cur.scheduledAt, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }))
                      : 'Set schedule date & time'}
                  </span>
                </button>
              )}
            </div>
          </Card>

          {/* Action buttons */}
          <div className="flex flex-col gap-2 max-sm:fixed max-sm:left-0 max-sm:right-0 max-sm:bottom-[calc(var(--store-tabbar-h,0px)+env(safe-area-inset-bottom))] max-sm:z-[999] max-sm:flex-row max-sm:items-center max-sm:bg-white max-sm:border-t max-sm:border-bone max-sm:px-4 max-sm:py-3 max-sm:shadow-[0_-6px_18px_rgba(20,15,10,0.10)]">
            <button onClick={() => handleSubmit()} disabled={saving}
              className="w-full max-sm:flex-[1.7] max-sm:min-h-11 py-[11px] rounded-[10px] text-[13px] font-bold border-none transition-all duration-150"
              style={{ background: saving ? '#E8E6DC' : '#D97757', color: saving ? '#8C8A82' : '#fff', cursor: saving ? 'not-allowed' : 'pointer' }}>
              {saving ? 'Saving…' : 'Publish Listing'}
            </button>
            <button onClick={() => handleSubmit('draft')} disabled={saving}
              className="w-full max-sm:flex-1 max-sm:min-h-11 py-[9px] rounded-[10px] text-[13px] font-semibold text-slate border-none bg-transparent cursor-pointer hover:text-charcoal transition-colors">
              Save as Draft
            </button>
          </div>

          {error && <p className="text-[12px] text-red-500 font-medium text-center">{error}</p>}
        </div>
      </div>

      {showScheduleModal && (
        <DateTimePickerModal
          value={toStoreInput(pType === 'physical' ? phys.scheduledAt : dig.scheduledAt)}
          onChange={typed => {
            const iso = fromStoreInput(typed);
            if (pType === 'physical') sp('scheduledAt', iso); else sd('scheduledAt', iso);
            setShowScheduleModal(false);
          }}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
    </div>
  );
}
