import { useCallback, useEffect, useMemo, useState } from 'react';
import { planBankTransferApi, type BankPayment, type BankTransferOverview, type ReceiptTyped } from '@/api/services/planBankTransfer';

/**
 * Paying the Solvexo plan by bank transfer for one store: the overview (account, PKR prices, open + past payments) and
 * the actions on it. Shared by Settings → Plan & billing and the plan checkout. A null store loads nothing.
 */
export function usePlanBankTransfer(storeId: string | null) {
  const api = useMemo(() => (storeId ? planBankTransferApi(storeId) : null), [storeId]);
  const [data, setData] = useState<BankTransferOverview | null>(null);
  const [loadError, setLoadError] = useState('');
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(n => n + 1), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!api) return;
    let cancelled = false;
    api.overview()
      .then(res => { if (!cancelled) { setData(res); setLoadError(''); } })
      .catch(err => { if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not load bank transfer details.'); });
    return () => { cancelled = true; };
  }, [api, nonce]);

  const run = useCallback(async <T,>(key: string, fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(key); setActionError('');
    try { return await fn(); } catch (err) { setActionError(err instanceof Error ? err.message : 'Something went wrong. Please try again.'); return undefined; } finally { setBusy(null); }
  }, []);

  const start = (planId: string) => run(`plan-${planId}`, async () => { await api!.request(planId); reload(); });
  const cancel = (paymentId: string) => run('cancel', async () => { await api!.cancel(paymentId); reload(); });
  /** Uploads the receipt; resolves to the updated payment (undefined when the upload failed — actionError says why). */
  const submit = (payment: BankPayment, file: File, typed: ReceiptTyped) =>
    run('receipt', async () => { const res = await api!.submitReceipt(payment._id, file, typed); reload(); return res; });

  return { data, loadError, reload, busy, actionError, setActionError, run, start, cancel, submit };
}

export type PlanBankTransferState = ReturnType<typeof usePlanBankTransfer>;
