import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Download, FileSpreadsheet, MinusCircle, RefreshCw, Upload, XCircle, Info } from 'lucide-react';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';
import {
  apiGetImportTemplate,
  apiGetImportTemplateXlsx,
  apiPreviewBulkImport,
  apiRunBulkImport,
  apiGetBulkImportJob,
  type BulkImportData,
  type BulkTemplate,
} from '@/api/services/bulkImport';
import { buildCsv, downloadTextFile } from '@/utils/csvFile';

export interface BulkImportDialogProps {
  /** e.g. "Import customers" */
  title: string;
  /** Plural noun used in the summary, e.g. "customers". */
  entityLabel: string;
  /** Base API path; the dialog calls `${basePath}/import-template` and `${basePath}/import`. */
  basePath: string;
  /** Route names under basePath (defaults: import-template / import). */
  templatePath?: string;
  importPath?: string;
  /** Offer an Excel (.xlsx) template + accept .xlsx uploads (products already do via allowSimpleTemplate). */
  allowXlsx?: boolean;
  xlsxTemplatePath?: string;
  onClose: () => void;
  /** Called after an import that changed anything, so the page can reload its list. */
  onImported?: (data: BulkImportData) => void;
  /** Extra one-line rules for this module, shown above the file picker. */
  notes?: string[];
  /** Show the Simple / Advanced template switch (only modules whose backend supports a `?simple=1` template, e.g. products). */
  allowSimpleTemplate?: boolean;
  /** When set, a required checkbox gates the Import button and `consentConfirmed=true` is sent as an extra form field.
   *  `optional`: the box does not gate the import — `consentConfirmed=true` is sent only when it is ticked. */
  consent?: { label: string; optional?: boolean };
  /** Largest file the server accepts, in MB (default 5). */
  maxMb?: number;
  /** A real import above this many rows runs in the background on the server: the preview says so and gives a rough time. */
  backgroundFromRows?: number;
}

const MAX_SHOWN_FAILURES = 100;

/**
 * Shared "download template → fill → upload" dialog (Shopify-style import).
 * Valid rows are saved, invalid rows are listed with the reason and can be
 * downloaded as a corrected-ready file (only the failed rows + an Error column)
 * so the seller fixes just those and uploads the same file again.
 */
