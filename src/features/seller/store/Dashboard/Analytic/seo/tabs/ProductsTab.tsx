import { useState } from 'react';
import { Download, Wand2 } from 'lucide-react';
import { Card } from '@/components/comman/ui/Card';
import { Button } from '@/components/comman/ui/Button';
import { Modal } from '@/components/comman/ui/Modal';
import { Input } from '@/components/comman/ui/Input';
import { Table, type TableColumn } from '@/components/comman/ui/Table';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { ScoreBadge, SeoMetaForm, type SeoMetaFormValue } from '@/components/comman/seo';
import { useSeoProducts, useSeoProduct, useUpdateSeoProduct, useSeoProductBulkActions } from '@/hooks/seller/seo/useSeoProducts';
import type { SeoProductListItem, BulkApplySeoTemplateResultData } from '@/api/services/seo/seller/products.service';

interface ProductsTabProps {
  storeId: string;
  storeSlug?: string;
}

export function ProductsTab({ storeId, storeSlug }: ProductsTabProps) {
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [titleTemplate, setTitleTemplate] = useState('{{productName}} | {{storeName}}');
  const [descriptionTemplate, setDescriptionTemplate] = useState('');
  const [overwrite, setOverwrite] = useState(false);
  const [preview, setPreview] = useState<BulkApplySeoTemplateResultData | null>(null);
  const [bulkError, setBulkError] = useState('');
  // Changing anything makes the shown preview stale: it must be asked for again before applying.
  const edit = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setPreview(null); setBulkError(''); };

  const { data, loading, error, refetch } = useSeoProducts(storeId, { page, limit: 20 });
  const { bulkApplyTemplate, exportCsv, submitting: bulkSubmitting, error: bulkApiError } = useSeoProductBulkActions();

  if (error) return <AnalyticsErrorState message={error} onRetry={refetch} />;

  const columns: TableColumn<SeoProductListItem>[] = [
    { key: 'name', header: 'Product', render: r => <span className="font-medium">{r.name}</span> },
    { key: 'metaTitle', header: 'Meta Title', render: r => <span className="text-slate truncate block max-w-[220px]">{r.seo?.metaTitle || '—'}</span> },
    { key: 'completeness', header: 'Completeness', align: 'right', render: r => <ScoreBadge score={r.completeness} /> },
    {
      key: 'actions', header: '', align: 'right',
      render: r => <Button variant="outline" size="xs" onClick={() => setEditingId(r._id)}>Edit</Button>,
    },
  ];

  const payload = () => ({ titleTemplate: titleTemplate.trim() || undefined, descriptionTemplate: descriptionTemplate.trim() || undefined, overwrite });

  const handlePreview = async () => {
    setBulkError('');
    const result = await bulkApplyTemplate(storeId, { ...payload(), dryRun: true });
    if (result) setPreview(result);
    else setBulkError('Could not check the template.');
  };

  const handleBulkApply = async () => {
    const result = await bulkApplyTemplate(storeId, payload());
    if (result) {
      setBulkOpen(false);
      setPreview(null);
      refetch();
    }
  };

  const closeBulk = () => { setBulkOpen(false); setPreview(null); setBulkError(''); };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-2 flex-wrap">
        <Button variant="outline" size="sm" icon={<Download size={13} />} loading={bulkSubmitting} onClick={() => exportCsv(storeId)}>
          Export CSV
        </Button>
        <Button variant="secondary" size="sm" icon={<Wand2 size={13} />} onClick={() => setBulkOpen(true)}>
          Bulk Apply Template
        </Button>
      </div>

      <Card padding="none">
        <Table
          columns={columns}
          data={data?.items ?? []}
          keyExtractor={r => r._id}
          pagination={data ? {
            page: data.pagination.page,
            total: data.pagination.total,
            perPage: data.pagination.limit,
            onChange: setPage,
            label: 'products',
          } : undefined}
        />
        {loading && <div className="px-5 py-6 text-center text-[12px] text-slate">Loading products…</div>}
        {!loading && (data?.items ?? []).length === 0 && (
          <div className="px-5 py-10 text-center text-[12px] text-slate">No products found.</div>
        )}
      </Card>

      {editingId && (
        <ProductSeoEditModal storeId={storeId} productId={editingId} storeSlug={storeSlug} onClose={() => setEditingId(null)} onSaved={refetch} />
      )}

      {bulkOpen && (
        <Modal
          title="Bulk Apply SEO Template"
          onClose={closeBulk}
          mobileSheet
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={closeBulk}>Cancel</Button>
              <Button variant="outline" size="sm" loading={bulkSubmitting && !preview} onClick={handlePreview}>Preview changes</Button>
              <Button variant="primary" size="sm" loading={bulkSubmitting && !!preview} disabled={!preview || preview.willChange === 0} onClick={handleBulkApply}>
                {preview ? `Apply to ${preview.willChange} product${preview.willChange === 1 ? '' : 's'}` : 'Apply'}
              </Button>
            </>
          }
        >
          <p className="text-[12px] text-slate mb-3 leading-[1.6]">
            Placeholders: <code className="bg-cream px-1 rounded">{'{{productName}}'}</code> <code className="bg-cream px-1 rounded">{'{{storeName}}'}</code> <code className="bg-cream px-1 rounded">{'{{vendor}}'}</code>. Titles and descriptions you already wrote are kept unless you tick the box below.
          </p>
          <Input label="Title Template" value={titleTemplate} onChange={e => edit(setTitleTemplate)(e.target.value)} className="mb-3" />
          <Input label="Description Template (optional)" value={descriptionTemplate} onChange={e => edit(setDescriptionTemplate)(e.target.value)} className="mb-3" />
          <label className="flex items-start gap-2 text-[12px] text-carbon cursor-pointer">
            <input type="checkbox" className="mt-[2px]" checked={overwrite} onChange={e => edit(setOverwrite)(e.target.checked)} />
            <span>Also replace titles and descriptions I already wrote</span>
          </label>
          {(bulkError || bulkApiError) && <p role="alert" className="text-[12px] text-red-600 mt-3">{bulkApiError || bulkError}</p>}
          {preview && <BulkPreview preview={preview} />}
        </Modal>
      )}
    </div>
  );
}

