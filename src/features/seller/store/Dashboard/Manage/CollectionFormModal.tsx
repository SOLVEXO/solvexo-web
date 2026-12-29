import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';
import { ImageUpload, Select } from '@/components/comman/ui';
import { EntityPickerModal } from '@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { currencySymbol } from '@/utils/currency';
import { TemplateKeyPicker } from '@/features/seller/store/Dashboard/OnlineStore/customize/TemplateKeyPicker';
import { MetafieldsEditor } from '@/features/seller/store/Dashboard/OnlineStore/customize/MetafieldsEditor';
import { apiGetStoreInventory } from '@/api/services/product';
import { apiGetCategoryById } from '@/api/services/categories';
import {
  apiCreateCollection, apiUpdateCollection, apiUpdateCollectionProducts, COLLECTION_SORT_OPTIONS,
  type CollectionData, type CollectionSort,
} from '@/api/services/collections';
import { SEO_LIMITS } from '@/utils/seoLimits';

function slugify(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

/** Create/edit modal for a `Collection` — a named, curated product grouping
 *  (manual: hand-picked, ordered product list; automatic: a category/tag
 *  rule resolved fresh at read time). Manual product selection reuses
 *  `EntityPickerModal` (products mode); automatic's category rule reuses it
 *  too (categories mode, single-select). */
export function CollectionFormModal({ storeId, collection, onClose, onSaved }: {
  storeId: string;
  collection?: CollectionData | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { store } = useStoreWorkspace();
  const symbol = currencySymbol(store?.baseCurrency);
  const isEdit = !!collection;
  const [name, setName] = useState(collection?.name ?? '');
  const [description, setDescription] = useState(collection?.description ?? '');
  const [image, setImage] = useState(collection?.image ?? '');
  const [type, setType] = useState<'manual' | 'automatic'>(collection?.type ?? 'manual');
  const [status, setStatus] = useState<'active' | 'draft'>(collection?.status ?? 'active');
  const [productIds, setProductIds] = useState<string[]>(collection?.productIds ?? []);
  const [productLabels, setProductLabels] = useState<Record<string, string>>({});
  const [categoryId, setCategoryId] = useState<string | null>(collection?.rules?.categoryId ?? null);
  const [categoryLabel, setCategoryLabel] = useState<string>('');
  const [tags, setTags] = useState<string>((collection?.rules?.tags ?? []).join(', '));
  const [matchType, setMatchType] = useState<'all' | 'any'>(collection?.rules?.matchType ?? 'any');
  const [vendor, setVendor] = useState(collection?.rules?.vendor ?? '');
  const [productType, setProductType] = useState(collection?.rules?.productType ?? '');
  const [priceMin, setPriceMin] = useState(collection?.rules?.priceMin != null ? String(collection.rules.priceMin) : '');
  const [priceMax, setPriceMax] = useState(collection?.rules?.priceMax != null ? String(collection.rules.priceMax) : '');
  const [inStock, setInStock] = useState(collection?.rules?.inStock === true);
  const [templateKey, setTemplateKey] = useState(collection?.templateKey ?? 'default');
  const [titleContains, setTitleContains] = useState(collection?.rules?.titleContains ?? '');
  const [defaultSort, setDefaultSort] = useState<CollectionSort>(collection?.defaultSort ?? 'manual');
  const [metaTitle, setMetaTitle] = useState(collection?.seo?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(collection?.seo?.metaDescription ?? '');

  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Resolves id → name for the chip list — covers both an existing manual
  // collection's already-saved `productIds` and anything the picker adds
  // afterward, in one fetch (same "no dedicated fetch-by-ids endpoint"
  // precedent used elsewhere in this builder).
  useEffect(() => {
    if (type !== 'manual') return;
    apiGetStoreInventory(storeId, 1, 200)
      .then(res => {
        const map: Record<string, string> = {};
        res.data.products.forEach(p => { map[p.productId] = p.name; });
        setProductLabels(prev => ({ ...map, ...prev }));
      })
      .catch(() => {});
  }, [storeId, type]);

  useEffect(() => {
    if (!categoryId) { setCategoryLabel(''); return; }
    apiGetCategoryById(categoryId).then(res => setCategoryLabel(res.data.category.name)).catch(() => {});
  }, [categoryId]);

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required.'); return; }
    const bound = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v)));
    if (type === 'automatic' && bound(priceMin) != null && bound(priceMax) != null && bound(priceMin)! > bound(priceMax)!) { setError('The lowest price is above the highest price.'); return; }
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        // null (not undefined) so an emptied description / removed image really is cleared when editing
        description: description.trim() || (isEdit ? null : undefined),
        image: image || (isEdit ? null : undefined),
        defaultSort,
        seo: { metaTitle: metaTitle.trim() || null, metaDescription: metaDescription.trim() || null },
        type,
        productIds: type === 'manual' ? productIds : undefined,
        rules: type === 'automatic' ? {
          categoryId: categoryId ?? undefined,
          tags: tags.split(',').map(t => t.trim()).filter(Boolean),
          matchType,
          titleContains: titleContains.trim() || null,
          vendor: vendor.trim() || null,
          productType: productType.trim() || null,
          priceMin: bound(priceMin),
          priceMax: bound(priceMax),
          inStock,
        } : undefined,
        status,
      };
      let saved: CollectionData;
      if (isEdit) {
        const res = await apiUpdateCollection(storeId, collection!._id, { ...payload, templateKey });
        saved = res.data;
        if (type === 'manual') {
          const prodRes = await apiUpdateCollectionProducts(storeId, saved._id, productIds);
          saved = prodRes.data;
        }
      } else {
        const res = await apiCreateCollection(storeId, payload);
        saved = res.data;
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save collection.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        title={isEdit ? 'Edit Collection' : 'New Collection'}
        width={560}
        onClose={onClose}
        mobileSheet
        footer={
          <>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} loading={saving}>{isEdit ? 'Save Changes' : 'Create Collection'}</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div>
            <label className="text-[12px] font-medium text-charcoal block mb-1.5">Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. New Arrivals"
              className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange/50" />
            {name && <p className="text-[10.5px] text-slate mt-1">/{slugify(name)}</p>}
          </div>

          <div>
            <label className="text-[12px] font-medium text-charcoal block mb-1.5">Description (optional)</label>
            <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white resize-y focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange/50" />
          </div>

          <div>
            <label className="text-[12px] font-medium text-charcoal block mb-1.5">Image (optional)</label>
            <ImageUpload value={image ? [image] : []} onChange={urls => setImage(urls[0] ?? '')} maxFiles={1} storeId={storeId} />
          </div>

          <div>
            <label className="text-[12px] font-medium text-charcoal block mb-1.5">Type</label>
            <div className="flex gap-2">
              {(['manual', 'automatic'] as const).map(t => (
                <button key={t} type="button" onClick={() => setType(t)}
                  className={`flex-1 px-3 py-2 rounded-lg text-[12.5px] font-semibold border cursor-pointer transition-colors ${type === t ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-charcoal hover:bg-cream'}`}>
                  {t === 'manual' ? 'Manual — hand-pick products' : 'Automatic — by rule'}
                </button>
              ))}
            </div>
          </div>

          {type === 'manual' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[12px] font-medium text-charcoal">Products ({productIds.length})</label>
                <Button size="sm" variant="outline" onClick={() => setShowProductPicker(true)}>Add Products</Button>
              </div>
              {productIds.length === 0 ? (
                <p className="text-[12px] text-slate py-3 text-center border border-dashed border-bone rounded-lg">No products added yet. You can save it empty and add products later, or tick this collection in a product's form.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {productIds.map(id => (
                    <span key={id} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-cream border border-bone text-charcoal">
                      {productLabels[id] ?? id}
                      <button type="button" onClick={() => setProductIds(prev => prev.filter(p => p !== id))} className="bg-transparent border-none cursor-pointer text-slate hover:text-error p-0 flex items-center">
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Category (optional)</label>
                {categoryId ? (
                  <div className="flex items-center gap-2">
                    <span className="flex-1 px-3 py-2 text-[13px] border border-bone rounded-lg bg-cream text-charcoal truncate">{categoryLabel || categoryId}</span>
                    <Button size="sm" variant="outline" onClick={() => { setCategoryId(null); setCategoryLabel(''); }}>Clear</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setShowCategoryPicker(true)}>Choose Category</Button>
                )}
              </div>
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Tags (comma-separated, optional)</label>
                <input value={tags} onChange={e => setTags(e.target.value)} placeholder="sale, summer"
                  className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange/50" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Title contains (optional)</label>
                <input value={titleContains} onChange={e => setTitleContains(e.target.value)} placeholder="e.g. abaya" maxLength={60}
                  className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
                <p className="mt-1 text-[11px] text-slate">An automatic collection lists up to 250 products. With no condition at all it lists everything.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Vendor (optional)</label>
                <input value={vendor} onChange={e => setVendor(e.target.value)} aria-label="Vendor" placeholder="e.g. Nike" maxLength={120}
                  className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Product type (optional)</label>
                <input value={productType} onChange={e => setProductType(e.target.value)} aria-label="Product type" placeholder="e.g. Shirts" maxLength={120}
                  className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
              </div>
              </div>
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Price (optional)</label>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min={0} step="any" value={priceMin} onChange={e => setPriceMin(e.target.value)} placeholder="From" aria-label="Price from"
                    className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
                  <input type="number" min={0} step="any" value={priceMax} onChange={e => setPriceMax(e.target.value)} placeholder="Up to" aria-label="Price up to"
                    className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-[12.5px] text-charcoal cursor-pointer">
                <input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} />
                Only products that are in stock
              </label>
              <div>
                <label className="text-[12px] font-medium text-charcoal block mb-1.5">Match</label>
                <div className="flex gap-2">
                  {(['any', 'all'] as const).map(m => (
                    <button key={m} type="button" onClick={() => setMatchType(m)}
                      className={`flex-1 px-3 py-2 rounded-lg text-[12.5px] font-semibold border cursor-pointer transition-colors ${matchType === m ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-charcoal hover:bg-cream'}`}>
                      Match {m === 'any' ? 'ANY' : 'ALL'} of the above
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="collection-default-sort" className="text-[12px] font-medium text-charcoal block mb-1.5">Default sort on the storefront</label>
            <Select id="collection-default-sort" value={defaultSort} onChange={e => setDefaultSort(e.target.value as CollectionSort)} wrapperClassName="w-full">
              {COLLECTION_SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>

          <div className="flex flex-col gap-2 border-t border-bone pt-3">
            <p className="text-[12px] font-semibold text-charcoal">Search engine listing</p>
            <input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} maxLength={SEO_LIMITS.title.max} placeholder="Page title (defaults to the collection name)" aria-label="Page title"
              className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
            <textarea value={metaDescription} onChange={e => setMetaDescription(e.target.value)} maxLength={SEO_LIMITS.description.max} rows={2} placeholder="Meta description (defaults to the description above)" aria-label="Meta description"
              className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white resize-none focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange" />
          </div>

          {isEdit && (
            <TemplateKeyPicker storeId={storeId} resourceType="collection" value={templateKey} onChange={setTemplateKey} />
          )}

          {/* Phase 9 — Dynamic Sources: lets a seller actually set this
             collection's own custom field values, so a Collection Template
             paragraph/heading bound to one has something real to resolve.
             Edit mode only — a real `collection._id` is required. */}
          {isEdit && collection && (
            <MetafieldsEditor storeId={storeId} ownerResource="collection" ownerId={collection._id} />
          )}

          <div>
            <label className="text-[12px] font-medium text-charcoal block mb-1.5">Status</label>
            <div className="flex gap-2">
              {(['active', 'draft'] as const).map(s => (
                <button key={s} type="button" onClick={() => setStatus(s)}
                  className={`flex-1 px-3 py-2 rounded-lg text-[12.5px] font-semibold border cursor-pointer capitalize transition-colors ${status === s ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-charcoal hover:bg-cream'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-[12px] text-error">{error}</p>}
        </div>
      </Modal>

      {showProductPicker && (
        <EntityPickerModal
          open={showProductPicker}
          onClose={() => setShowProductPicker(false)}
          mode="products"
          storeId={storeId}
          multiple
          initialSelectedIds={productIds}
          onConfirm={(ids) => { setProductIds(ids); setShowProductPicker(false); }}
          currencySymbol={symbol}
        />
      )}
      {showCategoryPicker && (
        <EntityPickerModal
          open={showCategoryPicker}
          onClose={() => setShowCategoryPicker(false)}
          mode="categories"
          storeId={storeId}
          multiple={false}
          initialSelectedIds={categoryId ? [categoryId] : []}
          onConfirm={(ids) => { setCategoryId(ids[0] ?? null); setShowCategoryPicker(false); }}
        />
      )}
    </>
  );
}
