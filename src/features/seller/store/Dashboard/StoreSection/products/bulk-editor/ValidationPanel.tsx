import { AlertCircle, Info, Loader2, XCircle } from 'lucide-react';
import type { BulkImportData } from '@/api/services/bulkImport';

interface Props {
  data: BulkImportData | null;
  loading: boolean;
  error: string;
  /** Row number → error message, so the grid can mark the offending rows. */
  onErrors?: (byRow: Map<number, string>) => void;
  /** 'result' = these numbers come from a real import (rows were saved), not from a preview. */
  mode?: 'preview' | 'result';
}

const MAX_SHOWN = 100;

/** Inline validation / preview panel fed by a dry-run of the current CSV. */
export function ValidationPanel({ data, loading, error, mode = 'preview' }: Props) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[13px] text-slate px-1 py-2">
        <Loader2 size={15} className="animate-spin" /> Checking your products… nothing is saved yet.
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-start gap-2 text-[13px] text-error px-1 py-2" role="alert">
        <AlertCircle size={15} className="shrink-0 mt-[1px]" /> {error}
      </div>
    );
  }
  if (!data) return null;

  const saved = data.created + data.updated;
  const result = mode === 'result';

  return (
    <div className="flex flex-col gap-2" role="status" aria-live="polite">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <Stat label={result ? 'Added' : 'New'} value={data.created} tone="success" />
        <Stat label="Update" value={data.updated} tone="success" />
        <Stat label="Unchanged" value={data.skipped} tone="muted" />
        <Stat label={result ? 'Need fixing' : 'Errors'} value={data.failedCount} tone={data.failedCount ? 'error' : 'muted'} />
      </div>

      <p className="text-[12px] text-charcoal">
        {result
          ? `${saved} saved. ${data.failedCount} ${data.failedCount === 1 ? 'row needs' : 'rows need'} fixing: marked in red in the table. Fix and press Import again (products already saved are not duplicated).`
          : saved > 0
          ? `${saved} of ${data.total} product${data.total !== 1 ? 's' : ''} will be saved. Nothing has been saved yet.`
          : data.total === 0
            ? 'No products found — add at least one row with a Title and Price.'
            : 'No products will be saved — fix the errors below.'}
      </p>

      {data.failedCount > 0 && (
        <div className="flex flex-col gap-1 max-h-[180px] overflow-y-auto border border-error-border bg-error-bg rounded-[8px] p-2.5" aria-label="Errors to fix">
          {data.failed.slice(0, MAX_SHOWN).map(f => (
            <div key={f.row} className="flex items-start gap-2 text-[12px]">
              <XCircle size={13} className="text-error shrink-0 mt-[1px]" />
              <span className="text-slate">Row {Math.max(1, f.row - 1)}{f.values?.['Title'] ? ` (${f.values['Title']})` : ''} — {f.error}</span>
            </div>
          ))}
          {data.failedCount > MAX_SHOWN && (
            <p className="text-[12px] text-slate">…and {data.failedCount - MAX_SHOWN} more.</p>
          )}
        </div>
      )}

      {!result && data.changedRows && data.changedRows.length > 0 && (
        <div className="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto border border-bone rounded-[8px] p-2.5" aria-label="What will change">
          <p className="text-[12px] font-semibold text-charcoal">What will change (before → after)</p>
          {data.changedRows.slice(0, MAX_SHOWN).map(c => (
            <div key={c.row} className="text-[12px] text-slate">
              <span className="font-medium text-charcoal">Row {Math.max(1, c.row - 1)}</span> — {c.changes.join(' · ')}
            </div>
          ))}
        </div>
      )}

      {data.warnings && data.warnings.length > 0 && (
        <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto" aria-label="Warnings">
          {data.warnings.slice(0, MAX_SHOWN).map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-[12px]">
              <Info size={13} className="text-brand-orange shrink-0 mt-[1px]" />
              <span className="text-slate">{w}</span>
            </div>
          ))}
        </div>
      )}

      {data.notices && data.notices.length > 0 && (
        <ul className="flex flex-col gap-1 list-none p-0 m-0" aria-label="Notes">
          {data.notices.map(n => (
            <li key={n} className="flex items-start gap-2 text-[12px] text-charcoal bg-cream rounded-[8px] px-3 py-2">
              <Info size={13} className="text-brand-orange shrink-0 mt-[1px]" /> <span>{n}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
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