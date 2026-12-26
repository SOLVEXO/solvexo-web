import { Select } from '@/components/comman/ui';
import type { DigitalFileRow } from './digitalFiles';

const inp = 'w-full h-9 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

export interface PreviewChoice { fileUrl: string; pages: string; watermark: string }

const previewable = (mime: string) => mime === 'application/pdf' || /^(image|video|audio)\//.test(mime);

/** Which file is previewed, how many PDF pages, and the words written across it. */
export function DigitalPreviewFields({ files, value, onChange }: {
  files: DigitalFileRow[]; value: PreviewChoice; onChange: (v: PreviewChoice) => void;
}) {
  const options = files.filter((f) => previewable(f.mimeType ?? ''));
  const chosen = options.find((f) => f.url === value.fileUrl) ?? options[0];
  if (!chosen) {
    return <p role="note" className="m-0 text-[12px] text-warning">Add a PDF, image, video or audio file to show a preview.</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
      <label className="flex flex-col gap-1 text-[12px] font-medium sm:col-span-2">
        File to preview
        <Select value={chosen.url} onChange={(e) => onChange({ ...value, fileUrl: e.target.value })}>
          {options.map((f) => <option key={f.url} value={f.url}>{f.label || f.name}</option>)}
        </Select>
      </label>
      {chosen.mimeType === 'application/pdf' && (
        <label className="flex flex-col gap-1 text-[12px] font-medium">
          Pages shown (1–10)
          <input type="number" min={1} max={10} step={1} value={value.pages} placeholder="3" className={inp}
            onChange={(e) => onChange({ ...value, pages: e.target.value })} />
        </label>
      )}
      {!(chosen.mimeType ?? '').startsWith('audio/') && (
        <label className="flex flex-col gap-1 text-[12px] font-medium">
          Watermark text
          <input value={value.watermark} maxLength={40} placeholder="Your store name" className={inp}
            onChange={(e) => onChange({ ...value, watermark: e.target.value })} />
        </label>
      )}
    </div>
  );
}
