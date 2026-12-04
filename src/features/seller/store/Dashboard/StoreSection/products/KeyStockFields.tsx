import { useCallback, useEffect, useState } from 'react';
import { apiAddKeyStock, apiGetKeyStock, parseKeyText, type KeyStockStats } from '@/api/services/keyStock';

const inp = 'w-full rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

/**
 * "Sell from a stock of keys": game keys, voucher / gift codes, software serials the seller already has.
 * Each paid order gets one key, never twice; keys are stored encrypted and are never shown here again.
 */
export function KeyStockFields({ enabled, onEnabled, storeId, productId }: { enabled: boolean; onEnabled: (v: boolean) => void; storeId?: string; productId?: string }) {
  const [stats, setStats] = useState<KeyStockStats | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const canManage = !!(storeId && productId);

  const load = useCallback(() => {
    if (!enabled || !canManage) return;
    apiGetKeyStock(storeId!, productId!).then(setStats).catch(() => setStats(null));
  }, [enabled, canManage, storeId, productId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after the request answers
  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    const keys = parseKeyText(text);
    if (!keys.length) { setMsg({ tone: 'error', text: 'Paste at least one key.' }); return; }
    setBusy(true);
    setMsg(null);
    try {
      const r = await apiAddKeyStock(storeId!, productId!, keys);
      setStats({ available: r.available, sold: r.sold, waitingForKey: r.waitingForKey });
      setText('');
      const parts = [`${r.added} added`];
      if (r.duplicates) parts.push(`${r.duplicates} duplicate skipped`);
      if (r.invalid) parts.push(`${r.invalid} invalid skipped`);
      if (r.servedWaitingOrders) parts.push(`${r.servedWaitingOrders} waiting order(s) served`);
      setMsg({ tone: 'ok', text: parts.join(' · ') });
    } catch (e: unknown) {
      setMsg({ tone: 'error', text: (e as { message?: string })?.message || 'Could not add the keys. Try again.' });
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setMsg({ tone: 'error', text: 'File is too large (max 2 MB).' }); return; }
    const content = await file.text();
    setText((t) => (t ? t + '\n' : '') + content);
  };

  return (
    <div className="flex flex-col gap-2 text-[12px]">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={enabled} onChange={(e) => onEnabled(e.target.checked)} /> Sell from a stock of keys (game keys, voucher codes, serials)
      </label>
      {enabled && (
        <div className="rounded-xl border border-bone p-3 flex flex-col gap-2">
          <p className="m-0 text-slate">Each paid order gets one key from your stock, and never the same key twice. Buyers can buy one at a time. When the stock runs out the product cannot be bought until you add more.</p>
          {!canManage && <p className="m-0 font-medium">Save the product first, then come back here to add your keys.</p>}
          {canManage && (
            <>
              <div className="flex flex-wrap gap-4 text-[12.5px]" aria-live="polite">
                <span><b>{stats?.available ?? '–'}</b> ready to sell</span>
                <span><b>{stats?.sold ?? '–'}</b> sold</span>
                {!!stats?.waitingForKey && <span className="text-warning"><b>{stats.waitingForKey}</b> paid order(s) waiting for a key</span>}
              </div>
              <textarea aria-label="Keys, one per line" value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={'One key per line\nXXXXX-XXXXX-XXXXX\nYYYYY-YYYYY-YYYYY'} className={`${inp} px-3 py-2 font-mono`} />
              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer font-medium text-brand-orange">
                  Load from a .txt / .csv file
                  <input type="file" accept=".txt,.csv,text/plain,text/csv" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                <button type="button" disabled={busy || !text.trim()} onClick={() => void submit()} className="rounded-lg bg-carbon px-3 py-1.5 text-white disabled:opacity-50">{busy ? 'Adding…' : 'Add keys'}</button>
                {msg && <span role="status" className={msg.tone === 'ok' ? 'text-success' : 'text-error'}>{msg.text}</span>}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
