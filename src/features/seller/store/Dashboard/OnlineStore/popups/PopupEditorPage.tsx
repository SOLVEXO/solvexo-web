import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowDown, ArrowLeft, ArrowUp, Eye, Loader2, Monitor, Pencil, Plus, Redo2, RotateCcw, Smartphone, Sparkles, Tablet, Undo2 } from 'lucide-react';
import { Badge, Button } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { apiGetCampaign, apiSetCampaignStatus, apiUpdateCampaign } from '@/api/services/storePopups';
import { CampaignFrame, kindDefaults } from '@/features/storefront/campaigns/CampaignView';
import { BLOCK_INFO, BLOCK_TYPES, KIND_INFO, newId, CAMPAIGN_KINDS, type BlockType, type CampaignBlock, type CampaignDesign, type CampaignKind, type CampaignRules } from '@/features/storefront/campaigns/campaignTypes';
import { getStoreLiveUrl } from '@/utils/storefrontUrl';
import { BlockInspector, blockSummary } from './BlockInspector';
import { DesignPanel, RulesPanel } from './PopupSettingsPanels';
import { AutoDesignModal } from './AutoDesignModal';
import { newBlock } from './campaignAutoDesign';
import { SelectF } from './popupFields';
import { useThemeTokens } from './useThemeTokens';

interface Doc { name: string; kind: CampaignKind; design: CampaignDesign; rules: CampaignRules }
type SaveState = 'saved' | 'dirty' | 'saving' | 'error';
const DEVICES = { desktop: { w: 1040, h: 620, label: 'Desktop', Icon: Monitor }, tablet: { w: 768, h: 620, label: 'Tablet', Icon: Tablet }, phone: { w: 390, h: 720, label: 'Phone', Icon: Smartphone } } as const;

/** Faux storefront behind the popup, drawn from the store's own colours, so placement is judged in context. */
function FakePage({ tokens }: { tokens: ReturnType<typeof useThemeTokens> }) {
  const line = (w: string, h = 10) => <div style={{ width: w, height: h, borderRadius: 6, background: `${tokens.text}22` }} />;
  return (
    <div aria-hidden style={{ background: tokens.bg, color: tokens.text, fontFamily: tokens.font, minHeight: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '16px 28px', borderBottom: `1px solid ${tokens.text}18` }}>
        <div style={{ width: 90, height: 18, borderRadius: 6, background: tokens.primary }} /><div style={{ flex: 1, display: 'flex', gap: 14 }}>{line('50px')}{line('60px')}{line('44px')}</div>{line('24px', 24)}
      </div>
      <div style={{ margin: 28, height: 190, borderRadius: 18, background: `linear-gradient(135deg, ${tokens.primary}33, ${tokens.accent}44)`, display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>{line('220px', 18)}{line('140px')}<div style={{ width: 110, height: 34, borderRadius: 20, background: tokens.primary }} /></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 16, padding: '0 28px 28px' }}>
        {[0, 1, 2, 3].map(i => <div key={i} style={{ display: 'grid', gap: 8 }}><div style={{ height: 120, borderRadius: 12, background: `${tokens.text}10` }} />{line('70%')}{line('40%')}</div>)}
      </div>
    </div>
  );
}

