import client from '../client';
import type { BulkImportData } from './bulkImport';
import { apiGetStoreEntitlements } from './platformPlans';

/**
 * Visual Bulk Product Editor — API layer.
 *
 * The grid never persists products itself: it serialises its rows to the SAME
 * product CSV the importer already understands, then either
 *   • dry-runs it  (`POST .../import` with `dryRun=true`) for the inline
 *     validation / preview, or
 *   • queues it    (`POST .../import-jobs`) as a background job that reuses the
 *     exact same `importProductsCsv` engine server-side.
 *
 * So there is ONE persistence path (the import engine) and ONE validation path.
 */

const BASE = (storeId: string) => `/api/products/store-products/${storeId}`;

// ── Import job (background) ────────────────────────────────────────────────────

export type ImportJobStatus = 'queued' | 'processing' | 'done' | 'failed';

export interface ImportJobFailedRow {
  row: number;
  error: string;
  values?: Record<string, string>;
}

export interface ImportJob {
  /** Server id of the job row (backend `toSummary` exposes it as `jobId`). */
  jobId: string;
  storeId?: string;
  status: ImportJobStatus;
  total: number;
  processed: number;
  created: number;
  updated: number;
  skipped: number;
  failedCount: number;
  failedRows: ImportJobFailedRow[];
  warnings: string[];
  fileName?: string | null;
  error?: string | null;
  idempotencyKey?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateImportJobOptions {
  /** Stable key so a retried request never double-imports (unique per store). */
  idempotencyKey?: string;
  /** true = the CSV's SKUs that already exist update that variant. */
  updateVariant?: boolean;
  /** true = allow adding new variants to an existing handle. */
  addVariant?: boolean;
}

/** Queue a background import job from CSV text. Returns the created job (HTTP 201). */
export function apiCreateProductImportJob(storeId: string, csv: string, fileName: string, opts: CreateImportJobOptions = {}) {
  const form = new FormData();
  form.append('file', new Blob([csv], { type: 'text/csv' }), fileName || 'products.csv');
  if (opts.idempotencyKey) form.append('idempotencyKey', opts.idempotencyKey);
  form.append('updateVariant', opts.updateVariant === false ? 'false' : 'true');
  form.append('addVariant', opts.addVariant === false ? 'false' : 'true');
  return client.post<never, { success: boolean; message: string; data: ImportJob }>(
    `${BASE(storeId)}/import-jobs`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
}

export function apiGetProductImportJob(storeId: string, jobId: string) {
  return client.get<never, { success: boolean; data: ImportJob }>(`${BASE(storeId)}/import-jobs/${jobId}`);
}

export function apiListProductImportJobs(storeId: string, limit = 20) {
  return client.get<never, { success: boolean; data: ImportJob[] }>(`${BASE(storeId)}/import-jobs`, {
    params: { limit },
  });
}

/** Re-queue a failed/done job (deterministic failures fail again; nothing is duplicated). */
export function apiRetryProductImportJob(storeId: string, jobId: string) {
  return client.post<never, { success: boolean; data: ImportJob }>(`${BASE(storeId)}/import-jobs/${jobId}/retry`, {});
}

// ── Dry-run preview (synchronous, saves nothing) ───────────────────────────────

/** Validate CSV text WITHOUT saving anything. Returns counts + per-row errors. */
export function apiPreviewProductsCsv(storeId: string, csv: string, fileName = 'products.csv') {
  const form = new FormData();
  form.append('file', new Blob([csv], { type: 'text/csv' }), fileName);
  form.append('dryRun', 'true');
  return client.post<never, { success: boolean; message: string; data: BulkImportData }>(
    `${BASE(storeId)}/import`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 },
  );
}

// ── Plan limits + categories (pre-flight) ──────────────────────────────────────

export interface PlanLimit {
  limit: number; // -1 = unlimited
  used: number;
  allowed: boolean;
}

/** Plan-limit pre-check so the editor can refuse BEFORE importing (never partial). */
export async function apiGetProductPlanLimit(storeId: string): Promise<PlanLimit | null> {
  const res = await apiGetStoreEntitlements(storeId);
  return res.data?.maxProducts ?? null;
}