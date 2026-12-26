import { inStoreZone } from '@/utils/storeTimeZone';
import { useState } from 'react';
import { History, Loader2, RotateCcw } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { apiGetBrandKitHistory, apiRestoreBrandKit, type BrandKitHistoryEntry } from '@/api/services/storeTheme';

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, inStoreZone(d, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
};

function Swatch({ color, label }: { color: string | null | undefined; label: string }) {
  return <span title={`${label} ${color ?? ''}`} aria-label={`${label} ${color ?? 'none'}`} className="inline-block size-5 rounded-full border border-bone" style={{ background: color || 'transparent' }} />;
}

/**
 * The last few Brand Kits this store saved before the current one. Restoring one puts it into the draft
 * (like any other Brand Kit save) and keeps the kit it replaces here, so a restore can be undone too.
 */
export function KitHistoryCard({ storeId, installedId, refreshKey, blocked, onRestored }: {
  storeId: string;
  installedId: string;
  /** Changes whenever the saved kit changes, so the list reloads after every save. */
  refreshKey: string;
  /** True while the page has unsaved edits: restoring would silently throw them away. */
  blocked: boolean;
  onRestored: () => void;
}) {
  const toast = useToast();
  const { data, error, loading, retry } = useKeyedLoad(() => apiGetBrandKitHistory(storeId).then(r => r.data), `${storeId}:${refreshKey}`);
  const [busy, setBusy] = useState<string | null>(null);

  const restore = async (entry: BrandKitHistoryEntry) => {
    setBusy(entry.savedAt);
    try {
      await apiRestoreBrandKit(storeId, entry.savedAt, installedId);
      toast.success('Earlier Brand Kit restored to your draft. Publish from Customize when you are ready.');
      onRestored();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not restore that version.');
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <p className="m-0 text-[12.5px] text-slate" role="status">Loading earlier versions...</p>;
  if (error) {
    return (
      <div role="alert" className="flex items-center gap-3 text-[12.5px] text-[#B3413A]">
        <span>{error}</span>
        <button type="button" onClick={retry} className="px-3 py-1.5 rounded-lg border border-bone bg-white text-[12px] font-semibold text-charcoal cursor-pointer">Retry</button>
      </div>
    );
  }
  if (!data || data.length === 0) {
    return <p className="m-0 text-[12.5px] text-slate">No earlier versions yet. Each time you save a changed Brand Kit, the previous one is kept here (last 10).</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {blocked && <p className="m-0 text-[12px] text-[#B45309] font-semibold">Save or discard your current changes first, then you can restore an earlier version.</p>}
      <ul className="m-0 p-0 list-none flex flex-col gap-2">
        {data.map(entry => (
          <li key={entry.savedAt} className="flex items-center gap-3 flex-wrap rounded-lg border border-bone bg-white px-3 py-2">
            <History size={15} className="text-slate shrink-0" aria-hidden />
            <span className="text-[12.5px] font-semibold text-charcoal min-w-0">{when(entry.savedAt)}</span>
            <span className="flex items-center gap-1.5">
              <Swatch color={entry.kit.primaryColor} label="Main colour" />
              <Swatch color={entry.kit.accentColor} label="Second colour" />
              <Swatch color={entry.kit.bgColor} label="Background" />
            </span>
            {(entry.kit.font || entry.kit.headingFont) && (
              <span className="text-[12px] text-slate truncate min-w-0">{[entry.kit.headingFont, entry.kit.font].filter(Boolean).join(' / ')}</span>
            )}
            <button
              type="button" disabled={blocked || busy !== null} onClick={() => void restore(entry)}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bone bg-white text-[12px] font-semibold text-charcoal cursor-pointer disabled:opacity-50"
            >
              {busy === entry.savedAt ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <RotateCcw size={13} aria-hidden />} Restore
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
