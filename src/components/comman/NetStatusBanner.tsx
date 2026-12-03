import { useNetStatus } from '@/utils/netStatus';
import { flushQueue } from '@/utils/offlineQueue';

/**
 * Small notice at the bottom of the screen when the connection is bad. It never blocks the page:
 * offline, slow (being retried), showing the saved copy, or changes waiting to be sent.
 * Shown only after a short delay so a single slow request does not flash it.
 */
export function NetStatusBanner() {
  const net = useNetStatus();
  // Only for a real problem the person must know about: no internet at all, or changes waiting on this device. A merely slow connection shows nothing.
  const wants = net.offline || net.pending > 0;
  if (!wants) return null;
  // Offline / waiting changes show at once; a merely slow connection appears after a moment so one slow request never flashes it.
  const urgent = net.offline || net.pending > 0;

  let text: string;
  if (net.offline) text = net.pending > 0 ? `You are offline. ${net.pending} change${net.pending === 1 ? '' : 's'} saved on this device.` : 'You are offline. Showing what was saved on this device.';
  else if (net.pending > 0) text = `${net.pending} change${net.pending === 1 ? '' : 's'} waiting to be sent.`;
  else if (net.retrying) text = 'Slow connection. Trying again...';
  else if (net.savedCopy) text = 'Connection problem. Showing your last saved data.';
  else text = 'Your connection is slow.';

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)', zIndex: 2147483000,
        maxWidth: 'min(92vw, 460px)', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderRadius: 999,
        background: '#1f2937', color: '#fff', font: '500 13px/1.3 system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        boxShadow: '0 6px 24px rgba(0,0,0,.25)', pointerEvents: 'auto', animation: `sx-net-in .2s ease ${urgent ? 0 : 1.2}s both`,
      }}
    >
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: 999, flex: 'none', background: net.offline ? '#f87171' : '#fbbf24' }} />
      <span>{text}</span>
      {net.pending > 0 && !net.offline && (
        <button
          type="button"
          onClick={() => { void flushQueue(); }}
          style={{ flex: 'none', border: 0, borderRadius: 999, padding: '4px 10px', background: '#fff', color: '#1f2937', font: '600 12px system-ui', cursor: 'pointer', minHeight: 0 }}
        >
          Send now
        </button>
      )}
    </div>
  );
}