export function BulkImportDialog({ title, entityLabel, basePath, templatePath, importPath, allowXlsx = false, xlsxTemplatePath, onClose, onImported, notes, consent, allowSimpleTemplate = false, maxMb = 5, backgroundFromRows }: BulkImportDialogProps) {
  const xlsxOn = allowSimpleTemplate || allowXlsx;
  const [consentChecked, setConsentChecked] = useState(false);
  const consentBlocks = !!consent && !consent.optional && !consentChecked;
  const [template, setTemplate] = useState<BulkTemplate | null>(null);
  const [templateError, setTemplateError] = useState('');
  // Beginner template (few columns) is the default; the full template is one click away.
  const [simpleTemplate, setSimpleTemplate] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  /** Set while a big file is imported in the background. */
  const [background, setBackground] = useState<{ total: number; seconds: number } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<BulkImportData | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BulkImportData | null>(null);
  const [showColumns, setShowColumns] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [templateTry, setTemplateTry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    apiGetImportTemplate(basePath, allowSimpleTemplate && simpleTemplate, templatePath)
      .then(res => { if (!cancelled) { setTemplate(res.data); setTemplateError(''); } })
      .catch((err: unknown) => {
        if (!cancelled) setTemplateError(err instanceof Error ? err.message : 'Could not load the template.');
      });
    return () => { cancelled = true; };
  }, [basePath, templatePath, templateTry, simpleTemplate, allowSimpleTemplate]);
  const loadTemplate = () => setTemplateTry(n => n + 1);

  const downloadXlsxTemplate = async () => {
    try {
      const res = await apiGetImportTemplateXlsx(basePath, allowSimpleTemplate && simpleTemplate, xlsxTemplatePath);
      const bin = atob(res.data.xlsxBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      const a = document.createElement('a');
      a.href = url; a.download = res.data.filename; a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not download the Excel template.');
    }
  };

  const downloadTemplate = () => {
    if (template) downloadTextFile(template.filename, template.csv);
  };

  const pickFile = (f: File | undefined | null) => {
    setError('');
    setPreview(null);
    if (!f) return;
    const okExt = f.name.toLowerCase().endsWith('.csv') || (xlsxOn && f.name.toLowerCase().endsWith('.xlsx'));
    if (!okExt) {
      setFile(null);
      setError(xlsxOn ? 'Please choose a .csv or .xlsx file.' : 'Please choose a .csv file. In Excel use "Save as → CSV UTF-8".');
      return;
    }
    if (f.size > maxMb * 1024 * 1024) {
      setFile(null);
      setError(`This file is ${(f.size / 1048576).toFixed(1)} MB — the limit is ${maxMb} MB. Split it into smaller files.`);
      return;
    }
    setFile(f);
  };

  const runPreview = async () => {
    if (!file || consentBlocks) return;
    setPreviewing(true);
    setError('');
    setPreview(null);
    try {
      const res = await apiPreviewBulkImport(basePath, file, consent && consentChecked ? { consentConfirmed: 'true' } : undefined, importPath);
      setPreview(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not read this file. Please check the template.');
    } finally {
      setPreviewing(false);
    }
  };

  /** A big file runs as a background job on the server: ask every 2 s until it is finished, then show the normal result. */
  const waitForBackgroundImport = async (jobId: string, total: number): Promise<BulkImportData> => {
    const started = Date.now();
    setBackground({ total, seconds: 0 });
    for (;;) {
      await new Promise((r) => setTimeout(r, 2000));
      setBackground({ total, seconds: Math.round((Date.now() - started) / 1000) });
      let job;
      try { job = (await apiGetBulkImportJob(basePath, jobId)).data; } catch { continue; } // a short network blip: keep asking
      if (job.status === 'failed') throw new Error(job.error || 'The import could not be completed. Please try again.');
      if (job.status !== 'done') continue;
      const failed = (job.failedRows ?? []).map((f) => ({ row: f.row, error: f.error, values: f.values ?? {} }));
      return {
        total: job.total, created: job.created, updated: job.updated, skipped: job.skipped, failedCount: job.failedCount,
        failed, skippedRows: [], columns: Object.keys(failed[0]?.values ?? {}), warnings: job.warnings ?? undefined,
      };
    }
  };

  const runImport = async () => {
    if (!file || consentBlocks) return;
    setUploading(true);
    setError('');
    try {
      const res = await apiRunBulkImport(basePath, file, consent && consentChecked ? { consentConfirmed: 'true' } : undefined, importPath);
      let data = res.data;
      if (data.queued && data.jobId) data = await waitForBackgroundImport(data.jobId, data.total);
      setResult(data);
      if (data.created + data.updated > 0) onImported?.(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Import failed. Please try again.');
    } finally {
      setUploading(false);
      setBackground(null);
    }
  };

  /** Rows with problems as a file (same columns + an Error column): fix only these and upload again. Works from the preview too. */
  const downloadFailedRows = (data: BulkImportData | null = result) => {
    if (!data) return;
    const headers = [...data.columns, 'Error'];
    const rows = data.failed.map(f => [...data.columns.map(c => f.values[c] ?? ''), f.error]);
    const base = (template?.filename ?? 'import.csv').replace(/\.csv$/i, '');
    downloadTextFile(`${base}-failed-rows.csv`, buildCsv(headers, rows));
  };

  const reset = () => {
    setResult(null);
    setFile(null);
    setError('');
  };

  /* ── result view ─────────────────────────────────────────────────────────── */
  if (result) {
    const saved = result.created + result.updated;
    return (
      <Modal
        title={`${title} — results`}
        onClose={onClose}
        width={560}
        footer={
          <>
            {result.failedCount > 0 && (
              <Button variant="outline" icon={<Download size={14} />} onClick={() => downloadFailedRows()}>
                Download failed rows
              </Button>
            )}
            <Button variant="outline" onClick={reset}>Import another file</Button>
            <Button variant="primary" onClick={onClose}>Done</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <Stat label="Added" value={result.created} tone="success" />
            <Stat label="Updated" value={result.updated} tone="success" />
            <Stat label="Skipped" value={result.skipped} tone="muted" />
            <Stat label="Failed" value={result.failedCount} tone={result.failedCount ? 'error' : 'muted'} />
          </div>
          <p className="text-[13px] text-charcoal" role="status">
            {saved > 0
              ? `${saved} of ${result.total} ${entityLabel} saved.`
              : result.total === 0
                ? `No ${entityLabel} found in the file — the template's example row is ignored.`
                : `No ${entityLabel} were saved.`}
            {result.failedCount > 0 && ' Fix the failed rows and upload the same file again — rows already saved are not duplicated.'}
          </p>

          {result.notices && result.notices.length > 0 && (
            <ul className="flex flex-col gap-1.5 list-none p-0 m-0" aria-label="Import notes">
              {result.notices.map(n => (
                <li key={n} className="flex items-start gap-2 text-[12px] text-charcoal bg-cream rounded-[8px] px-3 py-2">
                  <Info size={13} className="text-brand-orange shrink-0 mt-[1px]" aria-hidden /> <span>{n}</span>
                </li>
              ))}
            </ul>
          )}

          {result.failedCount > 0 && (
            <div className="flex flex-col gap-1.5 max-h-[240px] overflow-y-auto border border-bone rounded-[8px] p-3" aria-label="Failed rows">
              {result.failed.slice(0, MAX_SHOWN_FAILURES).map(f => (
                <div key={f.row} className="flex items-start gap-2 text-[12px]">
                  <XCircle size={13} className="text-error shrink-0 mt-[1px]" />
                  <span className="text-slate">Row {f.row} — {f.error}</span>
                </div>
              ))}
              {result.failedCount > MAX_SHOWN_FAILURES && (
                <p className="text-[12px] text-slate">
                  …and {result.failedCount - MAX_SHOWN_FAILURES} more. Download the failed rows to see them all.
                </p>
              )}
            </div>
          )}

          {result.skipped > 0 && (
            <details className="text-[12px] text-slate">
              <summary className="cursor-pointer flex items-center gap-1.5">
                <MinusCircle size={13} /> {result.skipped} row{result.skipped !== 1 ? 's' : ''} skipped
              </summary>
              <div className="mt-1.5 max-h-[140px] overflow-y-auto flex flex-col gap-1">
                {result.skippedRows.slice(0, MAX_SHOWN_FAILURES).map(s => (
                  <span key={s.row}>Row {s.row} — {s.note}</span>
                ))}
              </div>
            </details>
          )}
        </div>
      </Modal>
    );
  }

  /* ── upload view ─────────────────────────────────────────────────────────── */
  return (
    <Modal
      title={title}
      onClose={uploading ? () => {} : onClose}
      width={520}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={uploading || previewing}>Cancel</Button>
          <Button variant="outline" icon={<FileSpreadsheet size={14} />} onClick={runPreview} disabled={!file || uploading || previewing || consentBlocks} loading={previewing}>
            {previewing ? 'Checking…' : 'Preview'}
          </Button>
          <Button variant="primary" icon={<Upload size={14} />} onClick={runImport} disabled={!file || uploading || previewing || consentBlocks} loading={uploading}>
            {uploading ? (background ? `Importing ${background.total} rows…` : 'Importing…') : preview ? `Import ${preview.created + preview.updated}` : 'Import'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {previewing && file && file.size > 512 * 1024 && (
          <p role="status" aria-live="polite" className="text-[13px] text-charcoal bg-cream border border-bone rounded-lg px-3 py-2">
            Checking {file.name} ({(file.size / 1048576).toFixed(1)} MB). A big file can take up to a minute — nothing is saved yet.
          </p>
        )}
        {background && (
          <p role="status" aria-live="polite" className="text-[13px] text-charcoal bg-cream border border-bone rounded-lg px-3 py-2">
            Importing {background.total} rows in the background ({background.seconds}s). Large files can take a few minutes — keep this window open to see the result.
          </p>
        )}
        <ol className="text-[13px] text-charcoal flex flex-col gap-1.5 list-decimal pl-5">
          <li>Download the template (Simple is enough for most stores) and fill in your {entityLabel}.</li>
          <li>Choose the {xlsxOn ? 'CSV or Excel' : 'CSV'} file, then click <b>Preview</b> to see new / update / errors before anything is saved.</li>
          <li>Click <b>Import</b>. Fix only the failed rows and upload again — saved rows are not duplicated.</li>
        </ol>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={downloadTemplate} disabled={!template}>
            {template ? 'Download template' : templateError ? 'Template unavailable' : 'Loading template…'}
          </Button>
          {xlsxOn && (
            <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={downloadXlsxTemplate}>
              Excel template
            </Button>
          )}
          <div className="inline-flex rounded-[8px] border border-bone overflow-hidden text-[12px]" role="group" aria-label="Template type" style={{ display: allowSimpleTemplate ? undefined : 'none' }}>
            <button
              type="button"
              onClick={() => setSimpleTemplate(true)}
              aria-pressed={simpleTemplate}
              className={`px-2.5 py-1.5 cursor-pointer border-0 ${simpleTemplate ? 'bg-brand-orange text-white' : 'bg-white text-charcoal hover:bg-cream'}`}
            >
              Simple
            </button>
            <button
              type="button"
              onClick={() => setSimpleTemplate(false)}
              aria-pressed={!simpleTemplate}
              className={`px-2.5 py-1.5 cursor-pointer border-0 border-l border-bone ${!simpleTemplate ? 'bg-brand-orange text-white' : 'bg-white text-charcoal hover:bg-cream'}`}
            >
              Advanced
            </button>
          </div>
          {template && (
            <button
              type="button"
              onClick={() => setShowColumns(s => !s)}
              aria-expanded={showColumns}
              className="text-[12px] text-brand-orange underline cursor-pointer bg-transparent border-0"
            >
              {showColumns ? 'Hide column guide' : 'Show column guide'}
            </button>
          )}
        </div>

        {templateError && (
          <div className="flex items-center gap-2 text-[12px] text-error" role="alert">
            <AlertCircle size={14} className="shrink-0" /> {templateError}
            <button type="button" onClick={loadTemplate} className="flex items-center gap-1 underline cursor-pointer bg-transparent border-0 text-error">
              <RefreshCw size={11} /> Retry
            </button>
          </div>
        )}

        {notes && notes.length > 0 && (
          <ul className="text-[12px] text-slate list-disc pl-5 flex flex-col gap-0.5">
            {notes.map(n => <li key={n}>{n}</li>)}
          </ul>
        )}

        {showColumns && template && (
          <div className="border border-bone rounded-[8px] max-h-[200px] overflow-y-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-cream text-left">
                <tr><th className="px-2 py-1.5 font-semibold">Column</th><th className="px-2 py-1.5 font-semibold">Rules</th></tr>
              </thead>
              <tbody>
                {template.columns.map(c => (
                  <tr key={c.key} className="border-t border-bone align-top">
                    <td className="px-2 py-1.5 whitespace-nowrap font-medium text-charcoal">
                      {c.key}{c.required && <span className="text-error" title="Required"> *</span>}
                    </td>
                    <td className="px-2 py-1.5 text-slate">{c.description}{c.example ? ` Example: ${c.example}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <label
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); pickFile(e.dataTransfer.files?.[0]); }}
          className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-bone rounded-[10px] px-4 py-6 cursor-pointer hover:bg-cream focus-within:ring-2 focus-within:ring-brand-orange/50 text-center"
        >
          <FileSpreadsheet size={22} className="text-slate" />
          <span className="text-[13px] text-charcoal font-medium">
            {file ? file.name : xlsxOn ? 'Choose a CSV or Excel file or drop it here' : 'Choose a CSV file or drop it here'}
          </span>
          <span className="text-[11px] text-slate">{xlsxOn ? '.csv or .xlsx' : '.csv'}, up to {maxMb} MB</span>
          <input
            ref={inputRef}
            type="file"
            accept={xlsxOn ? '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : '.csv,text/csv'}
            className="sr-only"
            onChange={e => { pickFile(e.target.files?.[0]); e.target.value = ''; }}
          />
        </label>

        {preview && (
          <div className="border border-bone rounded-[10px] p-3 flex flex-col gap-2" role="status" aria-live="polite">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <Stat label="New" value={preview.created} tone="success" />
              <Stat label="Update" value={preview.updated} tone="success" />
              <Stat label="Unchanged" value={preview.skipped} tone="muted" />
              <Stat label="Errors" value={preview.failedCount} tone={preview.failedCount ? 'error' : 'muted'} />
            </div>
            <p className="text-[12px] text-charcoal">
              {preview.created + preview.updated > 0
                ? `${preview.created + preview.updated} of ${preview.total} ${entityLabel} will be saved. Nothing has been saved yet.`
                : preview.total === 0
                  ? `No ${entityLabel} found — the template's example row is ignored.`
                  : `No ${entityLabel} will be saved.`}
            </p>
            {backgroundFromRows !== undefined && preview.total > backgroundFromRows && preview.created + preview.updated > 0 && (
              <p className="text-[12px] text-charcoal bg-cream border border-bone rounded-lg px-2.5 py-1.5">
                This file has {preview.total} rows, so it is imported in the background — about {Math.max(1, Math.round((preview.created + preview.updated) * 0.12 / 60))} minute(s). You will see the result here; keep this window open.
              </p>
            )}
            {preview.failedCount > 0 && (
              <>
                <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto" aria-label="Errors to fix">
                  {preview.failed.slice(0, 50).map(f => (
                    <div key={f.row} className="flex items-start gap-2 text-[12px]">
                      <XCircle size={13} className="text-error shrink-0 mt-[1px]" />
                      <span className="text-slate">Row {f.row} — {f.error}</span>
                    </div>
                  ))}
                  {preview.failedCount > Math.min(50, preview.failed.length) && (
                    <p className="text-[12px] text-slate">…and {preview.failedCount - Math.min(50, preview.failed.length)} more{preview.failedCount > preview.failed.length ? ` (only the first ${preview.failed.length} are listed)` : ''}.</p>
                  )}
                </div>
                <div>
                  <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={() => downloadFailedRows(preview)}>
                    Download the rows with errors
                  </Button>
                </div>
              </>
            )}
            {preview.warnings && preview.warnings.length > 0 && (
              <div className="flex flex-col gap-1 max-h-[120px] overflow-y-auto" aria-label="Warnings">
                {preview.warnings.slice(0, 50).map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-[12px]">
                    <Info size={13} className="text-brand-orange shrink-0 mt-[1px]" />
                    <span className="text-slate">{w}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {consent && (
          <label className="flex items-start gap-2 text-[12px] text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={e => setConsentChecked(e.target.checked)}
              className="mt-[2px]"
            />
            <span>{consent.label}</span>
          </label>
        )}

        {error && (
          <div className="flex items-start gap-2 text-[12px] text-error" role="alert">
            <AlertCircle size={14} className="shrink-0 mt-[1px]" /> {error}
          </div>
        )}
      </div>
    </Modal>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'success' | 'error' | 'muted' }) {
  const color = tone === 'success' ? 'text-success' : tone === 'error' ? 'text-error' : 'text-slate';
  return (
    <div className="border border-bone rounded-[8px] py-2">
      <p className={`text-[18px] font-semibold ${color}`}>{value}</p>
      <p className="text-[11px] text-slate">{label}</p>
    </div>
  );
}

