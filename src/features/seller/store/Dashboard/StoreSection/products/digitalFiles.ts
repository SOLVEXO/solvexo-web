import type { PrivateUploadData } from '@/components/comman/ui';

export interface DigitalFileRow {
  url: string;
  name: string;
  size: number | null;
  mimeType: string | null;
  label: string;
  version: string;
  stampPdf: boolean;
  /** video / audio the buyer can only play (no download). */
  streamOnly: boolean;
  /** From the upload just now; not saved. */
  warning?: string;
}

export interface AccessLinkRow { label: string; url: string }

/** Server links -> editor rows. */
export const linksFromServer = (links: { label?: string; url?: string; position?: number }[] | undefined): AccessLinkRow[] =>
  (links ?? []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0)).map((l) => ({ label: l.label ?? '', url: l.url ?? '' }));

/** Blank rows are dropped; the server validates the rest (https only, public hosts). */
export const linksPayload = (rows: AccessLinkRow[]) =>
  rows.filter((r) => r.label.trim() || r.url.trim()).map((r) => ({ label: r.label.trim(), url: r.url.trim() }));

export const rowFromUpload = (u: PrivateUploadData): DigitalFileRow => ({
  url: u.publicId, name: u.fileName, size: u.fileSize ?? null, mimeType: u.mimeType ?? null, label: '', version: '', stampPdf: false, streamOnly: false, ...(u.warning ? { warning: u.warning } : {}),
});

interface ServerFile { url: string; name: string; size?: number | null; mimeType?: string | null; label?: string | null; version?: string | null; stampPdf?: boolean; streamOnly?: boolean; archived?: boolean; position?: number }

/** Server file entries (archived ones are hidden, sorted by `position`) -> editor rows. */
export function rowsFromServer(files: ServerFile[] | undefined): DigitalFileRow[] {
  return (files ?? [])
    .filter((f) => !f.archived)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((f) => ({ url: f.url, name: f.name, size: f.size ?? null, mimeType: f.mimeType ?? null, label: f.label ?? '', version: f.version ?? '', stampPdf: !!f.stampPdf, streamOnly: !!f.streamOnly }));
}

export const filesPayload = (rows: DigitalFileRow[]) =>
  rows.map((r) => ({ url: r.url, name: r.name, size: r.size, mimeType: r.mimeType, label: r.label || null, version: r.version || null, stampPdf: r.stampPdf, streamOnly: r.streamOnly }));
