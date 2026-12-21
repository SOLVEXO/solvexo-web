/** Shapes every store move shares (Move from Shopify, Move from WordPress): the server builds them with the same helpers. */
export type MoveStatus = 'connected' | 'queued' | 'running' | 'done' | 'failed';
export interface MoveStep { status: 'pending' | 'running' | 'done' | 'skipped' | 'failed'; seen: number; created: number; updated: number; failed: number; note: string | null }
export interface MoveProblem { step: string; ref: string; message: string }
export interface MoveStartedBy { kind: 'seller' | 'admin'; name: string | null }
export interface MoveInvites { status: 'queued' | 'sending' | 'done' | 'failed'; total: number; sent: number; failed: number; startedAt: string | null; finishedAt: string | null; error?: string | null }
/** One line of a moved store's go-live list (the server's buildGoLiveChecklist). */
export interface MoveChecklistItem {
  id: string; ok: boolean; severity: 'warning' | 'info'; label: string; detail: string;
  fix?: 'default_zone' | 'open_shipping' | 'open_payments' | 'open_settings' | 'final_sync' | 'source_address';
}
/** What the server reports next to a move (moveHealth): sync state, checkout readiness and the go-live list. */
export interface MoveHealthFields {
  sync?: { syncedUpTo: string | null; auto: boolean; switchedOver: boolean; canSyncAfterSwitch?: boolean; sourceHost: string | null };
  checkout?: { physicalProducts: number; shippingZones: number; ready: boolean };
  checklist?: MoveChecklistItem[];
  readyToSell?: boolean;
}
export interface InvitePreview { count: number; subject: string; html: string; link: string }

/** Sales Ops list: the columns every move's row has (the server's moveListCommon). */
export interface MoveListCommon {
  status: MoveStatus; stuck: boolean;
  startedAt: string | null; finishedAt: string | null; updatedAt: string | null;
  startedBy: MoveStartedBy | null;
  brought: number; notBrought: number; problems: number;
  invites: { status: string; sent: number; total: number } | null;
  caughtUpAt: string | null; error: string | null;
}
