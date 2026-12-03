import { useEffect, useState } from 'react';
import { AlertCircle, BarChart3, Download, Mail } from 'lucide-react';
import { Badge, Button, Modal, Table, type TableColumn } from '@/components/comman/ui';
import { SettingsCard } from '@/components/comman/settings';
import { useToast } from '@/contexts/ToastContext';
import { downloadBlob } from '@/utils/downloadBlob';
import { currencySymbol, fmt2 } from '@/utils/currency';
import { MOVE_STEPS, type InvitePreview, type MoveReport, type ShopifyMove, type ShopifyMoveApi } from '@/api/services/shopifyMigration';

const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const money = (sales: Record<string, number> | null | undefined) =>
  !sales || !Object.keys(sales).length ? '—' : Object.entries(sales).map(([cur, n]) => `${currencySymbol(cur)}${fmt2(n)}`).join(' · ');

/** Check report: Shopify's counts next to what came over, so the seller can see nothing went missing. */
export function ReportCard({ api, refreshKey }: { api: ShopifyMoveApi; refreshKey: string }) {
  const [report, setReport] = useState<MoveReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    api.report().then(r => { if (live) { setReport(r); setFailed(false); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [api, refreshKey, attempt]);

  type Row = MoveReport['rows'][number];
  const columns: TableColumn<Row>[] = [
    { key: 'label', header: 'What', render: r => <span className="text-charcoal">{r.label}</span> },
    { key: 'shopify', header: 'In Shopify', align: 'right', render: r => (r.shopify == null ? '—' : r.shopify.toLocaleString()) },
    { key: 'solvexo', header: 'Brought over', align: 'right', render: r => r.solvexo.toLocaleString() },
    {
      key: 'check', header: 'Check', width: '110px', render: r => r.shopify == null ? null
        : r.solvexo >= r.shopify ? <Badge color="green" size="sm">All here</Badge>
        : <Badge color="yellow" size="sm">{(r.shopify - r.solvexo).toLocaleString()} missing</Badge>,
    },
  ];
  return (
    <SettingsCard title="Check report" icon={<BarChart3 size={14} />} description="Shopify's own numbers next to what came over. A gap means some records are listed under Things to check.">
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
            <span className="text-slate">Sales in Shopify: <b className="text-charcoal">{money(report.sales.shopify)}</b></span>
            <span className="text-slate">Sales brought over: <b className="text-charcoal">{money(report.sales.solvexo)}</b></span>
          </div>
          <p className="m-0 text-[12px] text-slate">Shopify counts products, customers and orders live; the sales total is from the last full move (test orders left out).</p>
        </div>
      )}
    </SettingsCard>
  );
}

/** Things to check, as a CSV the seller can work through. */
function downloadProblems(problems: NonNullable<ShopifyMove['problems']>) {
  const label = Object.fromEntries(MOVE_STEPS.map(s => [s.id, s.label]));
  // Names come from the seller's Shopify data: a leading = + - @ is made plain text so a spreadsheet never runs it as a formula.
  const cell = (raw: string) => {
    const v = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const csv = ['Part,Record,What happened', ...problems.map(p => [label[p.step] ?? p.step, p.ref, p.message].map(cell).join(','))].join('\n');
  // The byte-order mark lets Excel read Urdu and accented names correctly.
  downloadBlob(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }), 'shopify-move-things-to-check.csv');
}

export function ProblemsDownload({ problems }: { problems: NonNullable<ShopifyMove['problems']> }) {
  return <Button variant="secondary" size="sm" onClick={() => downloadProblems(problems)}><Download size={13} /> Download list (CSV)</Button>;
}

/** "Set your password" emails to imported customers: previewed first, sent only when asked, once per customer. */
export function InvitesCard({ api, move, onChanged, forSeller }: { api: ShopifyMoveApi; move: ShopifyMove; onChanged: (m: ShopifyMove) => void; forSeller: boolean }) {
  const toast = useToast();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [opening, setOpening] = useState(false);
  const [sending, setSending] = useState(false);
  const inv = move.invites;
  const busy = inv?.status === 'queued' || inv?.status === 'sending';

  const open = async () => {
    setOpening(true);
    try { setPreview(await api.invitePreview()); }
    catch (e) { toast.error(errMsg(e, 'Could not load the email preview.')); }
    finally { setOpening(false); }
  };
  const send = async () => {
    setSending(true);
    try { onChanged(await api.sendInvites()); setPreview(null); toast.success('The invites are being sent.'); }
    catch (e) { toast.error(errMsg(e, 'Could not start the invites.')); }
    finally { setSending(false); }
  };

  return (
    <SettingsCard
      title="Invite customers to set a password"
      icon={<Mail size={14} />}
      description={`Shopify does not let anyone copy passwords. This emails each customer who came over a link to set a new one on ${forSeller ? 'your' : 'the'} store. Nobody is emailed twice.`}
    >
      <div className="flex flex-col gap-3">
        {inv && (
          <p role="status" aria-live="polite" className="m-0 text-[12.5px] text-charcoal">
            {[
              busy ? `Sending: ${inv.sent.toLocaleString()} of ${inv.total.toLocaleString()} sent` : inv.status === 'failed' ? `Stopped: ${inv.sent.toLocaleString()} of ${inv.total.toLocaleString()} sent` : `${inv.sent.toLocaleString()} of ${inv.total.toLocaleString()} sent`,
              inv.failed ? `${inv.failed.toLocaleString()} not delivered` : null,
            ].filter(Boolean).join(' · ')}
          </p>
        )}
        {inv?.status === 'failed' && inv.error && <p role="alert" className="m-0 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">{inv.error}</p>}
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
