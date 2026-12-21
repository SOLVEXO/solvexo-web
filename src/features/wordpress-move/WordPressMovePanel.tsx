import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ArrowRightLeft, FileUp, KeyRound, Plug } from 'lucide-react';
import { Button, FileDropSelect, Input, Modal } from '@/components/comman/ui';
import { SettingsCard, SettingsChoice, SettingsGroupLabel } from '@/components/comman/settings';
import { useToast } from '@/contexts/ToastContext';
import {
  WOO_MOVE_STEPS, WOO_UPLOAD_MAX_BYTES,
  type WooMove, type WooMoveApi, type WooMoveReport, type WooUpload, type WooUploadKind,
} from '@/api/services/wooMigration';
import { ErrorText, LoadFailed, MoveHealthCard, MoveInvitesCard, MoveProblemsCard, MoveProgressCard, MoveReportCard, Note, SwitchoverGuideCard } from '@/features/store-move/MoveParts';
import { errMsg, fmt, when, type MoveReportView } from '@/features/store-move/moveUtils';

const toReportView = (r: WooMoveReport): MoveReportView => ({
  rows: r.rows.map(x => ({ id: x.id, label: x.label, source: x.woocommerce, solvexo: x.solvexo })),
  sales: { source: r.sales.woocommerce, solvexo: r.sales.solvexo },
});
const stepLabel = Object.fromEntries(WOO_MOVE_STEPS.map(s => [s.id, s.label]));

/**
 * Move from WordPress (WooCommerce): connect with WooCommerce REST API keys and/or upload the export files, start the
 * move, watch each step, then see what could not come over. Used by the seller (Settings → Move from WordPress) and by
 * Super Admin acting for a store; only `api` differs. Built from the same parts as Move from Shopify.
 */
