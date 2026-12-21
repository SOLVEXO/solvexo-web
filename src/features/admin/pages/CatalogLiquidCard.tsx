import { useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, UploadCloud } from 'lucide-react';
import { apiAdminUploadCatalogLiquid, type ThemeDefinition } from '@/api/services/themeCatalog';
import type { ThemeCompatibility } from '@/api/services/liquidTheme';
import { MAX_THEME_ZIP_BYTES } from '@/api/services/liquidTheme';
import { Button } from '@/components/comman/ui/Button';

/** What the import check found, in plain words: which pages draw and the notes about unsupported parts. */
export function CompatibilityReport({ report }: { report: ThemeCompatibility }) {
  const failed = report.pages.filter(p => !p.ok);
  return (
    <div className="flex flex-col gap-2 text-[12px]">
      <p className={`flex items-center gap-1.5 font-semibold ${report.ok ? 'text-success' : 'text-error'}`}>
        {report.ok ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
        {report.ok ? `All ${report.pages.length} checked pages draw correctly with sample data.` : `${failed.length} of ${report.pages.length} checked pages did not draw.`}
      </p>
      {failed.length > 0 && (
        <ul className="list-disc pl-5 text-error">
          {failed.map(p => <li key={p.path}>{p.label}{p.message ? `: ${p.message}` : ''}</li>)}
        </ul>
      )}
      {report.notes.length > 0 && (
        <ul className="list-disc pl-5 text-slate">
          {report.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
    </div>
  );
}

/** Edit-theme dialog part: turn this catalog entry into a Liquid theme by uploading its ZIP (or replace the package with a newer one). */
export function CatalogLiquidCard({ theme, onUploaded }: { theme: ThemeDefinition; onUploaded: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fresh, setFresh] = useState<{ packageVersion: number; compatibility: ThemeCompatibility | null } | null>(null);
  const isLiquid = !!fresh || (theme.kind === 'liquid' && !!theme.liquid?.packageVersion);
  const report = fresh?.compatibility ?? theme.liquid?.compatibility ?? null;

  async function pick(file: File | undefined) {
    if (!file) return;
    setError('');
    if (!/\.zip$/i.test(file.name)) { setError('Choose a .zip file.'); return; }
    if (file.size > MAX_THEME_ZIP_BYTES) { setError('The ZIP is larger than 20 MB.'); return; }
    setBusy(true);
    try {
      const res = await apiAdminUploadCatalogLiquid(theme._id, file);
      setFresh({ packageVersion: res.data.packageVersion, compatibility: res.data.compatibility });
      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="rounded-xl border border-bone bg-cream/40 p-3.5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-charcoal">Liquid theme package</p>
          <p className="text-[11.5px] text-slate mt-0.5">
            {isLiquid
              ? `Current package: version ${fresh?.packageVersion ?? theme.liquid?.packageVersion}, ${theme.liquid?.fileCount ?? ''} files. Sellers install a copy of it.`
              : 'This entry is a preset today. Upload a theme ZIP to make it an installable Liquid theme.'}
          </p>
        </div>
        <div className="shrink-0">
          <input ref={inputRef} type="file" accept=".zip,application/zip" className="sr-only" aria-label="Theme ZIP file" onChange={e => pick(e.target.files?.[0])} />
          <Button size="sm" variant="outline" icon={<UploadCloud size={13} />} loading={busy} onClick={() => inputRef.current?.click()}>
            {isLiquid ? 'Upload new version' : 'Upload theme ZIP'}
          </Button>
        </div>
      </div>
      {busy && <p className="text-[12px] text-slate" role="status">Reading and checking the theme. Big themes can take a minute.</p>}
      {error && <p className="text-[12px] text-error" role="alert">{error}</p>}
      {report && <CompatibilityReport report={report} />}
      {isLiquid && <p className="text-[11.5px] text-slate">Publish the entry only after the report above looks right. A new version does not change stores that already installed it.</p>}
    </div>
  );
}
