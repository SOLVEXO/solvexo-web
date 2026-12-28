import client from '../client';

/** `store` = theme, discount and wholesale catalog changes (launches and events only). */
export type ExperimentKind = 'section' | 'theme_settings' | 'store';
export interface RolloutChanges { themeId?: string | null; discounts?: { id: string; type: 'automatic' | 'code'; on: boolean }[]; catalogs?: { id: string; on: boolean }[] }
export type ExperimentStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'stopped';
export type RolloutType = 'launch' | 'event' | 'experiment';
export type OverrideValue = string | number | boolean;
export interface ExperimentRow {
  _id: string;
  name: string;
  kind: ExperimentKind;
  status: ExperimentStatus;
  /** Missing on rollouts made before types existed: those are experiments. */
  rolloutType?: RolloutType;
  startAt?: string | null;
  endAt?: string | null;
  changes?: RolloutChanges | null;
  trafficPercent: number;
  splitB: number;
  sectionId: string | null;
  variantBName: string;
  overrides: Record<string, OverrideValue>;
  startedAt: string | null;
  stoppedAt: string | null;
  winner: 'a' | 'b' | null;
  appliedAt: string | null;
}
export interface ExperimentInput { kind?: ExperimentKind; rolloutType?: RolloutType; startAt?: string | null; endAt?: string | null; changes?: RolloutChanges; name: string; trafficPercent?: number; splitB?: number; sectionId?: string; variantBName?: string; overrides?: Record<string, OverrideValue> }
export interface VariantResult { visits: number; addedToCart: number; reachedCheckout: number; orders: number; conversionRate: number; metrics?: Record<MetricName, { rate: number; range: [number, number] }> }
export type MetricName = 'conversion' | 'bounce' | 'addedToCart' | 'reachedCheckout';
export interface ExperimentResults {
  experimentId: string;
  status: ExperimentStatus;
  rolloutType?: RolloutType;
  winner: 'a' | 'b' | null;
  startedAt: string | null;
  variants: { a: VariantResult; b: VariantResult };
  verdict: 'not_enough_data' | 'inconclusive' | 'leaning' | 'likely';
  z: number | null;
  p: number | null;
  leader: 'a' | 'b' | null;
}

const base = (storeId: string) => `/api/experiments/${storeId}`;
export const apiListExperiments = (storeId: string) => client.get(base(storeId)) as Promise<ExperimentRow[]>;
export const apiCreateExperiment = (storeId: string, body: ExperimentInput) => client.post(base(storeId), body) as Promise<ExperimentRow>;
export const apiUpdateExperiment = (storeId: string, id: string, body: Partial<ExperimentInput>) => client.patch(`${base(storeId)}/${id}`, body) as Promise<ExperimentRow>;
export const apiDeleteExperiment = (storeId: string, id: string) => client.delete(`${base(storeId)}/${id}`) as Promise<{ success: boolean }>;
/** `apply` (stop only): true keeps the change for everyone, false rolls it back. */
export const apiExperimentAction = (storeId: string, id: string, action: 'start' | 'pause' | 'resume' | 'stop', apply?: boolean) =>
  (apply === undefined ? client.post(`${base(storeId)}/${id}/${action}`) : client.post(`${base(storeId)}/${id}/${action}`, { apply })) as Promise<ExperimentRow>;
export const apiExperimentWinner = (storeId: string, id: string, winner: 'a' | 'b') => client.post(`${base(storeId)}/${id}/winner`, { winner }) as Promise<ExperimentRow>;
export const apiExperimentResults = (storeId: string, id: string) => client.get(`${base(storeId)}/${id}/results`) as Promise<ExperimentResults>;

export const apiExperimentPreviewLink = (storeId: string, id: string) => client.post(`${base(storeId)}/${id}/preview-link`) as Promise<{ url: string; expiresAt: string }>;

// ── storefront (anonymous) ──
export interface ExperimentAssignment { experimentId: string; kind: ExperimentKind; sectionId: string | null; variant: 'a' | 'b' | 'winner'; overrides: Record<string, OverrideValue>; themeId?: string | null }
export const apiExperimentAssignments = (storeId: string, bucketId?: string, preview?: string) =>
  client.get(`/api/public/experiments/${storeId}/assignments`, { params: { ...(bucketId ? { visitorId: bucketId } : {}), ...(preview ? { preview } : {}) } }) as Promise<ExperimentAssignment[]>;
export const apiExperimentExposure = (storeId: string, body: { sessionId: string; visitorId: string; bucketId?: string; experimentId: string }) =>
  client.post(`/api/public/experiments/${storeId}/exposure`, body) as Promise<{ recorded: boolean }>;
