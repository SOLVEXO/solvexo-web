import { inStoreZone } from '@/utils/storeTimeZone';
import { useRef, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiCheckInBooking, apiUndoBookingCheckIn, type CheckInResult } from '@/api/services/bookings';
import { Button, Input } from '@/components/comman/ui';
import { money } from './money';

/** Door check-in: type or scan the code the customer shows (BK-XXXX-XXXX). A USB scanner types the code and presses Enter. */
export function CheckInBox({ storeId, onChanged }: { storeId: string; onChanged?: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement | null>(null);

  async function submit() {
    const text = code.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await apiCheckInBooking(storeId, text));
      setCode('');
      onChanged?.();
    } catch (e) {
      setResult(null);
      setError(errorMessage(e, 'Could not check this code. Try again.'));
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  async function undo(id: string) {
    setBusy(true);
    try {
      await apiUndoBookingCheckIn(storeId, id);
      setResult(null);
      onChanged?.();
    } catch (e) {
      setError(errorMessage(e, 'Could not undo this check-in.'));
    } finally {
      setBusy(false);
    }
  }

  const tone = !result ? '' : result.result === 'ok' ? 'border-green-300 bg-green-50 text-green-900' : result.result === 'already_used' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-red-300 bg-red-50 text-red-900';
  const b = result && result.result !== 'not_found' ? result.booking : null;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div className="min-w-[220px] flex-1">
          <Input ref={input} label="Check in a client" placeholder="BK-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" maxLength={20} />
        </div>
        <Button type="submit" disabled={busy || !code.trim()}>{busy ? 'Checking…' : 'Check in'}</Button>
      </form>
      <p className="m-0 mt-2 text-xs text-gray-500">The client finds this code in their confirmation page. A scanner works too.</p>
      {error && <p role="alert" className="m-0 mt-3 text-sm text-red-700">{error}</p>}
      {result && (
        <div role="status" aria-live="polite" className={`mt-3 rounded-lg border p-3 text-sm ${tone}`}>
          {result.result === 'not_found' && <b>Code not found. Check it and try again.</b>}
          {result.result === 'void' && <b>Not valid: this booking is "{result.status.replace(/_/g, ' ')}".</b>}
          {result.result === 'ok' && <b>Checked in.</b>}
          {result.result === 'already_used' && <b>Already checked in{result.booking.checkedInAt ? ` at ${new Date(result.booking.checkedInAt).toLocaleTimeString(undefined, inStoreZone(result.booking.checkedInAt))}` : ''}.</b>}
          {b && (
            <div className="mt-1">
              {b.serviceName ?? 'Appointment'} · {new Date(b.date).toLocaleDateString(undefined, { timeZone: 'UTC' })} · {b.startTime}-{b.endTime}
              {b.customerName ? ` · ${b.customerName}` : ''}
              {(b.partySize ?? 1) > 1 ? ` · ${b.partySize} people` : ''}
              {(b.balanceDue ?? 0) > 0 && <div className="mt-1 font-semibold">Still to pay: {money(b.balanceDue ?? 0, b.currency ?? 'USD')}</div>}
            </div>
          )}
          {result.result === 'ok' && b && <div className="mt-2"><Button size="xs" variant="outline" disabled={busy} onClick={() => void undo(b.id)}>Wrong person? Undo</Button></div>}
        </div>
      )}
    </div>
  );
}
