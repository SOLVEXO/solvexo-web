import { useCallback, useEffect, useState } from 'react';
import { ArrowRightLeft, Gift, Plug } from 'lucide-react';
import { Button, Input, Modal, Table, type TableColumn } from '@/components/comman/ui';
import { SettingsCard, SettingsGroupLabel } from '@/components/comman/settings';
import { currencySymbol, fmt2 } from '@/utils/currency';
import { useToast } from '@/contexts/ToastContext';
import { MOVE_STEPS, type MoveReport, type ShopifyMove, type ShopifyMoveApi } from '@/api/services/shopifyMigration';
import { ErrorText, LoadFailed, MoveHealthCard, MoveInvitesCard, MoveProblemsCard, MoveProgressCard, MoveReportCard, Note, SwitchoverGuideCard } from '@/features/store-move/MoveParts';
import { errMsg, fmt, type MoveReportView } from '@/features/store-move/moveUtils';

const toReportView = (r: MoveReport): MoveReportView => ({
  rows: r.rows.map(x => ({ id: x.id, label: x.label, source: x.shopify, solvexo: x.solvexo })),
  sales: { source: r.sales.shopify, solvexo: r.sales.solvexo },
});

/**
 * Move from Shopify: connect the seller's Shopify store, start the move, watch each step, then see what could not come
 * over. Used by the seller (Settings → Move from Shopify) and by Super Admin acting for a store; only `api` differs.
 */
/** `forSeller`: the seller's own words ("your store"); false on the admin page, where a Solvexo team member acts for them. */
export function ShopifyMovePanel({ api, forSeller = true, storeId }: { api: ShopifyMoveApi; forSeller?: boolean; storeId?: string }) {
  const toast = useToast();
  const [move, setMove] = useState<ShopifyMove | null>(null);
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
      if (kind === 'disconnect') { setMove(await api.disconnect()); setConfirmDisconnect(false); toast.success('Shopify disconnected.'); }
      else { setMove(await api.start(kind === 'catchUp')); toast.success(kind === 'catchUp' ? 'Catch-up started.' : 'The move has started.'); }
    } catch (e) {
      toast.error(errMsg(e, 'That did not work. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  if (loadError) return <LoadFailed message={loadError} onRetry={load} />;
  if (!move) return <div className="h-48 rounded-xl bg-cream animate-pulse" />;
  if (!move.connected) return <ConnectCard api={api} onConnected={setMove} forSeller={forSeller} />;

  const counts = move.shop?.counts;
  const hasRun = !!move.startedAt;
  const done = hasRun && !running && move.status === 'done';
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

      {(hasRun || move.connected) && (
        <MoveHealthCard
          health={move} sourceName="Shopify" forSeller={forSeller} storeId={storeId}
          actions={{
            defaultZone: async () => { setMove(await api.defaultZone()); },
            finalSync: move.syncedFrom ? async () => { setMove(await api.start(true)); } : undefined,
          }}
        />
      )}
      {hasRun && <MoveProgressCard steps={MOVE_STEPS} move={move} running={running} stuck={stuck} forSeller={forSeller} pollFailed={pollFailed} />}
      {hasRun && !running && (
        <MoveReportCard
          load={loadReport}
          refreshKey={move.finishedAt ?? ''}
          sourceName="Shopify"
          footnote="Shopify counts products, customers and orders live; the sales total is from the last full move (test orders left out)."
        />
      )}
      {!!move.problems?.length && <MoveProblemsCard problems={move.problems} steps={MOVE_STEPS} sourceName="Shopify" csvName="shopify-move-things-to-check.csv" />}
      {!!move.giftCardsToReissue?.length && <GiftCardsCard cards={move.giftCardsToReissue} />}
      {done && (
        <MoveInvitesCard
          invites={move.invites}
          preview={api.invitePreview}
          send={api.sendInvites}
          onChanged={setMove}
          forSeller={forSeller}
          description={`Shopify does not let anyone copy passwords. This emails each customer who came over a link to set a new one on ${forSeller ? 'your' : 'the'} store. Nobody is emailed twice.`}
        />
      )}
      {done && <SwitchoverGuideCard forSeller={forSeller} steps={shopifySwitchover(forSeller)} />}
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

/** Going live after a Shopify move. */
function shopifySwitchover(forSeller: boolean) {
  const your = forSeller ? 'your' : 'the seller\u2019s';
  return [
    <>Run <b>Catch up on new orders and customers</b> just before the switch, so the newest orders come over.</>,
    <>Point {your} domain to Solvexo: in <b>Settings → Domains</b>, add the domain and change its DNS records where it was bought, as shown there. If Shopify manages the domain, change them in Shopify.</>,
    <>Old links already work: product, collection, page and blog links from Shopify now open their new pages (see Old links above).</>,
    <>Invite customers to set a password (above).</>,
    <>Once the domain opens the Solvexo store, close the Shopify store and delete the "Solvexo move" app.</>,
  ];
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
        {error && <ErrorText>{error}</ErrorText>}
        <div>
          <Button onClick={connect} disabled={!ready || saving} loading={saving}>Connect</Button>
        </div>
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
