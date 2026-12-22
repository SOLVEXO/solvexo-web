import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BarChart3, CheckCircle2, Download, Globe, ListChecks, Loader2, Mail, RefreshCw, TriangleAlert } from 'lucide-react';
import { Badge, Button, Modal, Table, type TableColumn } from '@/components/comman/ui';
import { SettingsCard } from '@/components/comman/settings';
import { useToast } from '@/contexts/ToastContext';
import { downloadBlob } from '@/utils/downloadBlob';
import type { InvitePreview, MoveChecklistItem, MoveHealthFields, MoveInvites, MoveProblem, MoveStartedBy, MoveStep } from '@/api/services/storeMove';
import type { BadgeColor } from '@/types';
import { errMsg, money, when, type MoveReportView } from './moveUtils';

/**
 * The parts every store move screen shares (Move from Shopify, Move from WordPress): a hint box, the step list,
 * things to check, the check report, customer invites and the switch-over guide. Each screen passes its own wording.
 */

type StepDef = { id: string; label: string };

const STATUS: Record<MoveStep['status'], { label: string; color: BadgeColor }> = {
  pending: { label: 'Waiting', color: 'gray' }, running: { label: 'Moving', color: 'blue' }, done: { label: 'Done', color: 'green' },
  skipped: { label: 'Skipped', color: 'gray' }, failed: { label: 'Stopped', color: 'red' },
};

export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2.5 text-[12.5px] text-charcoal leading-relaxed">
      <TriangleAlert size={14} className="mt-0.5 shrink-0 text-brand-orange" />
      <span>{children}</span>
    </div>
  );
}

/** What the server reports next to a move: sync state, checkout readiness and the go-live list. */
export type MoveHealthView = MoveHealthFields;

/** What a go-live line can do from the card; a screen passes only what its move can do. */
export interface MoveHealthActions {
  /** Makes the default shipping zone (the server also does this at the end of a full move). */
  defaultZone?: () => Promise<unknown>;
  /** Brings in the latest orders now. */
  finalSync?: () => Promise<unknown>;
  /** Saves the old shop's server address (WooCommerce). */
  saveSourceAddress?: (ip: string) => Promise<unknown>;
}

const FIX_LABEL: Record<NonNullable<MoveChecklistItem['fix']>, string> = {
  default_zone: 'Make a shipping zone for me', open_shipping: 'Open shipping', open_payments: 'Open payments',
  open_settings: 'Open settings', final_sync: 'Bring in the latest orders', source_address: 'Enter server address',
};

function SourceAddressForm({ onSave }: { onSave: (ip: string) => Promise<unknown> }) {
  const toast = useToast();
  const [ip, setIp] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async () => {
    setBusy(true); setErr('');
    try { await onSave(ip.trim()); toast.success('Server address saved. Orders from your old shop will keep coming in.'); setIp(''); }
    catch (e) { setErr(errMsg(e, 'That address did not work.')); }
    finally { setBusy(false); }
  };
  return (
    <div className="mt-2 flex flex-col gap-2">
      <p className="m-0 text-[12px] text-slate leading-relaxed">Your hosting company shows it as the site’s “IP address” (in Hostinger: Websites → Dashboard). It is saved only after your old shop answers there. Once your domain points to Solvexo, new orders from the old shop come over by themselves for 7 days; after that, use “Bring in the latest orders”.</p>
      <div className="flex flex-wrap items-center gap-2">
        <input value={ip} onChange={e => setIp(e.target.value)} placeholder="For example 203.0.113.10" aria-label="Old shop server address" inputMode="decimal"
          className="h-9 w-56 rounded-lg border border-border bg-white px-3 text-[13px] outline-none focus:border-brand-orange" />
        <Button size="sm" onClick={submit} loading={busy} disabled={!ip.trim() || busy}>Save address</Button>
      </div>
      {err && <ErrorText>{err}</ErrorText>}
    </div>
  );
}

/**
 * "Is this store really ready to sell, and in step with the old shop?": the go-live list (a way to ship, a way to pay,
 * what should have come across, whether the old shop's last orders are in) with a button for what can be fixed from
 * here, and when new orders keep coming over by themselves. Warnings never block anything: the seller decides.
 */
