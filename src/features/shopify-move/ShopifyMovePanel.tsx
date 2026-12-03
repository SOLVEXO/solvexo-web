import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRightLeft, CheckCircle2, Gift, ListChecks, Loader2, Plug, TriangleAlert } from 'lucide-react';
import { Badge, Button, Input, Modal, Table, type TableColumn } from '@/components/comman/ui';
import { SettingsCard, SettingsGroupLabel } from '@/components/comman/settings';
import { currencySymbol, fmt2 } from '@/utils/currency';
import { useToast } from '@/contexts/ToastContext';
import { MOVE_STEPS, type MoveStep, type ShopifyMove, type ShopifyMoveApi } from '@/api/services/shopifyMigration';
import type { BadgeColor } from '@/types';
import { InvitesCard, ProblemsDownload, ReportCard } from './ShopifyMoveSwitchover';

const STATUS: Record<MoveStep['status'], { label: string; color: BadgeColor }> = {
  pending: { label: 'Waiting', color: 'gray' }, running: { label: 'Moving', color: 'blue' }, done: { label: 'Done', color: 'green' },
  skipped: { label: 'Skipped', color: 'gray' }, failed: { label: 'Stopped', color: 'red' },
};
const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');

/**
 * Move from Shopify: connect the seller's Shopify store, start the move, watch each step, then see what could not come
 * over. Used by the seller (Settings → Move from Shopify) and by Super Admin acting for a store; only `api` differs.
 */