/** What the template would do: counts first, then a few before / after examples. */
function BulkPreview({ preview }: { preview: BulkApplySeoTemplateResultData }) {
  return (
    <div className="mt-4 border-t border-[#f0eee6] pt-3" role="status">
      <p className="text-[13px] font-semibold text-carbon">
        {preview.willChange === 0 ? 'Nothing would change.' : `${preview.willChange} product${preview.willChange === 1 ? '' : 's'} would change`}
        {preview.skipped > 0 && <span className="font-normal text-slate"> · {preview.skipped} left as they are</span>}
      </p>
      {preview.willChange === 0 && preview.skipped > 0 && !preview.overwrite && (
        <p className="text-[12px] text-slate mt-1">Every product already has the text. Tick the box above if you want to replace it.</p>
      )}
      <ul className="mt-2 flex flex-col gap-2">
        {preview.sample.map(s => (
          <li key={s._id} className="text-[12px] bg-cream rounded-lg p-2">
            <p className="font-medium text-carbon mb-1">{s.name}</p>
            {s.titleAfter !== s.titleBefore && <p className="text-slate break-words"><span className="line-through">{s.titleBefore || '(no title)'}</span> → <span className="text-carbon">{s.titleAfter}</span></p>}
            {s.descriptionAfter !== s.descriptionBefore && <p className="text-slate break-words"><span className="line-through">{s.descriptionBefore || '(no description)'}</span> → <span className="text-carbon">{s.descriptionAfter}</span></p>}
          </li>
        ))}
      </ul>
      {preview.willChange > preview.sample.length && <p className="text-[11px] text-slate mt-2">Showing {preview.sample.length} of {preview.willChange}.</p>}
    </div>
  );
}

function ProductSeoEditModal({ storeId, productId, storeSlug, onClose, onSaved }: {
  storeId: string; productId: string; storeSlug?: string; onClose: () => void; onSaved: () => void;
}) {
  const { data, loading } = useSeoProduct(storeId, productId);
  const { updateProduct, submitting, error } = useUpdateSeoProduct();
  const [form, setForm] = useState<SeoMetaFormValue & { urlHandle?: string }>({});
  const [initialized, setInitialized] = useState(false);

  if (data && !initialized) {
    setForm(data);
    setInitialized(true);
  }

  const handleSave = async () => {
    const ok = await updateProduct(storeId, productId, form);
    if (ok) {
      onSaved();
      onClose();
    }
  };

  return (
    <Modal
      title="Edit Product SEO"
      onClose={onClose}
      width={560}
      mobileSheet
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="sm" loading={submitting} onClick={handleSave}>Save Changes</Button>
        </>
      }
    >
      {error && <p className="text-[12px] text-error mb-3">{error}</p>}
      {!loading && (
        <div className="mb-4">
          <label htmlFor="seo-url-handle" className="block text-[12px] font-semibold text-carbon mb-1">URL handle</label>
          <div className="flex items-center gap-1">
            <span className="text-[12px] text-slate shrink-0">/product/</span>
            <input id="seo-url-handle" value={form.urlHandle ?? ''} maxLength={80} onChange={e => setForm(f => ({ ...f, urlHandle: e.target.value }))} className="w-full rounded-lg border border-border px-3 py-2 text-[13px]" />
          </div>
          <p className="text-[11px] text-slate mt-1">Letters, numbers and hyphens. The old link keeps working and redirects here.</p>
        </div>
      )}
      <SeoMetaForm
        value={form}
        onChange={patch => setForm(f => ({ ...f, ...patch }))}
        loading={loading}
        previewUrl={storeSlug ? `https://solvexo.store/${storeSlug}` : undefined}
      />
    </Modal>
  );
}
