import { useEffect, useState } from 'react';
import { useOfflineSave } from '@/utils/offlineStoreSync';
import { isOfflineSyncFrame } from '@/utils/offlineSyncFrame';

/**
 * Small notice inside a store while it is being saved for offline use (an installed app or a device that saved it before):
 * progress while it runs, then a short "saved" confirmation. Never inside the hidden saving frames, and not on the
 * "Offline store" page, which shows its own progress.
 */
export function OfflineSaveChip() {
  const save = useOfflineSave();
  const [dismissed, setDismissed] = useState(false);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    if (!save.finishedAt) return;
    const show = setTimeout(() => setShowDone(true), 0);
    const hide = setTimeout(() => setShowDone(false), 4500);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [save.finishedAt]);

  if (typeof window === 'undefined' || isOfflineSyncFrame() || window.location.pathname === '/offline-catalog' || dismissed) return null;
  if (!save.running && !showDone) return null;

  const pct = save.total > 0 ? Math.round((save.done / save.total) * 100) : 0;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed', insetInlineStart: 12, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)', zIndex: 2147482000, maxWidth: 'min(86vw, 320px)',
        display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 14, background: '#111827', color: '#fff',
        font: '500 12.5px/1.3 system-ui, -apple-system, Segoe UI, Roboto, sans-serif', boxShadow: '0 6px 24px rgba(0,0,0,.25)',
      }}
    >
      {save.running ? (
        <>
          <span style={{ flex: 1 }}>
            Saving this store for offline use{save.total ? ` ${pct}%` : '...'}
            <span style={{ display: 'block', height: 3, borderRadius: 3, background: 'rgba(255,255,255,.25)', marginTop: 6, overflow: 'hidden' }}>
              <span style={{ display: 'block', height: '100%', width: `${pct}%`, background: '#4ade80', transition: 'width .3s' }} />
            </span>
          </span>
          <button type="button" aria-label="Hide" onClick={() => setDismissed(true)} style={{ border: 0, background: 'none', color: '#fff', cursor: 'pointer', fontSize: 16, minHeight: 0, padding: 2 }}>x</button>
        </>
      ) : (
        <span>Saved. This store now opens without internet.</span>
      )}
    </div>
  );
}
