import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const run = vi.fn();
const status = vi.fn();
vi.mock('@/api/services/seo/seller/audit.service', () => ({
  apiRunSeoAudit: (...a: unknown[]) => run(...a),
  apiGetSeoAuditStatus: (...a: unknown[]) => status(...a),
  apiGetLatestSeoAudit: vi.fn(),
  apiGetSeoAuditHistory: vi.fn(),
}));

import { useRunSeoAudit } from './useSeoAudit';

beforeEach(() => { run.mockReset(); status.mockReset(); });

describe('useRunSeoAudit waits for the real outcome', () => {
  it('stays "running" while the server says running, then finishes and reloads', async () => {
    run.mockResolvedValue({ data: { queued: true } });
    status.mockResolvedValueOnce({ data: { state: 'running' } }).mockResolvedValue({ data: { state: 'idle' } });
    const done = vi.fn();
    const { result } = renderHook(() => useRunSeoAudit(done));
    await act(async () => { void result.current.runAudit('s1'); });
    await waitFor(() => expect(result.current.phase).toBe('running'));
    await waitFor(() => expect(done).toHaveBeenCalled(), { timeout: 8000 });
    expect(result.current.phase).toBe('idle');
    expect(result.current.submitting).toBe(false);
  }, 12000);

  it('reports a crashed run with its reason', async () => {
    run.mockResolvedValue({ data: { queued: true } });
    status.mockResolvedValue({ data: { state: 'failed', error: 'boom' } });
    const { result } = renderHook(() => useRunSeoAudit());
    await act(async () => { void result.current.runAudit('s1'); });
    await waitFor(() => expect(result.current.phase).toBe('failed'), { timeout: 8000 });
    expect(result.current.failure).toBe('boom');
  }, 12000);

  it('shows the start error when the server refuses', async () => {
    run.mockRejectedValue(new Error('Upgrade needed'));
    const { result } = renderHook(() => useRunSeoAudit());
    let ok = true;
    await act(async () => { ok = await result.current.runAudit('s1'); });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('Upgrade needed');
    expect(result.current.phase).toBe('idle');
  });
});
