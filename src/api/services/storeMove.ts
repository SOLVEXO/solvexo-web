/** Shapes every store move shares (Move from Shopify, Move from WordPress): the server builds them with the same helpers. */
export type MoveStatus = 'connected' | 'queued' | 'running' | 'done' | 'failed';
export interface MoveStep { status: 'pending' | 'running' | 'done' | 'skipped' | 'failed'; seen: number; created: number; updated: number; failed: number; note: string | null }
export interface MoveProblem { step: string; ref: string; message: string }
export interface MoveStartedBy { kind: 'seller' | 'admin'; name: string | null }
export interface MoveInvites { status: 'queued' | 'sending' | 'done' | 'failed'; total: number; sent: number; failed: number; startedAt: string | null; finishedAt: string | null; error?: string | null }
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
