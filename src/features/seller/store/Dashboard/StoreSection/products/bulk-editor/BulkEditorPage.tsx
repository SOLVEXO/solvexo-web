import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, Save, Trash2, Upload } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { Button } from '@/components/comman/ui/Button';
import { Modal } from '@/components/comman/ui/Modal';
import { useBulkEditor } from './useBulkEditor';
import { ProductGrid } from './ProductGrid';
import { ValidationPanel } from './ValidationPanel';
import { ImportProgress } from './ImportProgress';
import { PlanLimitGate } from './PlanLimitGate';
import { VariantMatrix } from './VariantMatrix';
import { ImageManager } from './ImageManager';
import { apiPreviewProductsCsv, apiCreateProductImportJob, type PlanLimit } from '@/api/services/bulkEditor';
import type { BulkImportData } from '@/api/services/bulkImport';
import { groupByHandle, rowOptions, optionKey, type EditorRow } from './types';

/**
 * Visual Bulk Product Editor page. Rows → CSV → the SAME import engine:
 *   • Preview  = dry-run (saves nothing)
 *   • Import   = background job (reuses importProductsCsv server-side)
 * The Single Product Add flow is untouched.
 */
export default function BulkEditorPage() {
  const navigate = useNavigate();
  const { storeId } = useStoreWorkspace();
  const ed = useBulkEditor(storeId);
  const [limit, setLimit] = useState<PlanLimit | null>(null);

  const [preview, setPreview] = useState<BulkImportData | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [historyKey, setHistoryKey] = useState(0);

  const [variantHandle, setVariantHandle] = useState<string | null>(null);
  const [imageHandle, setImageHandle] = useState<string | null>(null);

  const onLimit = useCallback((l: PlanLimit | null) => setLimit(l), []);

  // errorRows: CSV row number (1-based) → message, from the last preview.
  const errorRows = useMemo(() => {
    const m = new Map<number, string>();
    preview?.failed.forEach(f => m.set(f.row, f.error));
    return m;
  }, [preview]);

  const unlimited = !limit || limit.limit < 0;
  const remaining = limit && limit.limit >= 0 ? Math.max(0, limit.limit - limit.used) : Infinity;

  // How many NEW products this CSV would create (rows without a handle that
  // don't match an existing SKU are the simplest safe estimate the plan gate uses).
  const newProductEstimate = useMemo(() => {
    const groups = groupByHandle(ed.rows);
    let n = 0;
    for (const [, rows] of groups) if (rows[0]?.cells['Title']?.trim()) n++;
    return n;
  }, [ed.rows]);

  // Block when this grid would create MORE new products than the plan has room
  // for — otherwise the backend import engine saves the rows that fit and fails
  // the rest (a silent partial import). The estimate is conservative (a group
  // with a Title counts as new even if its SKU would update an existing product).
  const overPlan = !unlimited && newProductEstimate > remaining;
  const dupBlock = ed.duplicateCombos.length > 0;

  const runPreview = async () => {
    setPreviewing(true); setPreviewError(''); setPreview(null);
    try {
      const res = await apiPreviewProductsCsv(storeId, ed.csv);
      setPreview(res.data);
    } catch (e) {
      setPreviewError(e instanceof Error ? e.message : 'Could not check these products.');
    } finally { setPreviewing(false); }
  };

  const runImport = async () => {
    if (overPlan || dupBlock) return;
    setImporting(true); setImportError('');
    try {
      const res = await apiCreateProductImportJob(storeId, ed.csv, 'bulk-editor.csv', {
        idempotencyKey: `bulk-${storeId}-${Date.now()}`,
      });
      setActiveJobId(res.data.jobId);
      setHistoryKey(k => k + 1);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Could not start the import.');
    } finally { setImporting(false); }
  };

  const onSettled = useCallback(() => { setHistoryKey(k => k + 1); }, []);

  // ── Variant matrix ───────────────────────────────────────────────────────────
  const openVariants = (handle: string) => setVariantHandle(handle);
  const existingKeysFor = (handle: string): Set<string> => {
    const s = new Set<string>();
    for (const r of ed.rows) {
      if (handle && r.cells['Handle']?.trim().toLowerCase() !== handle.toLowerCase()) continue;
      if (!handle && r.cells['Handle']?.trim()) continue;
      s.add(optionKey(rowOptions(r.cells)));
    }
    return s;
  };
  const applyVariants = (rows: EditorRow[]) => {
    // If the handle exists, replace that group's rows with the generated set;
    // otherwise append as a new product.
    if (variantHandle) {
      const kept = ed.rows.filter(r => r.cells['Handle']?.trim().toLowerCase() !== variantHandle.toLowerCase());
      ed.replaceRows([...kept, ...rows]);
    } else {
      ed.addRows(rows);
    }
  };

  // ── Images ───────────────────────────────────────────────────────────────────
  const imageUrlsFor = (handle: string): string[] => {
    const row = ed.rows.find(r => handle ? r.cells['Handle']?.trim().toLowerCase() === handle.toLowerCase() : !r.cells['Handle']?.trim());
    return (row?.cells['Image Src'] ?? '').split(';').map(s => s.trim()).filter(Boolean);
  };
  const setImageUrls = (handle: string, urls: string[]) => {
    const joined = urls.join('; ');
    const row = ed.rows.find(r => handle ? r.cells['Handle']?.trim().toLowerCase() === handle.toLowerCase() : !r.cells['Handle']?.trim());
    if (row) ed.setCell(row.id, 'Image Src', joined);
  };

  const canImport = !overPlan && !dupBlock && ed.rowCount > 0 && !importing;

  return (
    <>
      <StorePageHeader
        title="Bulk add products"
        subtitle="Add many products at once in a simple grid — like a spreadsheet."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" icon={<Eye size={14} />} onClick={runPreview} loading={previewing} disabled={ed.rowCount === 0}>Preview</Button>
            <Button variant="primary" icon={<Upload size={14} />} onClick={runImport} loading={importing} disabled={!canImport}>Import</Button>
          </div>
        }
      />

      <div className="px-4 lg:px-7 pt-5 pb-10 w-full flex flex-col gap-4">
        {/* Plan limit + draft + column mode */}
        <div className="flex flex-col gap-2">
          <PlanLimitGate storeId={storeId} onLimit={onLimit} />
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[8px] border border-bone overflow-hidden text-[12px]" role="group" aria-label="Columns">
              <button type="button" onClick={() => ed.setAdvanced(false)} aria-pressed={!ed.advanced} className={`px-2.5 py-1.5 cursor-pointer border-0 ${!ed.advanced ? 'bg-brand-orange text-white' : 'bg-white text-charcoal hover:bg-cream'}`}>Simple columns</button>
              <button type="button" onClick={() => ed.setAdvanced(true)} aria-pressed={ed.advanced} className={`px-2.5 py-1.5 cursor-pointer border-0 border-l border-bone ${ed.advanced ? 'bg-brand-orange text-white' : 'bg-white text-charcoal hover:bg-cream'}`}>Advanced columns</button>
            </div>
            <Button variant="outline" size="sm" icon={<Save size={14} />} onClick={ed.saveDraft}>Save draft</Button>
            {ed.hasDraft && <Button variant="ghost" size="sm" icon={<Trash2 size={14} />} onClick={() => { ed.clearDraft(); ed.replaceRows([]); }}>Clear draft</Button>}
            {ed.draftSavedAt && <span className="text-[11px] text-slate">Draft saved {new Date(ed.draftSavedAt).toLocaleTimeString()}</span>}
          </div>
        </div>

        {/* Blockers */}
        {overPlan && (
          <div className="flex items-start gap-2 text-[13px] text-error bg-error-bg border border-error-border rounded-[8px] px-3 py-2">
            <AlertTriangle size={15} className="shrink-0 mt-[1px]" />
            <span>Your plan allows {limit?.limit} products and you already use {limit?.used}. This grid would add about {newProductEstimate} new product{newProductEstimate !== 1 ? 's' : ''}. Upgrade your plan or archive products first — nothing will be imported.</span>
          </div>
        )}
        {dupBlock && (
          <div className="flex items-start gap-2 text-[13px] text-error bg-error-bg border border-error-border rounded-[8px] px-3 py-2">
            <AlertTriangle size={15} className="shrink-0 mt-[1px]" />
            <span>{ed.duplicateCombos.length} duplicate variant combination{ed.duplicateCombos.length !== 1 ? 's' : ''} found (same handle + same options). Give each variant a unique option value before importing.</span>
          </div>
        )}

        {/* Grid */}
        <ProductGrid
          rows={ed.rows}
          columns={ed.columns}
          selected={ed.selected}
          errorRows={errorRows}
          onCell={ed.setCell}
          onPasteBlock={ed.pasteBlock}
          onSelectRow={ed.selectRow}
          onSelectAll={ed.selectAll}
          onClearSelection={ed.clearSelection}
          onAddRow={ed.addRow}
          onDuplicateRow={ed.duplicateRow}
          onDeleteRow={ed.deleteRow}
          onDuplicateSelected={ed.duplicateSelected}
          onDeleteSelected={ed.deleteSelected}
          onBulkEdit={ed.bulkEdit}
          onOpenVariants={openVariants}
          onOpenImages={setImageHandle}
        />

        {/* Validation / preview */}
        <ValidationPanel data={preview} loading={previewing} error={previewError} />

        {/* Import history */}
        <ImportProgress storeId={storeId} activeJobId={activeJobId} onSettled={onSettled} refreshKey={historyKey} />

        {importError && (
          <div className="flex items-start gap-2 text-[13px] text-error" role="alert">
            <AlertTriangle size={15} className="shrink-0 mt-[1px]" /> {importError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => navigate(`/store/${storeId}/products`)}>Back to products</Button>
        </div>
      </div>

      {/* Variant matrix modal */}
      {variantHandle !== null && (
        <VariantMatrix
          handle={variantHandle}
          existingKeys={existingKeysFor(variantHandle)}
          onClose={() => setVariantHandle(null)}
          onApply={applyVariants}
        />
      )}

      {/* Image manager modal */}
      {imageHandle !== null && (
        <Modal onClose={() => setImageHandle(null)} title="Product images" width={640} footer={<Button variant="primary" onClick={() => setImageHandle(null)}>Done</Button>}>
          <ImageManager storeId={storeId} urls={imageUrlsFor(imageHandle)} onChange={urls => setImageUrls(imageHandle, urls)} />
        </Modal>
      )}
    </>
  );
}