export function PopupEditorPage() {
  const ws = useStoreWorkspaceOptional();
  const { id = '', storeId: routeStoreId = '' } = useParams();
  const storeId = ws?.storeId ?? routeStoreId;
  const store = ws?.store ?? null;

  const navigate = useNavigate();
  const toast = useToast();
  const tokens = useThemeTokens(storeId);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [status, setStatus] = useState<'draft' | 'live' | 'paused'>('draft');
  const [loadError, setLoadError] = useState('');
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const [save, setSave] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState('');
  const [tab, setTab] = useState<'elements' | 'design' | 'rules'>('elements');
  const [device, setDevice] = useState<keyof typeof DEVICES>('desktop');
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [replay, setReplay] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [redesign, setRedesign] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const lastPush = useRef(0);
  const dirtyRef = useRef(false);
  const stageBox = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(700);

  const load = useCallback(() => {
    setLoadError('');
    apiGetCampaign(storeId, id).then(r => {
      const c = r.data;
      setDoc({ name: c.name, kind: c.kind, design: { ...c.design, blocks: c.design.blocks ?? [] }, rules: c.rules ?? {} });
      setStatus(c.status);
    }).catch(e => setLoadError(e instanceof Error ? e.message : 'Could not open this popup.'));
  }, [storeId, id]);
  useEffect(() => { setDoc(null); load(); }, [load]);

  // keep the preview fitted to the free width
  useEffect(() => {
    const el = stageBox.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el); setAvail(el.clientWidth);
    return () => ro.disconnect();
  }, [doc !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Every change goes through here: one undo step per burst of edits, then the autosave picks it up. */
  const change = useCallback((fn: (d: Doc) => Doc) => {
    setDoc(prev => {
      if (!prev) return prev;
      const next = fn(prev);
      if (next === prev) return prev;
      const now = Date.now();
      if (now - lastPush.current > 700) setPast(p => [...p.slice(-59), prev]);
      lastPush.current = now;
      setFuture([]);
      dirtyRef.current = true;
      setSave('dirty');
      return next;
    });
  }, []);
  const undo = () => setPast(p => { const prev = p[p.length - 1]; if (!prev || !doc) return p; setFuture(f => [...f, doc]); setDoc(prev); dirtyRef.current = true; setSave('dirty'); lastPush.current = 0; return p.slice(0, -1); });
  const redo = () => setFuture(f => { const nxt = f[f.length - 1]; if (!nxt || !doc) return f; setPast(p => [...p, doc]); setDoc(nxt); dirtyRef.current = true; setSave('dirty'); lastPush.current = 0; return f.slice(0, -1); });

  const saveNow = useCallback(async (d: Doc): Promise<boolean> => {
    setSave('saving'); setSaveError('');
    try {
      await apiUpdateCampaign(storeId, id, { name: d.name, kind: d.kind, design: d.design, rules: d.rules });
      dirtyRef.current = false; setSave('saved'); return true;
    } catch (e) {
      setSave('error'); setSaveError(e instanceof Error ? e.message : 'Could not save.'); return false;
    }
  }, [storeId, id]);

  // autosave 1.5 s after the last change
  useEffect(() => {
    if (!doc || save !== 'dirty') return;
    const t = window.setTimeout(() => { void saveNow(doc); }, 1500);
    return () => window.clearTimeout(t);
  }, [doc, save, saveNow]);

  // warn before leaving with unsaved work
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirtyRef.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, []);

  const blocks = doc?.design.blocks ?? [];
  const patchBlocks = (fn: (bs: CampaignBlock[]) => CampaignBlock[]) => change(d => ({ ...d, design: { ...d.design, blocks: fn(d.design.blocks ?? []) } }));
  const patchBlock = (bid: string, p: Partial<CampaignBlock>) => patchBlocks(bs => bs.map(b => (b.id === bid ? { ...b, ...p } : b)));
  const addBlock = (type: BlockType) => {
    const nb = newBlock(type, 1);
    patchBlocks(bs => [...bs, nb]);
    setSelected(nb.id); setAdding(false); setTab('elements');
  };
  const duplicate = (bid: string) => {
    const src = blocks.find(b => b.id === bid); if (!src) return;
    const copy: CampaignBlock = { ...JSON.parse(JSON.stringify(src)), id: newId() };
    if (copy.float) copy.float = { ...copy.float, x: Math.min(150, copy.float.x + 4), y: Math.min(150, copy.float.y + 4) };
    patchBlocks(bs => { const i = bs.findIndex(b => b.id === bid); return [...bs.slice(0, i + 1), copy, ...bs.slice(i + 1)]; });
    setSelected(copy.id);
  };
  const remove = (bid: string) => { patchBlocks(bs => bs.filter(b => b.id !== bid)); setSelected(null); };
  const move = (bid: string, dir: -1 | 1) => patchBlocks(bs => { const i = bs.findIndex(b => b.id === bid); const j = i + dir; if (i < 0 || j < 0 || j >= bs.length) return bs; const c = [...bs]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const dropOn = (targetId: string) => { if (!dragId || dragId === targetId) return; patchBlocks(bs => { const from = bs.findIndex(b => b.id === dragId); const to = bs.findIndex(b => b.id === targetId); if (from < 0 || to < 0) return bs; const c = [...bs]; const [m] = c.splice(from, 1); c.splice(to, 0, m); return c; }); setDragId(null); };

  const setLive = async (to: 'live' | 'paused') => {
    if (!doc) return;
    if (dirtyRef.current && !(await saveNow(doc))) { toast.error('Fix the problem shown at the top first.'); return; }
    try {
      await apiSetCampaignStatus(storeId, id, to);
      setStatus(to);
      toast.success(to === 'live' ? 'It is on. Visitors can see it now (changes take about 15 seconds to show).' : 'Paused. Visitors no longer see it.');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not change the status.'); }
  };

  const dev = DEVICES[device];
  const scale = Math.min(1, Math.max(0.3, (avail - 8) / dev.w));
  const kindInfo = doc ? KIND_INFO[doc.kind] : null;
  const selectedBlock = useMemo(() => blocks.find(b => b.id === selected) ?? null, [blocks, selected]);
  const editHooks = useMemo(() => (mode === 'edit' ? {
    selectedId: selected, onSelect: (bid: string | null) => { setSelected(bid); if (bid) setTab('elements'); },
    onMoveFloat: (bid: string, x: number, y: number) => change(d => ({ ...d, design: { ...d.design, blocks: (d.design.blocks ?? []).map(b => (b.id === bid && b.float ? { ...b, float: { ...b.float, x, y } } : b)) } })),
  } : undefined), [mode, selected, change]);

  if (loadError) return (
    <div className="px-4 lg:px-7 pt-5 pb-10"><div role="alert" className="flex items-center gap-3 rounded-2xl border border-bone bg-white p-4 text-[13px]"><AlertCircle size={16} className="text-error" /><span className="flex-1">{loadError}</span><Button variant="secondary" size="sm" onClick={load}>Retry</Button><Button variant="ghost" size="sm" onClick={() => navigate(`/store/${storeId}/online-store/popups`)}>Back</Button></div></div>
  );
  if (!doc || !kindInfo) return <div className="grid h-64 place-items-center text-slate"><Loader2 className="animate-spin" /></div>;

  const liveUrl = store?.slug ? getStoreLiveUrl(store, '/') : null;
  const topSlot = kindInfo.slot === 'top';

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col" data-testid="popup-editor">
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-bone bg-white px-3 py-2">
        <button type="button" aria-label="Back to all popups" onClick={() => navigate(`/store/${storeId}/online-store/popups`)} className="grid h-8 w-8 place-items-center rounded-lg text-charcoal hover:bg-cream"><ArrowLeft size={16} /></button>
        <input aria-label="Name" value={doc.name} maxLength={120} onChange={e => change(d => ({ ...d, name: e.target.value }))} className="min-w-[160px] max-w-[280px] flex-1 rounded-lg border border-transparent px-2 py-1 text-[14px] font-semibold text-charcoal hover:border-bone focus:border-brand-orange focus:outline-none" />
        <Badge color={status === 'live' ? 'green' : status === 'paused' ? 'yellow' : 'gray'} dot>{status === 'live' ? 'On' : status === 'paused' ? 'Paused' : 'Draft'}</Badge>
        <span className="text-[11.5px] text-slate" aria-live="polite">{save === 'saving' ? 'Saving…' : save === 'dirty' ? 'Unsaved changes' : save === 'error' ? 'Not saved' : 'All changes saved'}</span>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button type="button" title="Undo" aria-label="Undo" disabled={!past.length} onClick={undo} className="grid h-8 w-8 place-items-center rounded-lg text-charcoal hover:bg-cream disabled:opacity-35"><Undo2 size={15} /></button>
          <button type="button" title="Redo" aria-label="Redo" disabled={!future.length} onClick={redo} className="grid h-8 w-8 place-items-center rounded-lg text-charcoal hover:bg-cream disabled:opacity-35"><Redo2 size={15} /></button>
          <span className="mx-1 h-5 w-px bg-bone" />
          {(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map(k => { const D = DEVICES[k]; return <button key={k} type="button" title={D.label} aria-label={`${D.label} preview`} aria-pressed={device === k} onClick={() => setDevice(k)} className={`grid h-8 w-8 place-items-center rounded-lg ${device === k ? 'bg-brand-pale-orange text-brand-deep-orange' : 'text-charcoal hover:bg-cream'}`}><D.Icon size={15} /></button>; })}
          <span className="mx-1 h-5 w-px bg-bone" />
          <Button variant={mode === 'preview' ? 'primary' : 'secondary'} size="sm" icon={mode === 'preview' ? <Pencil size={13} /> : <Eye size={13} />} onClick={() => { setMode(m => (m === 'edit' ? 'preview' : 'edit')); setReplay(r => r + 1); }}>{mode === 'preview' ? 'Back to editing' : 'Preview'}</Button>
          {mode === 'preview' && <Button variant="ghost" size="sm" icon={<RotateCcw size={13} />} onClick={() => setReplay(r => r + 1)}>Replay</Button>}
          <Button variant="secondary" size="sm" onClick={() => void saveNow(doc)} loading={save === 'saving'} disabled={save === 'saved'}>Save</Button>
          {status === 'live' ? <Button variant="secondary" size="sm" onClick={() => setLive('paused')}>Turn off</Button> : <Button size="sm" onClick={() => setLive('live')}>Turn on</Button>}
        </div>
      </div>
      {save === 'error' && <div role="alert" className="flex items-center gap-2 border-b border-error-border bg-error-bg px-4 py-2 text-[12.5px] text-error"><AlertCircle size={14} />{saveError}<Button variant="secondary" size="xs" onClick={() => void saveNow(doc)}>Try again</Button></div>}
      {status === 'live' && liveUrl && <div className="border-b border-bone bg-success-bg/40 px-4 py-1.5 text-[11.5px] text-slate">This is on. Changes you save appear on <a className="text-brand-orange underline" href={liveUrl} target="_blank" rel="noreferrer">your store</a> within about 15 seconds.</div>}

      <div className="grid flex-1 gap-0 lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* left panel */}
        <aside className="max-h-[calc(100vh-130px)] overflow-y-auto border-r border-bone bg-white lg:sticky lg:top-0" aria-label="Popup settings">
          <div role="tablist" className="sticky top-0 z-10 grid grid-cols-3 border-b border-bone bg-white">
            {([['elements', 'Elements'], ['design', 'Design'], ['rules', 'When & who']] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`py-2.5 text-[12.5px] font-semibold ${tab === k ? 'border-b-2 border-brand-orange text-brand-deep-orange' : 'text-slate'}`}>{l}</button>)}
          </div>
          <div className="p-3">
            {tab === 'elements' && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <SelectF label="Type" value={doc.kind} def="Choose…" onChange={v => v && change(d => ({ ...d, kind: v as CampaignKind }))} options={CAMPAIGN_KINDS.map(k => [k, KIND_INFO[k].label] as const)} help={kindInfo.hint} />
                  <div className="flex items-end"><Button variant="secondary" size="sm" fullWidth icon={<Sparkles size={13} />} onClick={() => setRedesign(true)}>Try other designs</Button></div>
                </div>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {blocks.length === 0 && <li className="rounded-lg border border-dashed border-bone p-4 text-center text-[12px] text-slate">Nothing here yet. Add your first element.</li>}
                  {blocks.map((b, i) => (
                    <li key={b.id} draggable onDragStart={() => setDragId(b.id)} onDragOver={e => e.preventDefault()} onDrop={() => dropOn(b.id)} onDragEnd={() => setDragId(null)}>
                      <div className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${selected === b.id ? 'border-brand-orange bg-brand-pale-orange/40' : 'border-bone bg-white'} ${b.hidden ? 'opacity-50' : ''}`}>
                        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setSelected(selected === b.id ? null : b.id)} aria-pressed={selected === b.id}>
                          <span className="shrink-0 rounded bg-cream px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate">{BLOCK_INFO[b.type].label}</span>
                          <span className="truncate text-[12px] text-charcoal">{blockSummary(b)}</span>
                          {b.float && <span className="shrink-0 text-[10px] text-brand-deep-orange">floating</span>}
                        </button>
                        <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(b.id, -1)} className="grid h-6 w-6 place-items-center rounded text-slate hover:bg-cream disabled:opacity-30"><ArrowUp size={12} /></button>
                        <button type="button" aria-label="Move down" disabled={i === blocks.length - 1} onClick={() => move(b.id, 1)} className="grid h-6 w-6 place-items-center rounded text-slate hover:bg-cream disabled:opacity-30"><ArrowDown size={12} /></button>
                      </div>
                      {selected === b.id && selectedBlock && (
                        <div className="mt-1.5 mb-2">
                          <BlockInspector block={selectedBlock} columns={doc.design.columns ?? 1} storeId={storeId} onChange={p => patchBlock(b.id, p)} onDelete={() => remove(b.id)} onDuplicate={() => duplicate(b.id)} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" icon={<Plus size={14} />} onClick={() => setAdding(a => !a)} aria-expanded={adding}>Add element</Button>
                {adding && (
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-bone bg-white p-2">
                    {BLOCK_TYPES.map(t => <button key={t} type="button" onClick={() => addBlock(t)} className="rounded-lg border border-bone px-2 py-2 text-left hover:border-brand-orange hover:bg-brand-pale-orange/30"><span className="block text-[12px] font-semibold text-charcoal">{BLOCK_INFO[t].label}</span><span className="block text-[10.5px] leading-tight text-slate">{BLOCK_INFO[t].hint}</span></button>)}
                  </div>
                )}
                <p className="m-0 text-[10.5px] leading-snug text-slate">Tip: click an element in the preview to edit it. Floating elements (cards, pictures, shapes) can be dragged anywhere in the preview.</p>
              </div>
            )}
            {tab === 'design' && <DesignPanel design={doc.design} kind={doc.kind} storeId={storeId} onChange={design => change(d => ({ ...d, design }))} />}
            {tab === 'rules' && <RulesPanel rules={doc.rules} kind={doc.kind} storeId={storeId} onChange={rules => change(d => ({ ...d, rules }))} />}
          </div>
        </aside>

        {/* stage */}
        <main className="min-w-0 bg-cream/60 p-3" ref={stageBox}>
          <div style={{ width: dev.w * scale, height: dev.h * scale, margin: '0 auto' }}>
            <div style={{ width: dev.w, height: dev.h, transform: `scale(${scale})`, transformOrigin: 'top left' }} className="relative overflow-hidden rounded-xl border border-bone bg-white shadow-sm" data-testid="popup-stage">
              <div style={{ height: '100%', overflow: 'hidden', position: 'relative' }}>
                {topSlot && <CampaignFrame key={`${replay}-${mode}`} campaign={{ id, kind: doc.kind, design: doc.design }} tokens={tokens} storeId={storeId} preview={mode === 'preview'} open onClose={() => undefined} onClosed={() => undefined} onAction={() => undefined} contained edit={editHooks} />}
                <FakePage tokens={tokens} />
                {!topSlot && <CampaignFrame key={`${replay}-${mode}`} campaign={{ id, kind: doc.kind, design: doc.design }} tokens={tokens} storeId={storeId} preview={mode === 'preview'} open onClose={() => undefined} onClosed={() => undefined} onAction={() => undefined} contained edit={editHooks} />}
              </div>
            </div>
          </div>
          <p className="mx-auto mt-2 max-w-[640px] text-center text-[11px] text-slate">{mode === 'edit' ? `Editing view. Buttons and the close button do nothing here. Use Preview to see it as visitors will (${kindDefaults(doc.kind).width === 'full' ? 'full width' : 'size follows your design'}).` : 'Preview: this is how visitors see it, including the entrance animation.'}</p>
        </main>
      </div>

      {redesign && (
        <AutoDesignModal storeId={storeId} tokens={tokens} mode="replace" initialKind={doc.kind}
          initialText={{ headline: String(blocks.find(b => b.type === 'heading')?.props.text ?? ''), body: String(blocks.find(b => b.type === 'text')?.props.text ?? '') }}
          onClose={() => setRedesign(false)}
          onPick={({ kind, variant }) => { change(d => ({ ...d, kind, design: variant.design, rules: { ...variant.rules, ...(d.rules.schedule ? { schedule: d.rules.schedule } : {}) } })); setSelected(null); setRedesign(false); }} />
      )}
    </div>
  );
}