/** `forSeller`: the seller's own words ("your store"); false on the admin page, where a Solvexo team member acts for them. */
export function WordPressMovePanel({ api, forSeller = true, storeId }: { api: WooMoveApi; forSeller?: boolean; storeId?: string }) {
  const toast = useToast();
  const [move, setMove] = useState<WooMove | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState<'start' | 'catchUp' | 'disconnect' | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [pollFailed, setPollFailed] = useState(false);

  const fetchMove = useCallback(() => api.get().then(m => { setMove(m); setLoadError(''); }).catch(e => setLoadError(errMsg(e, 'Could not load the move.'))), [api]);
  useEffect(() => { void fetchMove(); }, [fetchMove]);
  const load = () => { setLoadError(''); void fetchMove(); };
  const loadReport = useCallback(() => api.report().then(toReportView), [api]);

  // While a move runs, refresh every few seconds.
  const inProgress = move?.status === 'queued' || move?.status === 'running';
  // Stuck (the worker never took it, or stopped): the buttons open again so the move can be started again.
  const stuck = inProgress && !!move?.stuck;
  const running = inProgress && !stuck;
  const inviting = move?.invites?.status === 'queued' || move?.invites?.status === 'sending';
  useEffect(() => {
    if (!inProgress && !inviting) return;
    const t = setInterval(() => { api.get().then(m => { setMove(m); setPollFailed(false); }).catch(() => setPollFailed(true)); }, 4000);
    return () => clearInterval(t);
  }, [inProgress, inviting, api]);

  const act = async (kind: 'start' | 'catchUp' | 'disconnect') => {
    setBusy(kind);
    try {
      if (kind === 'disconnect') { setMove(await api.disconnect()); setConfirmDisconnect(false); toast.success('WordPress disconnected.'); }
      else { setMove(await api.start(kind === 'catchUp')); toast.success(kind === 'catchUp' ? 'Catch-up started.' : 'The move has started.'); }
    } catch (e) {
      toast.error(errMsg(e, 'That did not work. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  if (loadError) return <LoadFailed message={loadError} onRetry={load} />;
  if (!move) return <div className="h-48 rounded-xl bg-cream animate-pulse" />;

  const hasRun = !!move.startedAt;
  const done = hasRun && !running && move.status === 'done';
  // Steps nothing can bring yet (customers, orders and coupons need the API keys).
  const missing = WOO_MOVE_STEPS.filter(s => move.sources?.[s.id] === null);
  const customersByApi = move.sources?.customers === 'api';
  return (
    <div className="flex flex-col gap-4">
      <ConnectCard api={api} move={move} onChanged={setMove} forSeller={forSeller} locked={running} />

      {move.connected && (
        <SettingsCard
          title={hasRun ? 'The move' : 'Ready to move'}
          icon={<ArrowRightLeft size={14} />}
          description={[move.api && 'API keys', move.uploads.productsCsv && 'products CSV', move.uploads.wordpressXml && 'WordPress export'].filter(Boolean).join(' · ').replace(/^./, c => c.toUpperCase()) || undefined}
        >
          <div className="flex flex-col gap-3">
            {!!missing.length && (
              <Note>
                Not included: {missing.map(s => s.label.toLowerCase()).join(', ')}. {missing.some(s => ['customers', 'orders', 'discounts', 'shipping'].includes(s.id)) ? 'Connect with the WooCommerce API keys to bring them.' : 'Connect with the API keys or upload the export file that has them.'}
              </Note>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => act('start')} disabled={running || busy !== null} loading={busy === 'start'}>
                <ArrowRightLeft size={14} /> {hasRun ? 'Run the full move again' : 'Start the move'}
              </Button>
              {move.canCatchUp && (
                <Button variant="secondary" onClick={() => act('catchUp')} disabled={running || busy !== null} loading={busy === 'catchUp'}>
                  Catch up on new orders and customers
                </Button>
              )}
              <Button variant="ghost" onClick={() => setConfirmDisconnect(true)} disabled={running || busy !== null}>Disconnect</Button>
            </div>
            <p className="m-0 text-[12px] text-slate leading-relaxed">
              Running it again is safe: what came over before is updated, never copied twice. Stock is only set when a product first comes over.
              Old orders come in as history: they never change stock, send emails or charge anyone.
            </p>
          </div>
        </SettingsCard>
      )}

      {(hasRun || move.connected) && (
        <MoveHealthCard
          health={move} sourceName="WooCommerce" forSeller={forSeller} storeId={storeId}
          actions={{
            defaultZone: async () => { setMove(await api.defaultZone()); },
            finalSync: move.canCatchUp ? async () => { setMove(await api.start(true)); } : undefined,
            saveSourceAddress: move.api ? async (ip: string) => { setMove(await api.sourceAddress(ip)); } : undefined,
          }}
        />
      )}
      {hasRun && <MoveProgressCard steps={WOO_MOVE_STEPS} move={move} running={running} stuck={stuck} forSeller={forSeller} pollFailed={pollFailed} />}
      {hasRun && !running && (
        <MoveReportCard
          load={loadReport}
          refreshKey={move.finishedAt ?? ''}
          sourceName="WooCommerce"
          footnote="With the API keys, WooCommerce's counts are read live; otherwise they come from the uploaded files. The sales total is from the last full move (unfinished checkouts and the bin left out)."
        />
      )}
      {!!move.problems?.length && <MoveProblemsCard problems={move.problems} steps={WOO_MOVE_STEPS} sourceName="WordPress" csvName="wordpress-move-things-to-check.csv" />}
      {done && customersByApi && (
        <MoveInvitesCard
          invites={move.invites}
          preview={api.invitePreview}
          send={api.sendInvites}
          onChanged={setMove}
          forSeller={forSeller}
          description={`WordPress keeps passwords scrambled, so they cannot be copied. This emails each customer who came over a link to set a new one on ${forSeller ? 'your' : 'the'} store. Nobody is emailed twice.`}
        />
      )}
      {done && <SwitchoverGuideCard forSeller={forSeller} steps={wordpressSwitchover(forSeller, !!move.canCatchUp, customersByApi)} />}
      {confirmDisconnect && (
        <Modal
          title="Disconnect WordPress?"
          onClose={() => setConfirmDisconnect(false)}
          footer={(
            <>
              <Button variant="ghost" onClick={() => setConfirmDisconnect(false)} disabled={busy !== null}>Cancel</Button>
              <Button variant="primary" onClick={() => act('disconnect')} loading={busy === 'disconnect'}>Disconnect</Button>
            </>
          )}
        >
          <p className="text-[12.5px] text-slate m-0">The saved API keys and uploaded files are deleted. Everything already brought over stays. To move again later, connect again: records that came over before are updated, not copied.</p>
        </Modal>
      )}
    </div>
  );
}

/** Going live after a WordPress move. */
function wordpressSwitchover(forSeller: boolean, canCatchUp: boolean, invites: boolean) {
  const your = forSeller ? 'your' : 'the seller’s';
  return [
    canCatchUp
      ? <>Run <b>Catch up on new orders and customers</b> just before the switch, so the newest orders come over.</>
      : <>If products, pages or posts changed in WordPress since the move, upload fresh export files and run the move again just before the switch.</>,
    <>Point {your} domain to Solvexo: in <b>Settings → Domains</b>, add the domain and change its DNS records where it was bought (often the web host), as shown there.</>,
    <>Old links already work: product, category, page and post links from WordPress now open their new pages (see Old links above).</>,
    ...(invites ? [<>Invite customers to set a password (above).</>] : []),
    <>Once the domain opens the Solvexo store, the WordPress site can be closed. Delete the API key in <b>WooCommerce → Settings → Advanced → REST API</b>.</>,
  ];
}

type Method = 'api' | 'upload';

/** How the move reads the WordPress shop: REST API keys (recommended) and/or uploaded export files. Both can be used. */
function ConnectCard({ api, move, onChanged, forSeller, locked }: { api: WooMoveApi; move: WooMove; onChanged: (m: WooMove) => void; forSeller: boolean; locked: boolean }) {
  const hasUploads = !!(move.uploads.productsCsv || move.uploads.wordpressXml);
  const [picked, setPicked] = useState<Method | null>(null);
  const method: Method = picked ?? (move.api || !hasUploads ? 'api' : 'upload');
  const uploadCount = [move.uploads.productsCsv, move.uploads.wordpressXml].filter(Boolean).length;

  return (
    <SettingsCard
      title={forSeller ? 'Connect your WordPress shop' : 'Connect the seller’s WordPress shop'}
      icon={<Plug size={14} />}
      description={`Bring ${forSeller ? 'your' : 'their'} WooCommerce products, categories, customers, order history, pages, blog posts and coupons over in one go.`}
    >
      <div className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="How to connect" className="grid gap-2 sm:grid-cols-2">
          <SettingsChoice
            name="woo-connect-method"
            checked={method === 'api'}
            onChange={() => setPicked('api')}
            icon={<KeyRound size={14} />}
            label={`WooCommerce API keys (recommended)${move.api ? ' · connected' : ''}`}
            description="Moves everything, and can catch up on new orders later."
          />
          <SettingsChoice
            name="woo-connect-method"
            checked={method === 'upload'}
            onChange={() => setPicked('upload')}
            icon={<FileUp size={14} />}
            label={`Upload export files${uploadCount ? ` · ${uploadCount} uploaded` : ''}`}
            description="When the web host blocks the API. Brings products, categories, pages and blog posts."
          />
        </div>
        <p className="m-0 -mt-2 text-[12px] text-slate">You can use both: the files fill in what the keys cannot reach, such as draft pages and posts.</p>

        {method === 'api'
          ? (move.api ? <ApiConnected move={move} api={api} onChanged={onChanged} forSeller={forSeller} locked={locked} /> : <ApiKeysForm api={api} onChanged={onChanged} forSeller={forSeller} locked={locked} />)
          : <UploadFiles api={api} move={move} onChanged={onChanged} locked={locked} />}
      </div>
    </SettingsCard>
  );
}

function ApiConnected({ move, api, onChanged, forSeller, locked }: { move: WooMove; api: WooMoveApi; onChanged: (m: WooMove) => void; forSeller: boolean; locked: boolean }) {
  const [replacing, setReplacing] = useState(false);
  const conn = move.api!;
  const site = conn.site;
  const c = site?.counts;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-bone px-4 py-3">
      <div>
        <p className="m-0 text-[13px] font-semibold text-charcoal">{site?.name ? `Connected to ${site.name}` : 'Connected to WooCommerce'}</p>
        <p className="m-0 mt-0.5 text-[12.5px] text-slate">
          {[conn.siteUrl, site?.wcVersion && `WooCommerce ${site.wcVersion}`, site?.wpVersion && `WordPress ${site.wpVersion}`, site?.currency && `sells in ${site.currency}`].filter(Boolean).join(' · ')}
        </p>
      </div>
      {c && (
        <p className="m-0 text-[12.5px] text-slate">
          In WooCommerce: {fmt(c.products)} products · {fmt(c.customers)} customers · {fmt(c.orders)} orders · {fmt(c.coupons)} coupons · {fmt(c.pages)} pages · {fmt(c.posts)} blog posts
        </p>
      )}
      <p className="m-0 text-[12px] text-slate">Consumer key <code className="font-mono text-[11.5px] bg-cream rounded px-1">{conn.keyHint ?? 'saved'}</code>{conn.connectedAt ? `, connected ${when(conn.connectedAt)}` : ''}. The secret is stored encrypted and never shown again.</p>
      {move.storeCurrency && site?.currency && move.storeCurrency !== site.currency && (
        <Note>{forSeller ? 'Your' : 'The'} WooCommerce shop sells in {site.currency} but this store uses {move.storeCurrency}. Prices come over as numbers, unchanged; old orders keep {site.currency}.</Note>
      )}
      {replacing
        ? <ApiKeysForm api={api} onChanged={m => { setReplacing(false); onChanged(m); }} forSeller={forSeller} locked={locked} initialSiteUrl={conn.siteUrl} onCancel={() => setReplacing(false)} />
        : <div><Button variant="secondary" size="sm" onClick={() => setReplacing(true)} disabled={locked}>Use different keys</Button></div>}
    </div>
  );
}

function ApiKeysForm({ api, onChanged, forSeller, locked, initialSiteUrl = '', onCancel }: {
  api: WooMoveApi; onChanged: (m: WooMove) => void; forSeller: boolean; locked: boolean; initialSiteUrl?: string; onCancel?: () => void;
}) {
  const toast = useToast();
  const [siteUrl, setSiteUrl] = useState(initialSiteUrl);
  const [consumerKey, setConsumerKey] = useState('');
  const [consumerSecret, setConsumerSecret] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const ready = siteUrl.trim() && consumerKey.trim() && consumerSecret.trim();

  const connect = async () => {
    setSaving(true);
    setError('');
    try {
      const m = await api.connect({ siteUrl: siteUrl.trim(), consumerKey: consumerKey.trim(), consumerSecret: consumerSecret.trim() });
      setConsumerKey('');
      setConsumerSecret('');
      toast.success('WooCommerce connected.');
      onChanged(m);
    } catch (e) {
      setError(errMsg(e, 'Could not connect to WooCommerce.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <SettingsGroupLabel className="mb-2">{forSeller ? 'In WordPress (about 2 minutes)' : 'The seller does this in WordPress (about 2 minutes)'}</SettingsGroupLabel>
        <ol className="m-0 pl-5 flex flex-col gap-1.5 text-[12.5px] text-charcoal leading-relaxed">
          <li>In the WordPress admin, open <b>WooCommerce → Settings → Advanced → REST API</b>.</li>
          <li>Choose <b>Add key</b>. Name it "Solvexo move" and set <b>Permissions</b> to <b>Read</b>.</li>
          <li>Choose <b>Generate API key</b>, then copy the <b>Consumer key</b> and <b>Consumer secret</b> into the boxes below.</li>
        </ol>
      </div>
      <Input label="Site address" placeholder="https://your-shop.com" value={siteUrl} onChange={e => setSiteUrl(e.target.value)} autoComplete="off" />
      <Input label="Consumer key" placeholder="ck_…" value={consumerKey} onChange={e => setConsumerKey(e.target.value)} autoComplete="off" />
      <Input label="Consumer secret" placeholder="cs_…" type="password" value={consumerSecret} onChange={e => setConsumerSecret(e.target.value)} autoComplete="new-password" />
      <p className="m-0 text-[12px] text-slate">The key can only read. It is stored encrypted and nothing on the WordPress site is changed. Your WordPress password is never needed.</p>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={connect} disabled={!ready || saving || locked} loading={saving}>Connect</Button>
        {onCancel && <Button variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>}
      </div>
    </div>
  );
}

const UPLOADS: { kind: WooUploadKind; key: 'productsCsv' | 'wordpressXml'; title: string; how: ReactNode; accept: string; pick: string; ext: string }[] = [
  {
    kind: 'products_csv', key: 'productsCsv', title: 'Products CSV', accept: '.csv,text/csv', pick: 'Choose the products CSV', ext: 'csv',
    how: <>In the WordPress admin: <b>Products → Export → Generate CSV</b>. Brings products, their variations and categories.</>,
  },
  {
    kind: 'wordpress_xml', key: 'wordpressXml', title: 'WordPress export (XML)', accept: '.xml,text/xml,application/xml', pick: 'Choose the WordPress export', ext: 'xml',
    how: <>In the WordPress admin: <b>Tools → Export → All content → Download Export File</b>. Brings pages and blog posts, drafts included.</>,
  },
];

function UploadFiles({ api, move, onChanged, locked }: { api: WooMoveApi; move: WooMove; onChanged: (m: WooMove) => void; locked: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {!move.api && !!move.uploadCannotBring?.length && (
        <Note>
          <span className="block mb-1">Export files cannot bring everything:</span>
          <ul className="m-0 pl-4 flex flex-col gap-0.5">
            {move.uploadCannotBring.map(u => <li key={u.step}><b>{stepLabel[u.step] ?? u.step}:</b> {u.message}</li>)}
          </ul>
        </Note>
      )}
      {UPLOADS.map(u => <UploadRow key={u.kind} spec={u} uploaded={move.uploads[u.key]} api={api} onChanged={onChanged} locked={locked} />)}
      <p className="m-0 text-[12px] text-slate">Upload each file exactly as WordPress made it, up to 100 MB. Uploading a file again replaces the last one; nothing is brought in until the move starts.</p>
    </div>
  );
}

const countText = (kind: WooUploadKind, c: Record<string, number>) => (kind === 'products_csv'
  ? `${fmt(c.products)} products · ${fmt(c.variations)} variations · ${fmt(c.categories)} categories`
  : `${fmt(c.pages)} pages · ${fmt(c.posts)} blog posts · ${fmt(c.categories)} categories`);

function UploadRow({ spec, uploaded, api, onChanged, locked }: { spec: (typeof UPLOADS)[number]; uploaded: WooUpload | null; api: WooMoveApi; onChanged: (m: WooMove) => void; locked: boolean }) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [allWarnings, setAllWarnings] = useState(false);

  const pick = (f: File | null) => {
    setError('');
    if (f && f.size > WOO_UPLOAD_MAX_BYTES) { setFile(null); setError('The file is larger than 100 MB. Export in smaller parts and upload each.'); return; }
    if (f && f.name.toLowerCase().split('.').pop() !== spec.ext) { setFile(null); setError(`This needs the .${spec.ext} file WordPress made.`); return; }
    setFile(f);
  };
  const upload = async () => {
    if (!file) return;
    setSaving(true);
    setError('');
    try {
      onChanged(await api.upload(spec.kind, file));
      setFile(null);
      toast.success(`${spec.title} uploaded.`);
    } catch (e) {
      setError(errMsg(e, 'The file could not be uploaded.'));
    } finally {
      setSaving(false);
    }
  };
  const warnings = uploaded?.warnings ?? [];
  const shown = allWarnings ? warnings : warnings.slice(0, 5);

  return (
    <section aria-label={spec.title} className="flex flex-col gap-2 rounded-xl border border-bone px-4 py-3">
      <div>
        <p className="m-0 text-[13px] font-semibold text-charcoal">{spec.title}</p>
        <p className="m-0 mt-0.5 text-[12.5px] text-slate leading-relaxed">{spec.how}</p>
      </div>
      {uploaded && (
        <div className="flex flex-col gap-1 text-[12.5px]">
          <p className="m-0 text-charcoal"><b>{uploaded.fileName}</b> <span className="text-slate">· uploaded {when(uploaded.uploadedAt)}</span></p>
          <p className="m-0 text-slate">{countText(spec.kind, uploaded.counts ?? {})}{uploaded.units ? ` · weights in ${uploaded.units.weight}, sizes in ${uploaded.units.dimension}` : ''}</p>
          {!!warnings.length && (
            <Note>
              <span className="block mb-1">{warnings.length.toLocaleString()} row{warnings.length === 1 ? '' : 's'} to look at:</span>
              <ul className="m-0 pl-4 flex flex-col gap-0.5">{shown.map((w, i) => <li key={i}>{w}</li>)}</ul>
              {warnings.length > 5 && (
                <button type="button" onClick={() => setAllWarnings(v => !v)} className="mt-1 bg-transparent border-0 p-0 cursor-pointer text-[12px] font-semibold text-brand-orange">
                  {allWarnings ? 'Show fewer' : `Show all ${warnings.length.toLocaleString()}`}
                </button>
              )}
            </Note>
          )}
        </div>
      )}
      <FileDropSelect value={file} onChange={pick} accept={spec.accept} label={uploaded ? `${spec.pick} again` : spec.pick} />
      {error && <ErrorText>{error}</ErrorText>}
      {file && (
        <div>
          <Button size="sm" onClick={upload} disabled={saving || locked} loading={saving}>{uploaded ? 'Upload and replace' : 'Upload'}</Button>
        </div>
      )}
    </section>
  );
}
