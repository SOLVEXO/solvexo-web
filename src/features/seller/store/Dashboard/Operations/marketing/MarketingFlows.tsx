import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Clock, GitBranch, Mail, Plus, Trash2, Workflow } from 'lucide-react';
import { Button, EmptyState, Field, Input, Modal, Select, SkeletonBox, StatusBadge, Textarea } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { apiListSegments, type CustomerSegment } from '@/api/services/customerSegments';
import {
  apiCreateFlow, apiDeleteFlow, apiListFlows, apiSendFlowTest, apiSetFlowStatus, apiUpdateFlow,
  type FlowInput, type FlowStep, type FlowTrigger, type MarketingFlow,
} from '@/api/services/marketingFlows';
import { FLOW_TAGS, FLOW_TEMPLATES, MAX_STEPS, TRIGGER_LABEL, blankFlow, defaultExitOnOrder, flowProblem, moveStep, newStep, stepSummary } from './flowDraft';

const msg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

function SegmentPick({ storeId, value, onChange }: { storeId: string; value: string; onChange: (id: string) => void }) {
  const [segments, setSegments] = useState<CustomerSegment[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    apiListSegments(storeId).then((r) => { if (!cancelled) setSegments(r.data.segments); }).catch(() => { if (!cancelled) { setFailed(true); setSegments([]); } });
    return () => { cancelled = true; };
  }, [storeId]);
  return (
    <>
      <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Customer segment">
        <option value="">{segments === null ? 'Loading segments…' : 'Pick a segment'}</option>
        {segments?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        {value && segments && !segments.some((s) => s.id === value) && <option value={value}>Segment no longer exists</option>}
      </Select>
      {failed && <p className="text-[11.5px] text-error mt-1" role="alert">Could not load your segments. Close this and try again.</p>}
      {segments && segments.length === 0 && !failed && <p className="text-[11.5px] text-slate mt-1">You have no saved segments yet. Create one in Customers first.</p>}
    </>
  );
}

