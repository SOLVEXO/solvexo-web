import { useCallback, useEffect, useState } from 'react';
import client from '@/api/client';
import { apiGetDiscounts } from '@/api/services/discounts';
import { apiGetCoupons } from '@/api/services/marketing';
import { apiListInstalledThemes } from '@/api/services/storeTheme';
import type { RolloutChanges } from '@/api/services/experiments';
import { Select, SkeletonBox } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';

interface Item { id: string; label: string }
interface Lists { themes: Item[]; automatic: Item[]; codes: Item[]; catalogs: Item[]; failed: boolean }

/** A list the person may not read (or that fails) is simply not offered; the note says so. */
function load(storeId: string): Promise<Lists> {
  let failed = false;
  const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => { failed = true; return fallback; });
  return Promise.all([
    safe(apiListInstalledThemes(storeId).then((r) => (r.data ?? []).filter((t) => t.status !== 'active').map((t) => ({ id: t._id, label: t.name || t.themeDefinitionId || 'Theme' }))), [] as Item[]),
    safe(apiGetDiscounts(storeId).then((r) => (r.data ?? []).map((d) => ({ id: d._id, label: d.name }))), [] as Item[]),
    safe(apiGetCoupons(storeId, { limit: 50 }).then((r) => (r.data?.coupons ?? []).map((c) => ({ id: c._id, label: c.code }))), [] as Item[]),
    safe((client.get(`/api/b2b/${storeId}/catalogs`) as Promise<unknown>).then((r) => ((Array.isArray(r) ? r : (r as { data?: unknown[] })?.data ?? []) as { _id: string; name: string }[]).map((c) => ({ id: c._id, label: c.name }))), [] as Item[]),
  ]).then(([themes, automatic, codes, catalogs]) => ({ themes, automatic, codes, catalogs, failed }));
}

const stateOf = (on: boolean | undefined) => (on === undefined ? '' : on ? 'on' : 'off');

/** The store-wide changes of a rollout (version B in an experiment): a theme to publish, discounts and wholesale catalogs to switch on or off. */
export function RolloutStoreChanges({ storeId, value, onChange, test = false }: { storeId: string; value: RolloutChanges; onChange: (next: RolloutChanges) => void; test?: boolean }) {
  const [lists, setLists] = useState<Lists | null>(null);
  const reload = useCallback(() => { setLists(null); void load(storeId).then(setLists); }, [storeId]);
  useEffect(() => { let alive = true; void load(storeId).then((l) => { if (alive) setLists(l); }); return () => { alive = false; }; }, [storeId]);
  if (!lists) return <SkeletonBox className="h-24 w-full" />;

  const setDiscount = (id: string, type: 'automatic' | 'code', v: string) => onChange({
    ...value, discounts: [...(value.discounts ?? []).filter((d) => d.id !== id), ...(v ? [{ id, type, on: v === 'on' }] : [])],
  });
  const setCatalog = (id: string, v: string) => onChange({
    ...value, catalogs: [...(value.catalogs ?? []).filter((c) => c.id !== id), ...(v ? [{ id, on: v === 'on' }] : [])],
  });
  const toggle = (label: string, current: boolean | undefined, set: (v: string) => void, key: string) => (
    <div key={key} className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate text-[13px] text-charcoal">{label}</span>
      <div className="w-40 shrink-0">
        <Select aria-label={label} value={stateOf(current)} onChange={(e) => set(e.target.value)}>
          <option value="">No change</option>
          <option value="on">Turn on</option>
          <option value="off">Turn off</option>
        </Select>
      </div>
    </div>
  );
  const group = (title: string, rows: React.ReactNode[]) => (rows.length ? (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0"><legend className="mb-1 text-[13px] font-medium text-charcoal">{title}</legend>{rows}</fieldset>
  ) : null);

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-[13px] text-charcoal">Theme to publish
        <Select aria-label="Theme to publish" value={value.themeId ?? ''} onChange={(e) => onChange({ ...value, themeId: e.target.value || null })}>
          <option value="">Keep the current theme</option>
          {lists.themes.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </Select>
        <span className="text-[12px] text-slate">{test ? 'Only themes already in your theme library. Version B visitors see it; your live theme is not changed.' : 'Only themes already in your theme library. Rolling back publishes the previous theme again.'}</span>
      </label>
      {group('Automatic discounts', lists.automatic.map((d) => toggle(d.label, value.discounts?.find((x) => x.id === d.id)?.on, (v) => setDiscount(d.id, 'automatic', v), d.id)))}
      {group('Discount codes', lists.codes.map((d) => toggle(d.label, value.discounts?.find((x) => x.id === d.id)?.on, (v) => setDiscount(d.id, 'code', v), d.id)))}
      {group('Wholesale catalogs', lists.catalogs.map((c) => toggle(c.label, value.catalogs?.find((x) => x.id === c.id)?.on, (v) => setCatalog(c.id, v), c.id)))}
      {lists.failed && (
        <p role="alert" className="m-0 flex items-center gap-2 text-[12.5px] text-slate">Some lists could not be loaded.<Button size="xs" variant="secondary" onClick={reload}>Retry</Button></p>
      )}
    </div>
  );
}
