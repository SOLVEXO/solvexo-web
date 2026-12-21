import { useCallback, useEffect, useRef, useState } from 'react';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { can } from '@/hooks/auth/useCan';
import { Badge, Button, Card, Input } from '@/components/comman/ui';
import { cameraScanSupported, useCodeScanner } from '@/hooks/useCodeScanner';

interface Ticket { id: string; code: string; seq: number; productName: string; holder: string | null; startsAt: string | null; venue: string | null; status: 'issued' | 'used' | 'void'; usedAt: string | null }
interface Result { result: 'ok' | 'already_used' | 'void' | 'not_found'; ticket?: Ticket }

const MESSAGE: Record<Result['result'], { text: string; tone: string }> = {
  ok: { text: 'Valid ticket. Let them in.', tone: 'text-success' },
  already_used: { text: 'Already used. Do not let them in.', tone: 'text-error' },
  void: { text: 'Cancelled (the order was refunded). Do not let them in.', tone: 'text-error' },
  not_found: { text: 'Ticket not found for this store.', tone: 'text-error' },
};

/** Door check-in + the list of every ticket sold. */
export function TicketsTab({ storeId }: { storeId: string }) {
  const base = `/api/tickets/store/${storeId}`;
  const canCheckIn = can('digital.manage' as never);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<Result | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [rows, setRows] = useState<Ticket[] | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;
  const [cameraOn, setCameraOn] = useState(false);
  const busyRef = useRef(false);
  const supportsCamera = cameraScanSupported();

  const load = useCallback(async () => {
    try {
      const res = (await client.get(base, { params: { page, limit } })) as { items: Ticket[]; total: number };
      setRows(res.items); setTotal(res.total); setError(null);
    } catch (e) { setRows([]); setError(errorMessage(e, 'Could not load tickets')); }
  }, [base, page]);
  useEffect(() => { void load(); }, [load]);

  async function checkIn(value: string = code) {
    if (!value.trim() || busyRef.current) return;
    busyRef.current = true; setBusy(true); setScanError(null);
    try {
      const res = (await client.post(`${base}/check-in`, { code: value })) as Result;
      setLast(res); setCode('');
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(res.result === 'ok' ? 80 : [120, 60, 120]);
      void load();
    } catch (e) { setScanError(errorMessage(e, 'Check-in failed')); } finally { busyRef.current = false; setBusy(false); }
  }
  const { videoRef, error: cameraError } = useCodeScanner({ active: cameraOn, onCode: (c) => { void checkIn(c); } });
  async function undo(id: string) {
    try { await client.post(`${base}/${id}/undo`, {}); setLast(null); void load(); } catch (e) { setScanError(errorMessage(e, 'Could not undo')); }
  }

  return (
    <div className="flex flex-col gap-4">
      {canCheckIn && (
        <Card padding="md">
          <h3 className="m-0 mb-1 text-[14px] font-semibold">Check in at the door</h3>
          <p className="text-[12.5px] text-slate mb-3">Type or scan the code printed under the buyer&apos;s QR code (a USB scanner types it for you). Each ticket works once.</p>
          <form className="flex flex-wrap gap-2 items-end" onSubmit={(e) => { e.preventDefault(); void checkIn(); }}>
            <div className="min-w-[240px] flex-1"><Input label="Ticket code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="TK-XXXX-XXXX-XXXX" autoFocus /></div>
            <Button type="submit" disabled={busy || !code.trim()}>{busy ? 'Checking...' : 'Check in'}</Button>
          </form>
          {supportsCamera && (
            <div className="mt-3 flex flex-col gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setCameraOn((v) => !v)}>{cameraOn ? 'Stop camera' : 'Scan with camera'}</Button>
              {cameraOn && <video ref={videoRef} playsInline muted aria-label="Camera preview" className="w-full max-h-[260px] rounded-lg bg-black object-cover" />}
              {cameraOn && <p className="m-0 text-[12px] text-slate">Keep the camera open: every ticket it sees is checked in one after another.</p>}
              {cameraError && <p role="alert" className="m-0 text-[12.5px] text-error">{cameraError}</p>}
            </div>
          )}
          {scanError && <p role="alert" className="mt-2 text-[13px] text-error">{scanError}</p>}
          {last && (
            <div role="status" className="mt-3 rounded-xl border border-bone p-3">
              <p className={`m-0 text-[15px] font-semibold ${MESSAGE[last.result].tone}`}>{MESSAGE[last.result].text}</p>
              {last.ticket && <p className="m-0 mt-1 text-[12.5px] text-slate">{last.ticket.productName} · Ticket {last.ticket.seq}{last.ticket.holder ? ` · ${last.ticket.holder}` : ''}{last.result === 'already_used' && last.ticket.usedAt ? ` · used ${new Date(last.ticket.usedAt).toLocaleString()}` : ''}</p>}
              {last.result === 'ok' && last.ticket && <button type="button" onClick={() => void undo(last.ticket!.id)} className="mt-2 text-[12px] underline text-slate">Wrong ticket? Undo</button>}
            </div>
          )}
        </Card>
      )}
      <Card padding="md">
        <h3 className="m-0 mb-2 text-[14px] font-semibold">{`Tickets sold${total ? ` (${total})` : ''}`}</h3>
        {error && <p role="alert" className="text-[13px] text-error">{error} <button type="button" className="underline" onClick={() => void load()}>Retry</button></p>}
        {rows === null && !error && <p className="text-[13px] text-slate">Loading...</p>}
        {rows?.length === 0 && !error && <p className="text-[13px] text-slate">No tickets sold yet. Switch on &quot;Sell as event ticket&quot; in a digital product.</p>}
        <ul className="flex flex-col divide-y divide-bone">
          {rows?.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-2 text-[13px]">
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate font-medium">{t.productName} · Ticket {t.seq}</p>
                <p className="m-0 text-slate">{t.holder ?? 'Guest'} · <code>{t.code}</code></p>
              </div>
              <Badge color={t.status === 'issued' ? 'green' : t.status === 'used' ? 'gray' : 'red'} size="sm">{t.status === 'issued' ? 'Not used' : t.status === 'used' ? 'Checked in' : 'Void'}</Badge>
            </li>
          ))}
        </ul>
        {total > limit && (
          <div className="mt-3 flex items-center gap-2 text-[12.5px]">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span>Page {page} of {Math.ceil(total / limit)}</span>
            <Button variant="outline" disabled={page * limit >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
