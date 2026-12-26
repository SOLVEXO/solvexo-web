import { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { FileUpload, type PrivateUploadData, Select } from '@/components/comman/ui';
import { rowFromUpload, type AccessLinkRow, type DigitalFileRow } from './digitalFiles';

const inp = 'w-full h-9 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

export function DigitalFilesEditor({ value, onChange }: { value: DigitalFileRow[]; onChange: (v: DigitalFileRow[]) => void }) {
  const [uploadKey, setUploadKey] = useState(0);
  const patch = (i: number, p: Partial<DigitalFileRow>) => onChange(value.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Not a block: a product that sells a course or a membership plan legitimately has no file of its own. */}
      {value.length === 0 && (
        <div role="note" className="rounded-xl border border-warning bg-warning-bg px-3 py-2.5 text-[12.5px] leading-[1.5] text-warning">
          No file added yet. Buyers will have nothing to download after paying — unless this product is linked to a course or a membership plan.
        </div>
      )}
      {value.map((r, i) => (
        <div key={r.url} className="rounded-xl border border-bone p-3 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="flex-1 truncate text-[13px] font-medium">{r.name}</span>
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 disabled:opacity-30"><ArrowUp size={14} /></button>
            <button type="button" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="p-1 disabled:opacity-30"><ArrowDown size={14} /></button>
            <button type="button" aria-label={`Remove ${r.name}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="p-1 text-error"><Trash2 size={14} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input aria-label="Label" value={r.label} maxLength={100} onChange={(e) => patch(i, { label: e.target.value })} placeholder="Label (e.g. Source files)" className={inp} />
            <input aria-label="Version" value={r.version} maxLength={30} onChange={(e) => patch(i, { version: e.target.value })} placeholder="Version (e.g. 1.0)" className={inp} />
          </div>
          {r.warning && <p role="alert" className="m-0 text-[12px] text-warning">{r.warning}</p>}
          {(r.mimeType ?? '').startsWith('video/') || (r.mimeType ?? '').startsWith('audio/') ? (
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" checked={r.streamOnly} onChange={(e) => patch(i, { streamOnly: e.target.checked })} /> Play only in the library (no download)
            </label>
          ) : null}
          {r.mimeType === 'application/pdf' && (
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" checked={r.stampPdf} onChange={(e) => patch(i, { stampPdf: e.target.checked })} /> Stamp buyer name on this PDF
            </label>
          )}
        </div>
      ))}
      <FileUpload
        key={uploadKey}
        value={null}
        onChange={(u: PrivateUploadData | null) => {
          if (!u) return;
          onChange([...value, rowFromUpload(u)]);
          setUploadKey((k) => k + 1);
        }}
        label={value.length ? 'Add another file' : 'Click to upload your digital file'}
      />
    </div>
  );
}

/** Links only paid buyers see in their library: private community, Discord / WhatsApp / Telegram invite, Notion page, video page. */
export function DigitalLinksEditor({ value, onChange }: { value: AccessLinkRow[]; onChange: (v: AccessLinkRow[]) => void }) {
  const patch = (i: number, p: Partial<AccessLinkRow>) => onChange(value.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div className="flex flex-col gap-2">
      {value.map((r, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-center">
          <input aria-label={`Link ${i + 1} label`} value={r.label} maxLength={80} onChange={(e) => patch(i, { label: e.target.value })} placeholder="Label (e.g. Private Discord)" className={inp} />
          <input aria-label={`Link ${i + 1} URL`} value={r.url} maxLength={2000} onChange={(e) => patch(i, { url: e.target.value })} placeholder="https://..." inputMode="url" className={inp} />
          <button type="button" aria-label={`Remove link ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="p-1 text-error justify-self-end"><Trash2 size={14} /></button>
        </div>
      ))}
      {value.length < 10 && (
        <button type="button" onClick={() => onChange([...value, { label: '', url: '' }])} className="self-start text-[12.5px] font-medium text-brand-orange">+ Add a link</button>
      )}
    </div>
  );
}

/** Download-limit dropdown (enum values only) + link expiry toggle with days. */
export function DigitalDeliveryFields({
  downloadLimit, linkExpiryDays, onLimit, onExpiry, copiesLimit, onCopies,
}: { downloadLimit: string; linkExpiryDays: string; onLimit: (v: string) => void; onExpiry: (v: string) => void; copiesLimit?: string; onCopies?: (v: string) => void }) {
  const expires = linkExpiryDays !== '';
  const limited = (copiesLimit ?? '') !== '';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <label className="flex flex-col gap-1 text-[12px]">
        Download limit
        <Select value={downloadLimit} onChange={(e) => onLimit(e.target.value)}>
          <option value="unlimited">Unlimited</option>
          <option value="1">1 download</option>
          <option value="3">3 downloads</option>
          <option value="5">5 downloads</option>
        </Select>
      </label>
      <div className="flex flex-col gap-1 text-[12px]">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={expires} onChange={(e) => onExpiry(e.target.checked ? '30' : '')} /> Access expires
        </label>
        {expires && (
          <input aria-label="Days until access expires" type="number" min={1} max={3650} step={1} value={linkExpiryDays} onChange={(e) => onExpiry(e.target.value)} className={inp} />
        )}
      </div>
      {onCopies && (
        <div className="flex flex-col gap-1 text-[12px] sm:col-span-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={limited} onChange={(e) => onCopies(e.target.checked ? '100' : '')} /> Limit the number of copies
          </label>
          {limited && (
            <>
              <input aria-label="Number of copies that can be sold" type="number" min={1} max={10000000} step={1} value={copiesLimit} onChange={(e) => onCopies(e.target.value)} className={inp} />
              <span className="text-[11px] text-gray-500">When this many copies are sold the product shows &quot;Sold out&quot;. A cancelled or refunded order gives its copy back.</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Per-sale license keys: each paid order gets its own key, valid on a limited number of devices. */
export function LicenseKeyFields({ enabled, limit, onEnabled, onLimit }: { enabled: boolean; limit: string; onEnabled: (v: boolean) => void; onLimit: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2 text-[12px]">
      <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} onChange={(e) => onEnabled(e.target.checked)} /> Give each buyer a license key</label>
      {enabled && (
        <label className="flex items-center gap-2">Devices per key
          <input type="number" min={1} max={1000} step={1} value={limit} onChange={(e) => onLimit(e.target.value)} className={`${inp} w-24`} />
        </label>
      )}
    </div>
  );
}