/** `forSeller`: the seller's own words ("your store"); false on the admin page, where a Solvexo team member acts for them. */
export function ShopifyMovePanel({ api, forSeller = true }: { api: ShopifyMoveApi; forSeller?: boolean }) {
  const toast = useToast();
  const [move, setMove] = useState<ShopifyMove | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState<'start' | 'catchUp' | 'disconnect' | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [pollFailed, setPollFailed] = useState(false);

  const fetchMove = useCallback(() => api.get().then(m => { setMove(m); setLoadError(''); }).catch(e => setLoadError(errMsg(e, 'Could not load the move.'))), [api]);
  useEffect(() => { void fetchMove(); }, [fetchMove]);
  const load = () => { setLoadError(''); void fetchMove(); };

  // While a move runs, refresh every few seconds.
  const running = move?.status === 'queued' || move?.status === 'running';
  const inviting = move?.invites?.status === 'queued' || move?.invites?.status === 'sending';
  useEffect(() => {
    if (!running && !inviting) return;
    const t = setInterval(() => { api.get().then(m => { setMove(m); setPollFailed(false); }).catch(() => setPollFailed(true)); }, 4000);
    return () => clearInterval(t);
  }, [running, inviting, api]);

  const act = async (kind: 'start' | 'catchUp' | 'disconnect') => {
    setBusy(kind);
    try {
      if (kind === 'disconnect') { setMove(await api.disconnect()); setConfirmDisconnect(false); toast.success('Shopify disconnected.'); }
      else { setMove(await api.start(kind === 'catchUp')); toast.success(kind === 'catchUp' ? 'Catch-up started.' : 'The move has started.'); }
    } catch (e) {
      toast.error(errMsg(e, 'That did not work. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  if (loadError) {
    return (
      <div role="alert" className="flex items-center gap-3 rounded-2xl border border-bone bg-white p-4 text-[13px] text-charcoal">
        <AlertCircle size={16} className="shrink-0 text-error" />
        <span className="flex-1">{loadError}</span>
        <Button variant="secondary" size="sm" onClick={load}>Retry</Button>
      </div>
    );
  }
  if (!move) return <div className="h-48 rounded-xl bg-cream animate-pulse" />;
  if (!move.connected) return <ConnectCard api={api} onConnected={setMove} forSeller={forSeller} />;

  const counts = move.shop?.counts;
  const hasRun = !!move.startedAt;
  return (
    <div className="flex flex-col gap-4">
      <SettingsCard
        title={move.shop?.name ? `Connected to ${move.shop.name}` : 'Connected to Shopify'}
        icon={<Plug size={14} />}
        description={`${move.shopDomain}${move.shop?.currencyCode ? ` · sells in ${move.shop.currencyCode}` : ''}${move.shop?.plan ? ` · ${move.shop.plan} plan` : ''}`}
      >
        <div className="flex flex-col gap-3">
          {counts && (
            <p className="m-0 text-[12.5px] text-slate">
              In Shopify: {fmt(counts.products)} products · {fmt(counts.customers)} customers · {fmt(counts.orders)} orders
            </p>
          )}
          {move.storeCurrency && move.shop?.currencyCode && move.storeCurrency !== move.shop.currencyCode && (
            <Note>{forSeller ? 'Your' : 'The'} Shopify store sells in {move.shop.currencyCode} but this store uses {move.storeCurrency}. Prices come over as numbers, unchanged; old orders keep {move.shop.currencyCode}.</Note>
          )}
          {!!move.missingOptional?.length && (
            <Note>
              The Shopify app cannot read {move.missingOptional.map(m => m.what).join(', ')}, so {move.missingOptional.length === 1 ? 'that part is' : 'those parts are'} skipped.
              To include them, give the app those read permissions in Shopify, reinstall it on the store, then connect again.
            </Note>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => act('start')} disabled={running || busy !== null} loading={busy === 'start'}>
              <ArrowRightLeft size={14} /> {hasRun ? 'Run the full move again' : 'Start the move'}
            </Button>
            {move.syncedFrom && (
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

      {hasRun && <ProgressCard move={move} running={running} forSeller={forSeller} pollFailed={pollFailed} />}
      {hasRun && !running && <ReportCard api={api} refreshKey={move.finishedAt ?? ''} />}
      {!!move.problems?.length && <ProblemsCard problems={move.problems} />}
      {!!move.giftCardsToReissue?.length && <GiftCardsCard cards={move.giftCardsToReissue} />}
      {hasRun && !running && move.status === 'done' && <InvitesCard api={api} move={move} onChanged={setMove} forSeller={forSeller} />}
      {confirmDisconnect && (
        <Modal
          title="Disconnect Shopify?"
          onClose={() => setConfirmDisconnect(false)}
          footer={(
            <>
              <Button variant="ghost" onClick={() => setConfirmDisconnect(false)} disabled={busy !== null}>Cancel</Button>
              <Button variant="primary" onClick={() => act('disconnect')} loading={busy === 'disconnect'}>Disconnect</Button>
            </>
          )}
        >
          <p className="text-[12.5px] text-slate m-0">The saved Client ID and secret are deleted. Everything already brought over stays. To move again later, connect again: records that came over before are updated, not copied.</p>
        </Modal>
      )}
    </div>
  );
}

const fmt = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString());

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2.5 text-[12.5px] text-charcoal leading-relaxed">
      <TriangleAlert size={14} className="mt-0.5 shrink-0 text-brand-orange" />
      <span>{children}</span>
    </div>
  );
}

function ConnectCard({ api, onConnected, forSeller }: { api: ShopifyMoveApi; onConnected: (m: ShopifyMove) => void; forSeller: boolean }) {
  const toast = useToast();
  const [shopDomain, setShopDomain] = useState('');
  const [clientId, setClientId] = useState('');
  const [secret, setSecret] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const ready = shopDomain.trim() && secret.trim();

  const connect = async () => {
    setSaving(true);
    setError('');
    try {
      const m = await api.connect({ shopDomain: shopDomain.trim(), secret: secret.trim(), ...(clientId.trim() ? { clientId: clientId.trim() } : {}) });
      setSecret('');
      toast.success('Shopify connected.');
      onConnected(m);
    } catch (e) {
      setError(errMsg(e, 'Could not connect to Shopify.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      title={forSeller ? 'Connect your Shopify store' : 'Connect the seller\u2019s Shopify store'}
      icon={<Plug size={14} />}
      description={`Bring ${forSeller ? 'your' : 'their'} products, customers, order history, pages, blog posts and discount codes over in one go.`}
    >
      <div className="flex flex-col gap-4">
        <div>
          <SettingsGroupLabel className="mb-2">{forSeller ? 'In Shopify (about 3 minutes)' : 'The seller does this in Shopify (about 3 minutes)'}</SettingsGroupLabel>
          <ol className="m-0 pl-5 flex flex-col gap-1.5 text-[12.5px] text-charcoal leading-relaxed">
            <li>In the Shopify admin, open <b>Settings → Apps → Develop apps</b> and choose <b>Build apps in Dev Dashboard</b>.</li>
            <li>Create an app (name it "Solvexo move"). Under <b>Access</b>, give it these read permissions: <b>products, customers, orders, all orders, content, online store pages, discounts, gift cards, inventory</b>.</li>
            <li>Release a version, then <b>install the app on this store</b>.</li>
            <li>Copy the app's <b>Client ID</b> and <b>Client secret</b> from its settings and paste them below.</li>
          </ol>
          <p className="m-0 mt-2 text-[12px] text-slate">Already have an older custom app with an Admin API access token (it starts with <code className="font-mono text-[11.5px] bg-cream rounded px-1">shpat_</code>)? Leave Client ID empty and paste the token as the secret.</p>
        </div>
        <Input label="Shopify store address" placeholder="your-store.myshopify.com" value={shopDomain} onChange={e => setShopDomain(e.target.value)} autoComplete="off" />
        <Input label="Client ID" placeholder="Leave empty if you paste an access token" value={clientId} onChange={e => setClientId(e.target.value)} autoComplete="off" />
        <Input label="Client secret or access token" type="password" value={secret} onChange={e => setSecret(e.target.value)} autoComplete="new-password" />
        <p className="m-0 text-[12px] text-slate">It is stored encrypted and only used to read the Shopify store. Nothing in Shopify is changed. You can delete the app in Shopify after the move.</p>
        {error && <p role="alert" className="m-0 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">{error}</p>}
        <div>
          <Button onClick={connect} disabled={!ready || saving} loading={saving}>Connect</Button>
        </div>
      </div>
    </SettingsCard>
  );
}

function ProgressCard({ move, running, forSeller, pollFailed }: { move: ShopifyMove; running: boolean; forSeller: boolean; pollFailed: boolean }) {
  const title = running ? (forSeller ? 'Moving your store' : 'Moving the store') : move.status === 'failed' ? 'The move stopped' : 'Move finished';
  return (
    <SettingsCard
      title={title}
      tone={!running && move.status === 'failed' ? 'danger' : 'default'}
      icon={running ? <Loader2 size={14} className="animate-spin" /> : move.status === 'failed' ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
      description={[
        move.startedAt && `Started ${when(move.startedAt)}${move.startedBy?.kind === 'admin' ? ` by ${move.startedBy.name ?? 'Solvexo'} (Solvexo team)` : ''}`,
        move.finishedAt && !running && `finished ${when(move.finishedAt)}`,
      ].filter(Boolean).join(', ')}
    >
      <div className="flex flex-col gap-2">
        {move.error && <p role="alert" className="m-0 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">{move.error}</p>}
        {pollFailed && running && <p role="alert" className="m-0 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">Progress could not be refreshed. The move keeps running; this page tries again every few seconds.</p>}
        <ul role="status" aria-live="polite" className="m-0 p-0 list-none divide-y divide-fog">
          {MOVE_STEPS.map(s => {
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

type Problem = NonNullable<ShopifyMove['problems']>[number];
function ProblemsCard({ problems }: { problems: Problem[] }) {
  const label = useMemo(() => Object.fromEntries(MOVE_STEPS.map(s => [s.id, s.label])), []);
  const columns: TableColumn<Problem>[] = [
    { key: 'step', header: 'Part', width: '130px', render: p => label[p.step] ?? p.step },
    { key: 'ref', header: 'Record', render: p => <span className="text-charcoal">{p.ref}</span> },
    { key: 'message', header: 'What happened', render: p => <span className="text-slate">{p.message}</span> },
  ];
  return (
    <SettingsCard title={`${problems.length.toLocaleString()} thing${problems.length === 1 ? '' : 's'} to check`} icon={<ListChecks size={14} />} description="Records that did not come over, or came over with a change. Fix them in Shopify and run the move again, or add them here by hand.">
      <div className="flex flex-col gap-3">
        <div><ProblemsDownload problems={problems} /></div>
        <Table columns={columns} data={problems} keyExtractor={(_p, i) => i} />
      </div>
    </SettingsCard>
  );
}

type GiftCardRow = NonNullable<ShopifyMove['giftCardsToReissue']>[number];
function GiftCardsCard({ cards }: { cards: GiftCardRow[] }) {
  const columns: TableColumn<GiftCardRow>[] = [
    { key: 'code', header: 'Code ends in', render: g => <span className="font-mono">…{g.lastCharacters}</span> },
    { key: 'balance', header: 'Balance', align: 'right', render: g => `${currencySymbol(g.currency)}${fmt2(g.balance)}` },
    { key: 'customer', header: 'Customer', render: g => g.customerEmail ?? '—' },
    { key: 'expires', header: 'Expires', render: g => (g.expiresOn ? new Date(g.expiresOn).toLocaleDateString() : 'Never') },
  ];
  return (
    <SettingsCard title="Gift cards to reissue" icon={<Gift size={14} />} description="Shopify never shows full gift card codes, so these cannot be copied. Issue each customer a new card for the balance from Gift cards, then disable the old one in Shopify.">
      <div>
        <Table columns={columns} data={cards} keyExtractor={(_g, i) => i} />
      </div>
    </SettingsCard>
  );
}