export function MoveHealthCard({ health, sourceName, forSeller, storeId, actions = {} }: { health: MoveHealthView; sourceName: string; forSeller: boolean; storeId?: string; actions?: MoveHealthActions }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [addressOpen, setAddressOpen] = useState(false);
  const { sync, checkout, checklist } = health;
  if (!sync && !checkout && !checklist) return null;
  const upTo = sync?.syncedUpTo ? when(sync.syncedUpTo) : null;
  const noCheckout = !!checkout && !checkout.ready;
  const warnings = (checklist ?? []).filter(c => !c.ok && c.severity === 'warning').length;
  const danger = checklist ? warnings > 0 : noCheckout || !!sync?.switchedOver;

  const link = (fix: NonNullable<MoveChecklistItem['fix']>) => {
    if (!forSeller || !storeId) return null;
    if (fix === 'open_shipping') return `/store/${storeId}/settings/shipping`;
    if (fix === 'open_payments') return `/store/${storeId}/integrations`;
    if (fix === 'open_settings') return `/store/${storeId}/settings`;
    return null;
  };
  const run = async (key: string, fn: () => Promise<unknown>, done: string) => {
    setBusy(key);
    try { await fn(); toast.success(done); } catch (e) { toast.error(errMsg(e, 'That did not work. Try again.')); } finally { setBusy(null); }
  };

  const renderFix = (item: MoveChecklistItem) => {
    const fix = item.fix;
    if (!fix) return null;
    const to = link(fix);
    if (to) return <Link to={to} className="text-[12.5px] font-semibold text-brand-orange hover:underline">{FIX_LABEL[fix]}</Link>;
    if (fix === 'default_zone' && actions.defaultZone) {
      return <Button size="sm" variant="secondary" loading={busy === 'zone'} disabled={busy !== null} onClick={() => run('zone', actions.defaultZone!, 'Shipping zone made. Check its rate in Settings → Shipping.')}>{FIX_LABEL[fix]}</Button>;
    }
    if (fix === 'final_sync' && actions.finalSync) {
      return <Button size="sm" variant="secondary" loading={busy === 'sync'} disabled={busy !== null} onClick={() => run('sync', actions.finalSync!, 'Catch-up started.')}>{FIX_LABEL[fix]}</Button>;
    }
    if (fix === 'source_address' && actions.saveSourceAddress) {
      return <Button size="sm" variant="secondary" disabled={busy !== null} onClick={() => setAddressOpen(o => !o)}>{FIX_LABEL[fix]}</Button>;
    }
    return null;
  };

  return (
    <SettingsCard
      title={checklist ? 'Ready to sell?' : 'Sync and checkout'}
      tone={danger ? 'danger' : 'default'}
      icon={<RefreshCw size={14} />}
      description={upTo ? `Orders and customers are up to date as of ${upTo}.` : undefined}
    >
      <div className="flex flex-col gap-3">
        {checklist ? (
          <>
            <p className="m-0 text-[12.5px] leading-relaxed text-charcoal">
              {warnings > 0
                ? `${warnings} thing${warnings > 1 ? 's' : ''} to fix before ${forSeller ? 'your' : 'the'} store can take orders properly.`
                : 'Nothing is blocking orders. A few notes below are worth a look.'}
            </p>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {checklist.map(item => (
                <li key={item.id} className="flex items-start gap-2.5">
                  {item.ok
                    ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" aria-label="Done" />
                    : <AlertCircle size={16} className={`mt-0.5 shrink-0 ${item.severity === 'warning' ? 'text-error' : 'text-brand-orange'}`} aria-label={item.severity === 'warning' ? 'Needs fixing' : 'Note'} />}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-charcoal">{item.label}</div>
                    <div className="text-[12.5px] leading-relaxed text-slate">{item.detail}</div>
                    {!item.ok && <div className="mt-1.5">{renderFix(item)}</div>}
                    {item.fix === 'source_address' && !item.ok && addressOpen && actions.saveSourceAddress && <SourceAddressForm onSave={actions.saveSourceAddress} />}
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            {noCheckout && (
              <Note>
                <strong>{forSeller ? 'Your buyers cannot check out yet.' : 'Buyers cannot check out yet.'}</strong> The store has {checkout!.physicalProducts.toLocaleString()} physical product(s) but no shipping zone, so checkout stops at “no shipping method available”.
                Add one in Settings → Shipping (for example a flat rate for your country).
              </Note>
            )}
            {sync?.switchedOver && (
              <Note>
                {sync.sourceHost} now points to Solvexo, so new orders arrive here directly and the automatic sync is off.
                Orders placed on the old {sourceName} site after {upTo ?? 'the move'} are not here.
              </Note>
            )}
          </>
        )}
        {sync?.auto ? (
          <p className="m-0 text-[12.5px] text-charcoal leading-relaxed">Automatic sync is on: new orders and customers from {sourceName} come over about every 30 minutes{sync.switchedOver ? ' for the first week after your address moved to Solvexo' : ` until ${forSeller ? 'you disconnect or switch your address to Solvexo' : 'it is disconnected or the address is switched to Solvexo'}`}. Products are not changed by it.</p>
        ) : (
          <p className="m-0 text-[12.5px] text-slate leading-relaxed">Automatic sync is off{sync?.switchedOver ? ': your address now points to Solvexo' : `: it needs a finished move with ${sourceName} connected through its API`}.</p>
        )}
      </div>
    </SettingsCard>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <p role="alert" className="m-0 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">{children}</p>;
}

export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-2xl border border-bone bg-white p-4 text-[13px] text-charcoal">
      <AlertCircle size={16} className="shrink-0 text-error" />
      <span className="flex-1">{message}</span>
      <Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button>
    </div>
  );
}

interface ProgressMove {
  status?: string; steps?: Partial<Record<string, MoveStep>>;
  startedAt?: string | null; finishedAt?: string | null; error?: string | null; startedBy?: MoveStartedBy | null;
}

/** Each step of the move with its state and counts, refreshed while it runs. */
export function MoveProgressCard({ steps, move, running, stuck = false, forSeller, pollFailed }: { steps: StepDef[]; move: ProgressMove; running: boolean; stuck?: boolean; forSeller: boolean; pollFailed: boolean }) {
  const stopped = stuck || move.status === 'failed';
  const title = stuck ? 'The move has stalled' : running ? (forSeller ? 'Moving your store' : 'Moving the store') : move.status === 'failed' ? 'The move stopped' : 'Move finished';
  return (
    <SettingsCard
      title={title}
      tone={!running && stopped ? 'danger' : 'default'}
      icon={running ? <Loader2 size={14} className="animate-spin" /> : stopped ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
      description={[
        move.startedAt && `Started ${when(move.startedAt)}${move.startedBy?.kind === 'admin' ? ` by ${move.startedBy.name ?? 'Solvexo'} (Solvexo team)` : ''}`,
        move.finishedAt && !running && `finished ${when(move.finishedAt)}`,
      ].filter(Boolean).join(', ')}
    >
      <div className="flex flex-col gap-2">
        {move.error && <ErrorText>{move.error}</ErrorText>}
        {stuck && <ErrorText>Nothing has happened on this move for a while, so the background work behind it has stopped. Start it again with the button above: what already came over is updated, never copied twice.</ErrorText>}
        {pollFailed && running && <ErrorText>Progress could not be refreshed. The move keeps running; this page tries again every few seconds.</ErrorText>}
        <ul role="status" aria-live="polite" className="m-0 p-0 list-none divide-y divide-fog">
          {steps.map(s => {
            const st = move.steps?.[s.id];
            if (!st) return null;
            const meta = STATUS[st.status] ?? STATUS.pending;
            const nums = s.id === 'giftCards'
              ? (st.created ? `${st.created} to reissue` : '')
              : s.id === 'redirects'
              ? [st.created && `${st.created.toLocaleString()} added`, st.updated && `${st.updated.toLocaleString()} already there`, st.failed && `${st.failed.toLocaleString()} not added`].filter(Boolean).join(' · ')
              : [st.created && `${st.created.toLocaleString()} added`, st.updated && `${st.updated.toLocaleString()} updated`, st.failed && `${st.failed.toLocaleString()} not brought over`].filter(Boolean).join(' · ');
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="w-28 sm:w-32 shrink-0 text-[13px] font-medium text-charcoal">{s.label}</span>
                <Badge color={meta.color} size="sm">{meta.label}</Badge>
                <span className="text-[12.5px] text-slate">{nums}</span>
                {st.note && <span className="basis-full text-[12px] text-slate">{st.note}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </SettingsCard>
  );
}

/** Things to check, as a CSV the seller can work through. */
function downloadProblems(problems: MoveProblem[], steps: StepDef[], fileName: string) {
  const label = Object.fromEntries(steps.map(s => [s.id, s.label]));
  // Names come from the seller's old store: a leading = + - @ is made plain text so a spreadsheet never runs it as a formula.
  const cell = (raw: string) => {
    const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const csv = ['Part,Record,What happened', ...problems.map(p => [label[p.step] ?? p.step, p.ref, p.message].map(cell).join(','))].join('\n');
  // The byte-order mark lets Excel read Urdu and accented names correctly.
  downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), fileName);
}

/** Records that did not come over, or came over with a change: a table and a CSV download. */
export function MoveProblemsCard({ problems, steps, sourceName, csvName }: { problems: MoveProblem[]; steps: StepDef[]; sourceName: string; csvName: string }) {
  const label = useMemo(() => Object.fromEntries(steps.map(s => [s.id, s.label])), [steps]);
  const columns: TableColumn<MoveProblem>[] = [
    { key: 'step', header: 'Part', width: '130px', render: p => label[p.step] ?? p.step },
    { key: 'ref', header: 'Record', render: p => <span className="text-charcoal">{p.ref}</span> },
    { key: 'message', header: 'What happened', render: p => <span className="text-slate">{p.message}</span> },
  ];
  return (
    <SettingsCard title={`${problems.length.toLocaleString()} thing${problems.length === 1 ? '' : 's'} to check`} icon={<ListChecks size={14} />} description={`Records that did not come over, or came over with a change. Fix them in ${sourceName} and run the move again, or add them here by hand.`}>
      <div className="flex flex-col gap-3">
        <div><Button variant="secondary" size="sm" onClick={() => downloadProblems(problems, steps, csvName)}><Download size={13} /> Download list (CSV)</Button></div>
        <Table columns={columns} data={problems} keyExtractor={(_p, i) => i} />
      </div>
    </SettingsCard>
  );
}

/** Check report: the old platform's counts next to what came over, so the seller can see nothing went missing. */
export function MoveReportCard({ load, refreshKey, sourceName, footnote }: { load: () => Promise<MoveReportView>; refreshKey: string; sourceName: string; footnote: string }) {
  const [report, setReport] = useState<MoveReportView | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(r => { if (live) { setReport(r); setFailed(false); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [load, refreshKey, attempt]);

  type Row = MoveReportView['rows'][number];
  const columns: TableColumn<Row>[] = [
    { key: 'label', header: 'What', render: r => <span className="text-charcoal">{r.label}</span> },
    { key: 'source', header: `In ${sourceName}`, align: 'right', render: r => (r.source == null ? '—' : r.source.toLocaleString()) },
    { key: 'solvexo', header: 'Brought over', align: 'right', render: r => r.solvexo.toLocaleString() },
    {
      key: 'check', header: 'Check', width: '110px', render: r => r.source == null ? null
        : r.solvexo >= r.source ? <Badge color="green" size="sm">All here</Badge>
        : <Badge color="yellow" size="sm">{(r.source - r.solvexo).toLocaleString()} missing</Badge>,
    },
  ];
  return (
    <SettingsCard title="Check report" icon={<BarChart3 size={14} />} description={`${sourceName}'s own numbers next to what came over. A gap means some records are listed under Things to check.`}>
      {failed ? (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border border-bone bg-white p-4 text-[13px] text-charcoal">
          <AlertCircle size={16} className="shrink-0 text-error" />
          <span className="flex-1">Could not load the report.</span>
          <Button variant="secondary" size="sm" onClick={() => setAttempt(a => a + 1)}>Retry</Button>
        </div>
      ) : !report ? (
        <div className="h-48 rounded-xl bg-cream animate-pulse" />
      ) : (
        <div className="flex flex-col gap-3">
          <Table columns={columns} data={report.rows} keyExtractor={r => r.id} />
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-[12.5px]">
            <span className="text-slate">Sales in {sourceName}: <b className="text-charcoal">{money(report.sales.source)}</b></span>
            <span className="text-slate">Sales brought over: <b className="text-charcoal">{money(report.sales.solvexo)}</b></span>
          </div>
          <p className="m-0 text-[12px] text-slate">{footnote}</p>
        </div>
      )}
    </SettingsCard>
  );
}

/** "Set your password" emails to imported customers: previewed first, sent only when asked, once per customer. */
export function MoveInvitesCard<M>({ invites, preview: loadPreview, send: sendInvites, onChanged, forSeller, description }: {
  invites: MoveInvites | null | undefined;
  preview: () => Promise<InvitePreview>;
  send: () => Promise<M>;
  onChanged: (m: M) => void;
  forSeller: boolean;
  description: string;
}) {
  const toast = useToast();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [opening, setOpening] = useState(false);
  const [sending, setSending] = useState(false);
  const inv = invites;
  const busy = inv?.status === 'queued' || inv?.status === 'sending';

  const open = async () => {
    setOpening(true);
    try { setPreview(await loadPreview()); }
    catch (e) { toast.error(errMsg(e, 'Could not load the email preview.')); }
    finally { setOpening(false); }
  };
  const send = async () => {
    setSending(true);
    try { onChanged(await sendInvites()); setPreview(null); toast.success('The invites are being sent.'); }
    catch (e) { toast.error(errMsg(e, 'Could not start the invites.')); }
    finally { setSending(false); }
  };

  return (
    <SettingsCard title="Invite customers to set a password" icon={<Mail size={14} />} description={description}>
      <div className="flex flex-col gap-3">
        {inv && (
          <p role="status" aria-live="polite" className="m-0 text-[12.5px] text-charcoal">
            {[
              busy ? `Sending: ${inv.sent.toLocaleString()} of ${inv.total.toLocaleString()} sent` : inv.status === 'failed' ? `Stopped: ${inv.sent.toLocaleString()} of ${inv.total.toLocaleString()} sent` : `${inv.sent.toLocaleString()} of ${inv.total.toLocaleString()} sent`,
              inv.failed ? `${inv.failed.toLocaleString()} not delivered` : null,
            ].filter(Boolean).join(' · ')}
          </p>
        )}
        {inv?.status === 'failed' && inv.error && <ErrorText>{inv.error}</ErrorText>}
        <p className="m-0 text-[12px] text-slate">{forSeller ? 'Send it once you are ready to go live on Solvexo' : 'Send it once the seller is ready to go live on Solvexo'}, after the last catch-up. It goes out at about 2,400 emails an hour.</p>
        <div>
          <Button variant="secondary" onClick={open} disabled={busy || opening} loading={opening}>Preview and send</Button>
        </div>
      </div>
      {preview && (
        <Modal
          width={720}
          title={preview.count ? `Email ${preview.count.toLocaleString()} customer${preview.count === 1 ? '' : 's'}?` : 'Nobody left to invite'}
          onClose={() => setPreview(null)}
          footer={(
            <>
              <Button variant="ghost" onClick={() => setPreview(null)} disabled={sending}>Cancel</Button>
              {preview.count > 0 && <Button variant="primary" onClick={send} loading={sending}>Send {preview.count.toLocaleString()} email{preview.count === 1 ? '' : 's'}</Button>}
            </>
          )}
        >
          {preview.count === 0 ? (
            <p className="m-0 text-[12.5px] text-slate">Every customer who came over has already been invited or has set a password.</p>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-[12.5px] text-slate">Subject: <b className="text-charcoal">{preview.subject}</b></p>
              <iframe title="Invite email preview" srcDoc={preview.html} sandbox="" className="w-full h-[60vh] border border-bone rounded-lg bg-white" />
            </div>
          )}
        </Modal>
      )}
    </SettingsCard>
  );
}

/** What is left to do to go live on Solvexo after the move: each screen passes its own steps. */
export function SwitchoverGuideCard({ steps, forSeller }: { steps: ReactNode[]; forSeller: boolean }) {
  return (
    <SettingsCard title="Switch over to Solvexo" icon={<Globe size={14} />} description={forSeller ? 'When you are ready to go live, in this order.' : 'When the seller is ready to go live, in this order.'}>
      <ol className="m-0 pl-5 flex flex-col gap-1.5 text-[12.5px] text-charcoal leading-relaxed">
        {steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
    </SettingsCard>
  );
}