function StepCard({ storeId, flowId, step, index, count, onChange, onMove, onRemove, onTest, testing }: {
  storeId: string; flowId: string | null; step: FlowStep; index: number; count: number;
  onChange: (s: FlowStep) => void; onMove: (to: number) => void; onRemove: () => void; onTest: () => void; testing: boolean;
}) {
  const Icon = step.type === 'wait' ? Clock : step.type === 'email' ? Mail : GitBranch;
  const title = step.type === 'wait' ? 'Wait' : step.type === 'email' ? 'Send email' : 'Only continue if…';
  return (
    <div className="border border-bone rounded-xl p-3 bg-white">
      <div className="flex items-center gap-2 mb-3">
        <span className="size-7 rounded-full bg-brand-pale-orange text-brand-deep-orange flex items-center justify-center shrink-0"><Icon size={14} /></span>
        <p className="text-[13px] font-semibold text-carbon flex-1">{index + 1}. {title}</p>
        <button type="button" className="p-1.5 text-slate hover:text-carbon disabled:opacity-30 cursor-pointer" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp size={14} /></button>
        <button type="button" className="p-1.5 text-slate hover:text-carbon disabled:opacity-30 cursor-pointer" aria-label={`Move step ${index + 1} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown size={14} /></button>
        <button type="button" className="p-1.5 text-slate hover:text-error cursor-pointer" aria-label={`Remove step ${index + 1}`} onClick={onRemove}><Trash2 size={14} /></button>
      </div>

      {step.type === 'wait' && (
        <div className="flex items-center gap-2">
          <Input type="number" min={1} value={Number.isFinite(step.amount) ? step.amount : ''} onChange={(e) => onChange({ ...step, amount: Math.floor(Number(e.target.value)) })} aria-label="Wait amount" className="w-24" />
          <Select value={step.unit} onChange={(e) => onChange({ ...step, unit: e.target.value === 'hours' ? 'hours' : 'days' })} aria-label="Wait unit">
            <option value="hours">hours</option><option value="days">days</option>
          </Select>
        </div>
      )}

      {step.type === 'email' && (
        <div className="flex flex-col gap-3">
          <Field label="Subject" required><Input value={step.subject} maxLength={200} onChange={(e) => onChange({ ...step, subject: e.target.value })} /></Field>
          <Field label="Message" required hint={`You can use ${FLOW_TAGS.join('  ')}. An unsubscribe link and your store address are added automatically.`}>
            <Textarea rows={5} value={step.message} maxLength={5000} onChange={(e) => onChange({ ...step, message: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Discount code (optional)" hint="An existing coupon of this store."><Input value={step.discountCode ?? ''} maxLength={60} onChange={(e) => onChange({ ...step, discountCode: e.target.value })} /></Field>
            <Field label="Button text"><Input value={step.ctaLabel ?? ''} maxLength={40} onChange={(e) => onChange({ ...step, ctaLabel: e.target.value })} /></Field>
          </div>
          <div>
            <Button size="sm" variant="outline" onClick={onTest} loading={testing} disabled={!flowId || !step.id}>Send me a test</Button>
            {(!flowId || !step.id) && <span className="text-[11.5px] text-slate ml-2">Save the flow first to send a test.</span>}
          </div>
        </div>
      )}

      {step.type === 'condition' && (
        <div className="flex flex-col gap-2">
          <Select value={step.mode} onChange={(e) => onChange({ ...step, mode: e.target.value === 'not_in' ? 'not_in' : 'in' })} aria-label="Condition">
            <option value="in">The customer is in this segment</option>
            <option value="not_in">The customer is NOT in this segment</option>
          </Select>
          <SegmentPick storeId={storeId} value={step.segmentId} onChange={(id) => onChange({ ...step, segmentId: id })} />
          <p className="text-[11.5px] text-slate">People who do not match leave the flow here and get no more emails from it.</p>
        </div>
      )}
    </div>
  );
}

function FlowEditor({ storeId, flow, initial, onClose, onSaved }: { storeId: string; flow: MarketingFlow | null; initial: FlowInput; onClose: () => void; onSaved: (f: MarketingFlow) => void }) {
  const toast = useToast();
  const [draft, setDraft] = useState<FlowInput>(initial);
  const [saving, setSaving] = useState(false);
  const [testingIdx, setTestingIdx] = useState<number | null>(null);
  const problem = flowProblem(draft);

  const setStep = (i: number, s: FlowStep) => setDraft((d) => ({ ...d, steps: d.steps.map((x, j) => (j === i ? s : x)) }));
  const add = (type: FlowStep['type']) => setDraft((d) => (d.steps.length >= MAX_STEPS ? d : { ...d, steps: [...d.steps, newStep(type)] }));

  const save = async () => {
    if (saving || problem) return;
    setSaving(true);
    try {
      const res = flow ? await apiUpdateFlow(storeId, flow.id, draft) : await apiCreateFlow(storeId, draft);
      onSaved(res.data);
    } catch (e) { toast.error(msg(e, 'Could not save the flow')); } finally { setSaving(false); }
  };

  const test = async (i: number) => {
    const s = draft.steps[i];
    if (!flow || s.type !== 'email' || !s.id) return;
    setTestingIdx(i);
    try { const r = await apiSendFlowTest(storeId, flow.id, s.id); toast.success(r.message ?? 'Test email sent'); }
    catch (e) { toast.error(msg(e, 'Could not send the test')); } finally { setTestingIdx(null); }
  };

  return (
    <Modal
      title={flow ? 'Edit flow' : 'New flow'} width={720} onClose={() => { if (!saving) onClose(); }}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={saving}>Cancel</Button><Button size="sm" onClick={() => void save()} loading={saving} disabled={!!problem}>Save flow</Button></>}
    >
      <div className="flex flex-col gap-4">
        <Field label="Flow name" required><Input value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
        <Field label="Starts when" hint="Only people who match this AFTER you switch the flow on are added. Nobody from the past is emailed.">
          <Select value={draft.trigger} onChange={(e) => { const trigger = e.target.value as FlowTrigger; setDraft({ ...draft, trigger, exitOnOrder: defaultExitOnOrder(trigger) }); }} disabled={!!flow && flow.status === 'active'}>
            {(Object.keys(TRIGGER_LABEL) as FlowTrigger[]).map((k) => <option key={k} value={k}>{TRIGGER_LABEL[k]}</option>)}
          </Select>
        </Field>

        <label className="flex items-start gap-2 text-[13px] text-ink cursor-pointer">
          <input type="checkbox" className="mt-0.5" checked={draft.exitOnOrder === true} onChange={(e) => setDraft({ ...draft, exitOnOrder: e.target.checked })} />
          <span>Stop the flow when the person places an order<span className="block text-[12px] text-slate">They get no more emails from this flow once they buy from your store.</span></span>
        </label>
        {draft.trigger === 'abandoned_cart' && <p className="text-[12px] text-slate -mt-2">Only people who are subscribed to your emails are mailed. The email button takes them back to your cart.</p>}

        <div className="flex flex-col gap-2">
          {draft.steps.map((s, i) => (
            <StepCard
              key={s.id ?? `new-${i}`} storeId={storeId} flowId={flow?.id ?? null} step={s} index={i} count={draft.steps.length}
              onChange={(ns) => setStep(i, ns)} onMove={(to) => setDraft((d) => ({ ...d, steps: moveStep(d.steps, i, to) }))}
              onRemove={() => setDraft((d) => ({ ...d, steps: d.steps.filter((_, j) => j !== i) }))}
              onTest={() => void test(i)} testing={testingIdx === i}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => add('email')} disabled={draft.steps.length >= MAX_STEPS}><Plus size={13} /> Email</Button>
          <Button size="sm" variant="outline" onClick={() => add('wait')} disabled={draft.steps.length >= MAX_STEPS}><Plus size={13} /> Wait</Button>
          <Button size="sm" variant="outline" onClick={() => add('condition')} disabled={draft.steps.length >= MAX_STEPS}><Plus size={13} /> Condition</Button>
        </div>
        <p className="text-[12.5px] min-h-4" role="status" aria-live="polite">
          {problem ? <span className="text-error">{problem}</span> : <span className="text-slate">Ready to save. Emails only go to people who are subscribed, and count towards your plan&apos;s monthly marketing emails.</span>}
        </p>
      </div>
    </Modal>
  );
}

export function MarketingFlows({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [flows, setFlows] = useState<MarketingFlow[] | null>(null);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<null | { flow: MarketingFlow | null; initial: FlowInput }>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MarketingFlow | null>(null);

  // The list stays on screen while it reloads (no skeleton flash after a save); `reload` just asks the effect to fetch again.
  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let cancelled = false;
    apiListFlows(storeId)
      .then((r) => { if (!cancelled) { setFlows(r.data); setError(''); } })
      .catch((e) => { if (!cancelled) { setError(msg(e, 'Could not load your flows')); setFlows((f) => f ?? []); } });
    return () => { cancelled = true; };
  }, [storeId, tick]);

  const act = async (id: string, fn: () => Promise<void>) => {
    if (busyId) return;
    setBusyId(id);
    try { await fn(); load(); } catch (e) { toast.error(msg(e, 'That did not work')); } finally { setBusyId(null); }
  };

  if (flows === null) return <div className="flex flex-col gap-3" aria-busy="true"><SkeletonBox className="h-24 w-full" /><SkeletonBox className="h-24 w-full" /></div>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-slate max-w-[640px]">Build your own email sequences: pick what starts them, then add emails, waits and conditions. Checked every 10 minutes.</p>
        <Button size="sm" onClick={() => setEditor({ flow: null, initial: blankFlow() })}><Plus size={13} /> Create flow</Button>
      </div>

      {error && <p className="text-[12.5px] text-error" role="alert">{error} <button type="button" className="underline cursor-pointer" onClick={() => load()}>Retry</button></p>}

      {flows.length === 0 && !error && (
        <>
          <EmptyState icon={<Workflow size={26} />} title="No flows yet" description="Start from a ready-made flow and edit the emails, or build one from scratch." action={{ label: 'Create flow', onClick: () => setEditor({ flow: null, initial: blankFlow() }) }} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {FLOW_TEMPLATES.map((t) => (
              <button key={t.id} type="button" onClick={() => setEditor({ flow: null, initial: t.build() })} className="text-left border border-bone rounded-xl p-4 bg-white hover:border-brand-orange cursor-pointer">
                <p className="text-[13.5px] font-semibold text-carbon">{t.title}</p>
                <p className="text-[12px] text-slate mt-1">{t.description}</p>
              </button>
            ))}
          </div>
        </>
      )}

      {flows.map((f) => (
        <div key={f.id} className="border border-bone rounded-xl bg-white p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex-1 min-w-[200px]">
              <p className="text-[14px] font-semibold text-carbon">{f.name}</p>
              <p className="text-[12px] text-slate mt-0.5">{TRIGGER_LABEL[f.trigger]} · {stepSummary(f.steps)}</p>
            </div>
            <StatusBadge status={f.status} size="sm" />
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
            {([['Inside now', f.people.active], ['Finished', f.people.completed], ['Left early', f.people.exited], ['Emails sent', f.sent]] as const).map(([label, n]) => (
              <div key={label} className="bg-cream rounded-lg px-3 py-2"><dt className="text-slate">{label}</dt><dd className="text-[15px] font-semibold text-carbon">{n}</dd></div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            {f.status === 'active'
              ? <Button size="sm" variant="outline" loading={busyId === f.id} onClick={() => void act(f.id, async () => { await apiSetFlowStatus(storeId, f.id, 'paused'); toast.success('Flow paused'); })}>Pause</Button>
              : <Button size="sm" loading={busyId === f.id} onClick={() => void act(f.id, async () => { await apiSetFlowStatus(storeId, f.id, 'active'); toast.success('Flow is on'); })}>Switch on</Button>}
            <Button size="sm" variant="outline" disabled={f.status === 'active' || busyId === f.id} onClick={() => setEditor({ flow: f, initial: { name: f.name, trigger: f.trigger, steps: f.steps, exitOnOrder: f.exitOnOrder === true } })}>Edit</Button>
            <Button size="sm" variant="outline" disabled={f.status === 'active' || busyId === f.id} onClick={() => setConfirmDelete(f)}><Trash2 size={13} /> Delete</Button>
            {f.status === 'active' && <span className="text-[11.5px] text-slate self-center">Pause the flow to edit or delete it.</span>}
          </div>
        </div>
      ))}

      {editor && (
        <FlowEditor
          storeId={storeId} flow={editor.flow} initial={editor.initial} onClose={() => setEditor(null)}
          onSaved={() => { setEditor(null); toast.success('Flow saved'); load(); }}
        />
      )}

      {confirmDelete && (
        <Modal
          title="Delete this flow?" width={420} onClose={() => setConfirmDelete(null)}
          footer={<><Button variant="outline" size="sm" onClick={() => setConfirmDelete(null)}>Keep it</Button><Button variant="danger" size="sm" onClick={() => { const f = confirmDelete; setConfirmDelete(null); void act(f.id, async () => { await apiDeleteFlow(storeId, f.id); toast.success('Flow deleted'); }); }}>Delete</Button></>}
        >
          <p className="text-[13px] text-charcoal">“{confirmDelete.name}” and the progress of the people inside it will be removed. Emails already sent stay sent.</p>
        </Modal>
      )}
    </div>
  );
}
