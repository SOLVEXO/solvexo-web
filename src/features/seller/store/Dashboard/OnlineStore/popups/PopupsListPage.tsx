import { inStoreZone } from '@/utils/storeTimeZone';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Copy, MoreHorizontal, Pause, Pencil, Play, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { apiCreateCampaign, apiDeleteCampaign, apiDuplicateCampaign, apiListCampaigns, apiSetCampaignStatus } from '@/api/services/storePopups';
import { KIND_INFO, type SellerCampaignSummary } from '@/features/storefront/campaigns/campaignTypes';
import { AutoDesignModal } from './AutoDesignModal';
import { useThemeTokens } from './useThemeTokens';

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : '–');

function scheduleText(s: SellerCampaignSummary['schedule']): string {
  const f = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, inStoreZone(iso, { day: 'numeric', month: 'short', year: 'numeric' })) : '');
  if (s.startAt && s.endAt) return `${f(s.startAt)} to ${f(s.endAt)}`;
  if (s.startAt) return `From ${f(s.startAt)}`;
  if (s.endAt) return `Until ${f(s.endAt)}`;
  return 'Always';
}

/** Online Store -> Popups & Banners: every popup, banner, bar and gate of the store, with on/off and results. */
export function PopupsListPage() {
  const ws = useStoreWorkspaceOptional();
  const { storeId: routeStoreId = '' } = useParams();
  const storeId = ws?.storeId ?? routeStoreId;
  const navigate = useNavigate();
  const toast = useToast();
  const tokens = useThemeTokens(storeId);
  const [rows, setRows] = useState<SellerCampaignSummary[] | null>(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<SellerCampaignSummary | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const base = `/store/${storeId}/online-store/popups`;

  const load = useCallback(() => {
    setError('');
    apiListCampaigns(storeId).then(r => setRows(r.data)).catch(e => setError(e instanceof Error ? e.message : 'Could not load your popups.'));
  }, [storeId]);
  useEffect(() => { setRows(null); load(); }, [load]);

  const toggle = async (c: SellerCampaignSummary) => {
    try { await apiSetCampaignStatus(storeId, c._id, c.status === 'live' ? 'paused' : 'live'); toast.success(c.status === 'live' ? 'Paused' : 'It is on'); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not change the status.'); }
  };
  const dup = async (c: SellerCampaignSummary) => {
    try { const r = await apiDuplicateCampaign(storeId, c._id); toast.success('Copied as a draft'); navigate(`${base}/${r.data._id}`); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not copy it.'); }
  };
  const del = async () => {
    if (!confirmDelete) return;
    try { await apiDeleteCampaign(storeId, confirmDelete._id); toast.success('Deleted'); setConfirmDelete(null); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not delete it.'); }
  };

  return (
    <div className="px-4 lg:px-7 pt-5 pb-10 w-full">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-[22px] font-bold text-charcoal">Popups &amp; banners</h1>
          <p className="m-0 mt-1 max-w-[620px] text-[13px] leading-relaxed text-slate">Notices, offers, discount codes, email signups, bars, buttons and age checks. Design them with the same freedom as your pages, choose when and for whom they appear, and see the results.</p>
        </div>
        <Button icon={<Plus size={14} />} onClick={() => setCreating(true)}>New popup or banner</Button>
      </div>

      {error ? (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border border-bone bg-white p-4 text-[13px]"><AlertCircle size={16} className="text-error" /><span className="flex-1">{error}</span><Button variant="secondary" size="sm" onClick={load}>Retry</Button></div>
      ) : rows === null ? (
        <div className="grid gap-3" aria-busy="true">{[0, 1, 2].map(i => <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-mist" />)}</div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-bone bg-white p-10 text-center">
          <Sparkles className="mx-auto mb-3 text-brand-orange" size={28} />
          <p className="m-0 text-[15px] font-semibold text-charcoal">Nothing here yet</p>
          <p className="mx-auto mt-1 mb-4 max-w-[420px] text-[13px] text-slate">Tell us what you want to announce and pick a finished design. You can change everything afterwards.</p>
          <Button onClick={() => setCreating(true)}>Create your first one</Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bone bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead><tr className="bg-mist/50 text-[11.5px] uppercase tracking-wide text-slate"><th className="px-4 py-2.5 font-semibold">Name</th><th className="px-3 py-2.5 font-semibold">Type</th><th className="px-3 py-2.5 font-semibold">Status</th><th className="px-3 py-2.5 font-semibold">When</th><th className="px-3 py-2.5 text-right font-semibold">Seen</th><th className="px-3 py-2.5 text-right font-semibold">Clicks</th><th className="px-3 py-2.5 text-right font-semibold">Click rate</th><th className="px-3 py-2.5 text-right font-semibold">Closed</th><th className="w-[170px] px-3 py-2.5" /></tr></thead>
            <tbody>
              {rows.map(c => (
                <tr key={c._id} className="border-t border-bone">
                  <td className="px-4 py-3"><button type="button" onClick={() => navigate(`${base}/${c._id}`)} className="text-left font-semibold text-charcoal hover:text-brand-orange">{c.name}</button><div className="text-[11px] text-slate">{c.blockCount} elements</div></td>
                  <td className="px-3 py-3 text-slate">{KIND_INFO[c.kind]?.label ?? c.kind}</td>
                  <td className="px-3 py-3"><Badge color={c.status === 'live' ? 'green' : c.status === 'paused' ? 'yellow' : 'gray'} dot>{c.status === 'live' ? 'On' : c.status === 'paused' ? 'Paused' : 'Draft'}</Badge></td>
                  <td className="px-3 py-3 text-slate">{scheduleText(c.schedule)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{c.stats.views}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{c.stats.clicks}{c.stats.conversions ? <span className="text-slate"> (+{c.stats.conversions} signups/copies)</span> : null}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{pct(c.stats.clicks + c.stats.conversions, c.stats.views)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{c.stats.closes}</td>
                  <td className="relative px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="secondary" icon={<Pencil size={12} />} onClick={() => navigate(`${base}/${c._id}`)}>Edit</Button>
                      <Button size="sm" variant="secondary" icon={c.status === 'live' ? <Pause size={12} /> : <Play size={12} />} onClick={() => toggle(c)}>{c.status === 'live' ? 'Turn off' : 'Turn on'}</Button>
                      <button type="button" aria-label={`More actions for ${c.name}`} aria-expanded={menu === c._id} onClick={() => setMenu(m => (m === c._id ? null : c._id))} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-cream"><MoreHorizontal size={16} /></button>
                    </div>
                    {menu === c._id && (
                      <div className="absolute right-3 top-[52px] z-20 w-40 overflow-hidden rounded-xl border border-bone bg-white shadow-lg" onMouseLeave={() => setMenu(null)}>
                        <button type="button" onClick={() => { setMenu(null); void dup(c); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12.5px] hover:bg-cream"><Copy size={13} />Duplicate</button>
                        <button type="button" onClick={() => { setMenu(null); setConfirmDelete(c); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12.5px] text-error hover:bg-error-bg"><Trash2 size={13} />Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <AutoDesignModal storeId={storeId} tokens={tokens} mode="create" onClose={() => setCreating(false)}
          onPick={async ({ name, kind, variant }) => {
            try { const r = await apiCreateCampaign(storeId, { name, kind, design: variant.design, rules: variant.rules }); navigate(`${base}/${r.data._id}`); }
            catch (e) { toast.error(e instanceof Error ? e.message : 'Could not create it.'); }
          }} />
      )}
      {confirmDelete && (
        <Modal title="Delete this popup?" onClose={() => setConfirmDelete(null)} footer={<><Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button><Button variant="danger" onClick={del}>Delete</Button></>}>
          <p className="m-0 text-[13px] text-slate">"{confirmDelete.name}" and its results will be removed. Visitors stop seeing it right away.</p>
        </Modal>
      )}
    </div>
  );
}
