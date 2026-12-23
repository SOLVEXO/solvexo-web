import { useEffect, useState } from 'react';
import { Loader2, Store as StoreIcon } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/comman/ui';
import {
  apiListThemeCatalog, apiApplyThemeDefinition, apiInstallCatalogLiquid, apiUpdateCatalogLiquid,
  THEME_CATALOG_CATEGORY_LABELS, type ThemeDefinition,
} from '@/api/services/themeCatalog';
import type { StoreThemeData } from '@/api/services/storeTheme';
import { ConfirmDialog } from '../builder/ConfirmDialog';

/**
 * "Theme store": the themes the Solvexo team published (one catalog, two kinds).
 *  - preset  -> "Use this design": copies colours, header, footer and home sections into the
 *               ACTIVE theme's draft. Nothing goes live until the seller publishes.
 *  - liquid  -> "Install": adds a new inactive theme with its own files. The seller then
 *               previews / publishes it through the normal theme flow.
 * A Liquid theme the seller already installed from here is listed under "From the theme store"
 * (those rows share the code theme id of Maison, so the main cards cannot show them).
 */
interface Props {
  storeId: string;
  installed: StoreThemeData[];
  activeRow: StoreThemeData | null;
  /** Reload the installed list after something changed. */
  onChanged: () => void;
  /** Open the preview / publish dialog of an installed (Liquid) theme. */
  onOpenPackage: (installedThemeId: string) => void;
  /** Start the normal "make this theme live" flow. */
  onActivate: (row: StoreThemeData) => void;
}

export function ThemeCatalogSection({ storeId, installed, activeRow, onChanged, onOpenPackage, onActivate }: Props) {
  const toast = useToast();
  const [entries, setEntries] = useState<ThemeDefinition[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingApply, setPendingApply] = useState<ThemeDefinition | null>(null);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    apiListThemeCatalog()
      .then((res) => { if (!cancelled) { setError(''); setEntries(res.data); } })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the theme store.'); });
    return () => { cancelled = true; };
  }, [attempt]);
  const load = () => { setError(''); setEntries(null); setAttempt((n) => n + 1); };

  const fromStore = new Map<string, StoreThemeData>();
  for (const row of installed) if (row.catalogDefinitionId) fromStore.set(row.catalogDefinitionId, row);

  const install = async (entry: ThemeDefinition) => {
    setBusyId(entry._id);
    try {
      const res = await apiInstallCatalogLiquid(storeId, entry._id);
      toast.success(`${entry.name} installed. Preview it, then make it live.`);
      onChanged();
      onOpenPackage(res.data._id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not install this theme.');
    } finally {
      setBusyId(null);
    }
  };

  const update = async (entry: ThemeDefinition, row: StoreThemeData) => {
    setBusyId(entry._id);
    try {
      const res = await apiUpdateCatalogLiquid(storeId, row._id);
      const kept = res.data.keptEdited?.length ?? 0;
      toast.success(kept
        ? `${entry.name} updated. ${kept} file${kept === 1 ? '' : 's'} you edited were kept as they were. Preview it, then publish.`
        : `${entry.name} updated. Preview it, then publish.`);
      onChanged();
      onOpenPackage(row._id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update this theme.');
    } finally {
      setBusyId(null);
    }
  };

  const apply = async () => {
    const entry = pendingApply;
    if (!entry) return;
    setBusyId(entry._id);
    try {
      await apiApplyThemeDefinition(storeId, entry._id, activeRow?._id);
      toast.success(`${entry.name} design is in your draft. Open Customize to review it, then publish.`);
      setPendingApply(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not use this design.');
    } finally {
      setBusyId(null);
    }
  };

  // Nothing published yet: keep the page quiet instead of showing an empty section.
  if (!error && entries && entries.length === 0) return null;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="theme-store-heading">
      <div className="flex items-center gap-2">
        <StoreIcon size={15} className="text-brand-orange" />
        <h2 id="theme-store-heading" className="text-[14px] font-bold text-charcoal">Theme store</h2>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-bone bg-white px-4 py-3">
          <p className="text-[13px] text-slate">{error}</p>
          <Button onClick={load}>Try again</Button>
        </div>
      )}

      {!error && !entries && <p className="text-[13px] text-slate">Loading the theme store...</p>}

      {entries && entries.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {entries.map((entry) => {
            const isLiquid = entry.kind === 'liquid';
            const row = fromStore.get(entry._id);
            const isActive = row?.status === 'active';
            const outdated = !!row && !!entry.liquid?.packageVersion && (row.catalogVersion ?? 0) < entry.liquid.packageVersion;
            return (
              <div key={entry._id} className="flex flex-col rounded-2xl overflow-hidden border border-bone bg-white">
                <div className="aspect-[16/10] bg-cream">
                  {entry.thumbnail
                    ? <img src={entry.thumbnail} alt="" className="w-full h-full object-cover" loading="lazy" />
                    : <div className="w-full h-full flex items-center justify-center text-[12px] text-slate">No preview image</div>}
                </div>
                <div className="flex flex-col gap-2 p-4 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[15px] font-bold text-charcoal">{entry.name}</p>
                    <span className="shrink-0 rounded-full bg-cream px-2 py-0.5 text-[10.5px] font-semibold text-slate">
                      {isLiquid ? 'Full theme' : 'Design'}
                    </span>
                  </div>
                  <p className="text-[12px] text-slate leading-snug line-clamp-3">{entry.description}</p>
                  <p className="text-[11px] text-slate">
                    {THEME_CATALOG_CATEGORY_LABELS[entry.category]} · {entry.tier === 'premium' ? 'Premium' : 'Free'}
                  </p>
                  <div className="mt-auto pt-2 flex flex-wrap items-center gap-2">
                    {isLiquid ? (
                      row ? (
                        <>
                          <Button onClick={() => onOpenPackage(row._id)}>Preview / edit</Button>
                          {isActive
                            ? <span className="text-[12px] font-bold text-emerald-700">Live</span>
                            : <Button onClick={() => onActivate(row)}>Make live</Button>}
                          {outdated && (
                            <Button onClick={() => update(entry, row)} disabled={busyId === entry._id}>
                              {busyId === entry._id ? <Loader2 size={13} className="animate-spin" /> : null} Update to the newest version
                            </Button>
                          )}
                        </>
                      ) : (
                        <Button onClick={() => install(entry)} disabled={busyId === entry._id}>
                          {busyId === entry._id ? <Loader2 size={13} className="animate-spin" /> : null} Install
                        </Button>
                      )
                    ) : (
                      <Button onClick={() => setPendingApply(entry)} disabled={busyId === entry._id || !activeRow}>
                        Use this design
                      </Button>
                    )}
                  </div>
                  {!isLiquid && !activeRow && <p className="text-[11px] text-slate">Install and activate a theme first.</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pendingApply && (
        <ConfirmDialog
          title={`Use the ${pendingApply.name} design?`}
          message="Its colours, header, footer and home page sections are copied into your DRAFT. Your live store does not change until you publish."
          confirmLabel="Use design"
          confirmVariant="primary"
          onConfirm={apply}
          onCancel={() => setPendingApply(null)}
        />
      )}
    </section>
  );
}
