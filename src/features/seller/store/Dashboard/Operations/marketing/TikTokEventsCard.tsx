import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Input } from '@/components/comman/ui';
import { PasswordField } from '@/components/comman/ui/PasswordField';
import { errorMessage } from '@/api/errorMessage';
import { apiClearTikTokEvents, apiGetTikTokEvents, apiSaveTikTokEvents, type TikTokEventsStatus } from '@/api/services/trackingPixels';

/** TikTok Events API: the store's server also reports each purchase, so a sale is counted even when an ad blocker stops the pixel.
 *  Same rules as the Meta card: only for visitors who accepted marketing cookies, customer details hashed before they are sent,
 *  and TikTok counts the sale once (browser and server share the same event name and id). */
export function TikTokEventsCard({ storeId, hasPixelId }: { storeId: string; hasPixelId: boolean }) {
  const [status, setStatus] = useState<TikTokEventsStatus | null>(null);
  const [loadError, setLoadError] = useState('');
  const [token, setToken] = useState('');
  const [testCode, setTestCode] = useState('');
  const [busy, setBusy] = useState<'save' | 'toggle' | 'clear' | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const apply = useCallback((s: TikTokEventsStatus) => { setStatus(s); setTestCode(s.testEventCode ?? ''); setToken(''); }, []);

  const load = useCallback(() => {
    setLoadError('');
    apiGetTikTokEvents(storeId).then(r => apply(r.data)).catch(e => setLoadError(errorMessage(e)));
  }, [storeId, apply]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- same fetch-on-mount pattern as the rest of this page
  useEffect(() => { load(); }, [load]);

  async function run(kind: 'save' | 'toggle' | 'clear', fn: () => Promise<{ data: TikTokEventsStatus }>, ok: string) {
    setBusy(kind); setMessage(null);
    try { const r = await fn(); apply(r.data); setMessage({ kind: 'ok', text: ok }); } catch (e) { setMessage({ kind: 'error', text: errorMessage(e) }); } finally { setBusy(null); }
  }

  const testing = !!status?.testEventCode;

  return (
    <div className="bg-white border border-bone rounded-[10px] px-[22px] py-5 flex flex-col gap-3.5 max-w-[560px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-bold text-carbon">TikTok: count sales from our server too</p>
          <p className="text-[12.5px] text-slate mt-0.5">
            TikTok&apos;s Events API. Your store also tells TikTok about each sale, so it is still counted when an ad blocker stops the pixel. It only runs for visitors who accepted marketing cookies, customer details are hashed before they are sent, and TikTok counts each sale once.
          </p>
        </div>
        {status && <Badge color={status.enabled ? 'green' : 'gray'} size="sm">{status.enabled ? (testing ? 'On (test mode)' : 'On') : 'Off'}</Badge>}
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 bg-error-bg border border-bone rounded-[10px] px-4 py-3">
          <p className="text-[12px] text-error">{loadError}</p>
          <Button variant="outline" onClick={load}>Retry</Button>
        </div>
      )}

      {!hasPixelId && <p className="text-[12px] text-error">Add and save your TikTok Pixel ID above first. This needs the same pixel.</p>}

      {status && (
        <>
          <ol className="m-0 list-decimal pl-5 text-[12px] text-slate leading-[1.6]">
            <li>In TikTok Events Manager, open your pixel, then Settings → Events API → Generate access token.</li>
            <li>Paste the token below and save it.</li>
            <li>First paste the Test events code, place a test order and check it shows in the Test events tab (and shows once, not twice). Then clear the code and switch it on for real. This is new, so please do not skip the test.</li>
          </ol>

          <div>
            <label htmlFor="tt-token" className="text-xs font-medium text-graphite mb-[5px] block">Access token</label>
            <PasswordField
              id="tt-token"
              value={token}
              onChange={e => setToken(e.target.value)}
              autoComplete="off"
              placeholder={status.hasToken ? `Saved, ends in ${status.tokenLast4 ?? '····'}` : 'Paste the access token'}
              className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white"
            />
            {status.hasToken && <p className="m-0 mt-1 text-[11.5px] text-slate">A token is saved. Paste a new one only if you want to replace it.</p>}
          </div>
          <Input label="Test events code (optional)" value={testCode} onChange={e => setTestCode(e.target.value)} placeholder="TEST12345" maxLength={40} />

          {message && <p role={message.kind === 'error' ? 'alert' : 'status'} className={`text-[12px] ${message.kind === 'error' ? 'text-error' : 'text-success'}`}>{message.text}</p>}

          <div className="flex flex-wrap gap-2">
            <Button
              loading={busy === 'save'}
              disabled={busy !== null || (!token.trim() && testCode.trim() === (status.testEventCode ?? ''))}
              onClick={() => void run('save', () => apiSaveTikTokEvents(storeId, { ...(token.trim() ? { accessToken: token.trim() } : {}), testEventCode: testCode.trim() }), 'Saved.')}
            >Save</Button>
            <Button
              variant="outline"
              loading={busy === 'toggle'}
              disabled={busy !== null || (!status.enabled && (!status.hasToken || !hasPixelId))}
              onClick={() => void run('toggle', () => apiSaveTikTokEvents(storeId, { enabled: !status.enabled }), status.enabled ? 'Switched off.' : 'Switched on.')}
            >{status.enabled ? 'Switch off' : 'Switch on'}</Button>
            {status.hasToken && (
              <Button variant="outline" loading={busy === 'clear'} disabled={busy !== null} onClick={() => void run('clear', () => apiClearTikTokEvents(storeId), 'Token removed and switched off.')}>Remove token</Button>
            )}
          </div>

          {status.enabled && (
            <p className="text-[12px] text-slate">
              Last 7 days: {status.last7Days.sent} sent{status.last7Days.failed > 0 ? `, ${status.last7Days.failed} failed` : ''}.
              {status.lastError ? ` Last error: ${status.lastError}` : ''}
              {testing ? ' Test mode is on: these sales only show in the Test events tab until you clear the code.' : ''}
            </p>
          )}
        </>
      )}
    </div>
  );
}
