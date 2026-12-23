import client from '../client';

/**
 * Shared bulk-import API (see backend `common/bulk-import`). Every module that
 * supports "download a template → fill it → upload it" exposes the same two
 * routes next to each other:
 *   GET  <base>/import-template  → { data: { filename, csv, columns[] } }
 *   POST <base>/import           → multipart `file`, → { message, data: BulkImportData }
 * so this service only needs the base path.
 */

export interface BulkTemplateColumn {
  key: string;
  required: boolean;
  description: string;
  example: string;
}

export interface BulkTemplate {
  filename: string;
  csv: string;
  columns: BulkTemplateColumn[];
}

export interface BulkRowFailure {
  row: number;
  error: string;
  values: Record<string, string>;
}

export interface BulkImportData {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  failedCount: number;
  failed: BulkRowFailure[];
  skippedRows: { row: number; note: string }[];
  /** Updated rows with "Field: before → after" lines. */
  changedRows?: { row: number; changes: string[] }[];
  columns: string[];
  /** Optional lines for the result screen (e.g. "Tax Exempt is not used yet"). */
  notices?: string[];
  /** Non-blocking problems the seller should review (e.g. "Row 4 — image link broken"). */
  warnings?: string[];
  /** A big file is imported in the background: poll `apiGetBulkImportJob(basePath, jobId)` until it is done. */
  queued?: boolean;
  jobId?: string;
}

export interface BulkImportJob {
  jobId: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  total: number;
  created: number;
  updated: number;
  skipped: number;
  failedCount: number;
  failedRows: { row: number; error: string; values?: Record<string, string> }[] | null;
  warnings: string[] | null;
  error: string | null;
}

/** GET <base>/import-jobs/:jobId — progress of a background import. */
export function apiGetBulkImportJob(basePath: string, jobId: string) {
  return client.get<never, { success: boolean; data: BulkImportJob }>(`${basePath}/import-jobs/${jobId}`);
}

export function apiGetImportTemplate(basePath: string, simple = false, path = 'import-template') {
  return client.get<never, { success: boolean; data: BulkTemplate }>(
    `${basePath}/${path}`,
    { params: simple ? { simple: 'true' } : undefined },
  );
}

/** Excel (.xlsx) template, returned as base64 inside JSON (the client only unwraps JSON). */
export function apiGetImportTemplateXlsx(basePath: string, simple = false, path = 'import-template-xlsx') {
  return client.get<never, { success: boolean; data: { filename: string; xlsxBase64: string } }>(
    `${basePath}/${path}`,
    { params: simple ? { simple: 'true' } : undefined },
  );
}

export function apiRunBulkImport(basePath: string, file: File, extraFields?: Record<string, string>, path = 'import') {
  const formData = new FormData();
  formData.append('file', file);
  if (extraFields) for (const [k, v] of Object.entries(extraFields)) formData.append(k, v);
  return client.post<never, { success: boolean; message: string; data: BulkImportData }>(
    `${basePath}/${path}`,
    formData,
    // Rows are saved one by one server-side, so this can outlast the default 15 s.
    { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 300_000 },
  );
}

/** Dry-run: validates the file and returns counts + errors WITHOUT saving anything. */
export function apiPreviewBulkImport(basePath: string, file: File, extraFields?: Record<string, string>, path = 'import') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('dryRun', 'true');
  if (extraFields) for (const [k, v] of Object.entries(extraFields)) formData.append(k, v);
  return client.post<never, { success: boolean; message: string; data: BulkImportData }>(
    `${basePath}/${path}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 300_000 },
  );
}
