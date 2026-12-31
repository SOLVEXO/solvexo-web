import { inStoreZone } from '@/utils/storeTimeZone';
import { can } from '@/hooks/auth/useCan';
import { useState, useEffect } from 'react';
import { clsx } from 'clsx';
import { Link } from 'react-router-dom';
import { Plus, Gift, Ban, SlidersHorizontal, Mail } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { useToast } from '@/contexts/ToastContext';
import {
  apiGetGiftCardSettings, apiUpdateGiftCardSettings, apiIssueGiftCard, apiListGiftCards, apiDisableGiftCard,
  apiAdjustGiftCardBalance, apiResendGiftCardEmail,
  type GiftCardSettings, type GiftCard, type IssueManualGiftCardPayload,
} from '@/api/services/giftCards';
import { GiftCardHistoryModal } from './GiftCardHistoryModal';
import { currencySymbol, fmt2, markAmount } from '@/utils/currency';
import {
  Button, Card, Table, type TableColumn, Modal, Input, Select, Field, Badge,
  TagInput, Toggle, SearchInput, CopyIconButton,
} from '@/components/comman/ui';

// ── Store-scoped, balance-based credit — backend (GiftCardsService/schemas)
// and this frontend api client (giftCards.ts) already existed and were
// already wired into checkout (buyer purchase-intent flow), but had no
// seller-facing management surface anywhere in the dashboard. Same "built
// but unreachable" gap this session already found and fixed once for the
// theme live-preview panel. ──

function statusColor(status: GiftCard['status']): 'green' | 'gray' | 'red' {
  if (status === 'active') return 'green';
  if (status === 'expired') return 'red';
  return 'gray';
}

// ── Storefront settings card ──────────────────────────────────────────────────
export function GiftCardSettingsCard({ storeId, storeCurrency }: { storeId: string; storeCurrency: string }) {
  const canManage = can('giftcards.manage'); // view-only roles see the settings but cannot change them
  const [settings, setSettings] = useState<GiftCardSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [purchaseEnabled, setPurchaseEnabled] = useState(false);
  const [denominations, setDenominations] = useState<number[]>([10, 25, 50, 100]);
  const [neverExpires, setNeverExpires] = useState(true);
  const [expiryMonths, setExpiryMonths] = useState(12);

  useEffect(() => {
    if (!storeId) return;
    apiGetGiftCardSettings(storeId)
      .then(res => {
        const s = res.data;
        setSettings(s);
        setPurchaseEnabled(s.purchaseEnabled);
        setDenominations(s.denominations);
        setNeverExpires(s.neverExpires);
        setExpiryMonths(s.expiryMonths);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [storeId]);

  const isDirty = !!settings && (
    purchaseEnabled !== settings.purchaseEnabled ||
    JSON.stringify(denominations) !== JSON.stringify(settings.denominations) ||
    neverExpires !== settings.neverExpires ||
    expiryMonths !== settings.expiryMonths
  );

  const handleSave = async () => {
    // The backend requires expiryMonths >= 1. It is only meaningful when
    // cards DO expire; when "never expires" is on, keep the stored value.
    if (!neverExpires && !(expiryMonths >= 1)) {
      setSaveMsg({ ok: false, text: 'Enter at least 1 month, or turn on "Gift cards never expire".' });
      return;
    }
    const safeExpiryMonths = neverExpires ? Math.max(1, settings?.expiryMonths ?? 12) : Math.floor(expiryMonths);
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await apiUpdateGiftCardSettings(storeId, { purchaseEnabled, denominations, neverExpires, expiryMonths: safeExpiryMonths });
      setSettings(res.data);
      setSaveMsg({ ok: true, text: 'Gift card settings saved.' });
    } catch (e) {
      setSaveMsg({ ok: false, text: e instanceof Error ? e.message : 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Card className="mb-5 h-[180px] animate-pulse" />;
  }

  return (
    <Card className="mb-5">
      <fieldset disabled={!canManage} className="border-0 p-0 m-0 min-w-0">
      <div className="flex items-center justify-between mb-4 gap-3">
        <div>
          <p className="text-[14px] font-bold text-carbon">Storefront gift card sales</p>
          <p className="text-[12px] text-slate mt-0.5">Let customers buy a gift card directly from your store.</p>
        </div>
        <Toggle checked={purchaseEnabled} onChange={setPurchaseEnabled} ariaLabel="Allow gift card purchases on storefront" />
      </div>

      <Field label={`Denominations (${currencySymbol(storeCurrency)})`} hint="Preset amounts customers can choose from">
        <TagInput
          tags={denominations.map(String)}
          onChange={vals => setDenominations(vals.map(Number).filter(n => !isNaN(n) && n > 0))}
          placeholder="Add amount, press Enter"
        />
      </Field>

      <div className="flex items-center justify-between mb-[14px]">
        <span className="text-[13px] font-medium text-charcoal">Gift cards never expire</span>
        <Toggle checked={neverExpires} onChange={setNeverExpires} ariaLabel="Gift cards never expire" />
      </div>

      {!neverExpires && (
        <Field label="Expires after (months)">
          <Input type="number" min={1} value={expiryMonths} onChange={e => setExpiryMonths(Number(e.target.value))} />
        </Field>
      )}

      {saveMsg && (
        <p className={clsx('text-[12.5px] mb-3', saveMsg.ok ? 'text-success' : 'text-error')}>{saveMsg.text}</p>
      )}

      {canManage && <Button variant="primary" onClick={handleSave} disabled={!isDirty || saving} loading={saving}>Save settings</Button>}
      </fieldset>
    </Card>
  );
}

// ── Issue manual gift card ────────────────────────────────────────────────────
function IssueGiftCardModal({
  storeId, storeCurrency, onClose, onIssued,
}: { storeId: string; storeCurrency: string; onClose: () => void; onIssued: () => void }) {
  const [value, setValue] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleIssue = async () => {
    const amt = Number(value);
    if (!amt || amt <= 0) { setError('Enter a value greater than 0.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload: IssueManualGiftCardPayload = { value: amt };
      if (recipientEmail.trim()) payload.recipientEmail = recipientEmail.trim();
      if (recipientName.trim()) payload.recipientName = recipientName.trim();
      if (message.trim()) payload.message = message.trim();
      await apiIssueGiftCard(storeId, payload);
      onIssued();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to issue gift card.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Issue gift card"
      onClose={onClose}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" onClick={handleIssue} loading={saving}>Issue gift card</Button>
        </>
      )}
    >
      {error && (
        <p className="mb-3 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">{error}</p>
      )}
      <p className="text-[12px] text-slate mb-3">
        Issue a gift card directly, with no purchase — useful for refunds, goodwill credit, or giveaways.
      </p>
      <Field label="Value" required>
        <Input type="number" min={1} value={value} onChange={e => setValue(e.target.value)} leftAddon={currencySymbol(storeCurrency)} />
      </Field>
      <Field label="Recipient email" hint="Optional">
        <Input type="email" value={recipientEmail} onChange={e => setRecipientEmail(e.target.value)} placeholder="customer@email.com" />
      </Field>
      <Field label="Recipient name" hint="Optional">
        <Input value={recipientName} onChange={e => setRecipientName(e.target.value)} />
      </Field>
      <Field label="Message" hint="Optional">
        <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="A short note for the recipient" />
      </Field>
    </Modal>
  );
}

// ── Adjust balance (real "Edit existing card value") ────────────────────────
function AdjustBalanceModal({
  storeId, giftCard, onClose, onAdjusted,
}: { storeId: string; giftCard: GiftCard; onClose: () => void; onAdjusted: () => void }) {
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const canEmail = !!giftCard.recipientEmail;
  const [notify, setNotify] = useState(canEmail);

  const handleAdjust = async () => {
    const amt = Number(delta);
    if (!amt) { setError('Enter a non-zero amount (positive to add, negative to deduct).'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await apiAdjustGiftCardBalance(storeId, giftCard._id, amt, reason.trim() || undefined, canEmail && notify);
      if (res.emailed === 'sent') toast.success(`Balance updated. ${giftCard.recipientEmail} was emailed.`);
      else if (res.emailed === 'disabled') toast.info('Balance updated. The email is switched off in Settings → Notifications.');
      else if (res.emailed === 'failed') toast.error('Balance updated, but the email could not be sent. Use "Resend email" later.');
      onAdjusted();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to adjust balance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Adjust balance — ${giftCard.code}`}
      onClose={onClose}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" onClick={handleAdjust} loading={saving}>Save adjustment</Button>
        </>
      )}
    >
      {error && (
        <p className="mb-3 text-[12.5px] text-error bg-error-bg border border-error-border rounded-md px-3 py-2">{error}</p>
      )}
      <p className="text-[12px] text-slate mb-3">
        Current balance: {markAmount(fmt2(giftCard.balance), giftCard.currency)}. Enter a positive amount to add credit, or a negative amount to deduct.
      </p>
      <Field label="Adjustment amount" required hint="e.g. 10 to add, -10 to deduct">
        <Input type="number" value={delta} onChange={e => setDelta(e.target.value)} leftAddon={currencySymbol(giftCard.currency)} />
      </Field>
      <Field label="Reason" hint="Optional — shown in the card's activity log.">
        <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Correction, goodwill credit" />
      </Field>
      {canEmail ? (
        <label className="flex items-start gap-2 text-[12.5px] text-carbon cursor-pointer mt-1">
          <input type="checkbox" className="mt-0.5" checked={notify} onChange={e => setNotify(e.target.checked)} />
          <span>Email {giftCard.recipientEmail} the new balance<span className="block text-[11.5px] text-slate">The reason above is included in the email.</span></span>
        </label>
      ) : (
        <p className="text-[11.5px] text-slate mt-1">This card has no recipient email, so nobody can be notified. Tell the customer yourself.</p>
      )}
    </Modal>
  );
}

// ── Disable confirmation (with the optional "tell the recipient" email) ─────
function DisableCardModal({
  storeId, giftCard, onClose, onDisabled,
}: { storeId: string; giftCard: GiftCard; onClose: () => void; onDisabled: () => void }) {
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const canEmail = !!giftCard.recipientEmail;
  const [notify, setNotify] = useState(canEmail);

  const handleDisable = async () => {
    setSaving(true);
    try {
      const res = await apiDisableGiftCard(storeId, giftCard._id, canEmail && notify);
      if (res.emailed === 'sent') toast.success(`Gift card disabled. ${giftCard.recipientEmail} was emailed.`);
      else if (res.emailed === 'failed') toast.error('Gift card disabled, but the email could not be sent.');
      else toast.success('Gift card disabled.');
      onDisabled();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not disable this gift card.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Disable ${giftCard.code}?`}
      onClose={onClose}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" onClick={handleDisable} loading={saving}>Disable gift card</Button>
        </>
      )}
    >
      <p className="text-[12.5px] text-slate mb-3">The code stops working at checkout straight away. This cannot be undone from here.</p>
      {canEmail ? (
        <label className="flex items-start gap-2 text-[12.5px] text-carbon cursor-pointer">
          <input type="checkbox" className="mt-0.5" checked={notify} onChange={e => setNotify(e.target.checked)} />
          <span>Email {giftCard.recipientEmail} that this card was disabled</span>
        </label>
      ) : (
        <p className="text-[11.5px] text-slate">This card has no recipient email, so nobody can be notified.</p>
      )}
    </Modal>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function StoreGiftCards() {
  const { storeId, store } = useStoreWorkspace();
  const storeCurrency = store?.baseCurrency ?? 'USD';

  const [cards, setCards] = useState<GiftCard[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [code, setCode] = useState('');
  const [debouncedCode, setDebouncedCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [issueOpen, setIssueOpen] = useState(false);
  const [adjustingCard, setAdjustingCard] = useState<GiftCard | null>(null);
  const [historyCard, setHistoryCard] = useState<GiftCard | null>(null);
  const [disablingCard, setDisablingCard] = useState<GiftCard | null>(null);
  const toast = useToast();
  const canManage = can('giftcards.manage');       // issue + adjust balance
  const canDeactivate = can('giftcards.deactivate'); // disable a card

  // Debounce the free-text code search before it drives a fetch.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedCode(code), 350);
    return () => clearTimeout(t);
  }, [code]);

  // A new search term or status filter always restarts at page 1.
  useEffect(() => { setPage(1); }, [debouncedCode, status]);

  const load = () => {
    if (!storeId) return;
    setLoading(true);
    apiListGiftCards(storeId, { page, limit: 10, status: status || undefined, code: debouncedCode || undefined })
      .then(res => { setCards(res.data.items); setTotal(res.data.total); })
      .catch(() => { setCards([]); setTotal(0); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [storeId, page, status, debouncedCode]);

  const [resendingId, setResendingId] = useState<string | null>(null);
  const handleResend = async (gc: GiftCard) => {
    setResendingId(gc._id);
    try {
      const res = await apiResendGiftCardEmail(storeId, gc._id);
      if (res.success) toast.success(res.message || 'Gift card emailed.');
      else toast.error(res.message || 'The email could not be sent.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'The email could not be sent.');
    } finally {
      setResendingId(null);
    }
  };

  const columns: TableColumn<GiftCard>[] = [
    {
      key: 'code', header: 'Code', render: gc => (
        <div className="flex items-center gap-1.5">
          <span className="font-mono font-semibold text-carbon">{gc.code}</span>
          <CopyIconButton value={gc.code} title="Copy code" size={12} className="text-slate hover:text-carbon" />
        </div>
      ),
    },
    {
      key: 'balance', header: 'Balance', render: gc => (
        <span>
          {markAmount(fmt2(gc.balance), gc.currency)}{' '}
          <span className="text-slate">/ {markAmount(fmt2(gc.initialValue), gc.currency)}</span>
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: gc => <Badge color={statusColor(gc.status)}>{gc.status.charAt(0).toUpperCase() + gc.status.slice(1)}</Badge> },
    { key: 'issuedBy', header: 'Issued', render: gc => (gc.issuedBy === 'purchase' ? 'Purchased' : 'Manual') },
    {
      key: 'recipient', header: 'Recipient', render: gc => (
        <div>
          <div>{gc.recipientName || gc.recipientEmail || '—'}</div>
          {gc.deliverAt && !gc.deliveredAt && (
            <div className="text-[11px] text-amber-700">Scheduled for {new Date(gc.deliverAt).toLocaleDateString(undefined, inStoreZone(gc.deliverAt))}</div>
          )}
        </div>
      ),
    },
    { key: 'expiresAt', header: 'Expires', render: gc => (gc.expiresAt ? new Date(gc.expiresAt).toLocaleDateString(undefined, inStoreZone(gc.expiresAt)) : 'Never') },
    {
      key: 'actions', header: '', align: 'right', render: gc => (
          <div className="flex items-center gap-1.5 justify-end">
            <Button variant="outline" size="xs" onClick={() => setHistoryCard(gc)}>History</Button>
            {gc.status === 'active' && <>
              {canManage && gc.recipientEmail && <Button variant="outline" size="xs" icon={<Mail size={12} />} loading={resendingId === gc._id} onClick={() => handleResend(gc)}>Resend email</Button>}
              {canManage && <Button variant="outline" size="xs" icon={<SlidersHorizontal size={12} />} onClick={() => setAdjustingCard(gc)}>Adjust</Button>}
              {canDeactivate && <Button variant="outline" size="xs" icon={<Ban size={12} />} onClick={() => setDisablingCard(gc)}>Disable</Button>}
            </>}
          </div>
      ),
    },
  ];

  return (
    <div>
      <StorePageHeader
        title="Gift Cards"
        subtitle="Issue store credit and manage gift card sales"
        actions={canManage ? (
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setIssueOpen(true)}>Issue gift card</Button>
        ) : undefined}
      />

      <div className="p-4 md:p-7">
        <p className="mb-3 text-[12.5px] text-slate">
          Gift card sales, amounts and expiry are in{' '}
          <Link to={`/store/${storeId}/settings/gift-cards`} className="font-semibold text-brand-orange hover:underline">Settings → Gift cards</Link>.
        </p>

        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <SearchInput value={code} onChange={setCode} placeholder="Search by code…" className="flex-1" />
          <div className="sm:w-[180px]">
            <Select value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
              <option value="expired">Expired</option>
            </Select>
          </div>
        </div>

        <div className="bg-white border border-bone rounded-xl overflow-hidden">
          <Table
            columns={columns}
            data={cards}
            keyExtractor={gc => gc._id}
            loading={loading}
            pagination={{ page, total, perPage: 10, onChange: setPage, label: 'gift cards' }}
            emptyState={{
              icon: <Gift size={28} className="text-slate/50" />,
              title: 'No gift cards yet',
              description: 'Issue a gift card manually, or enable storefront sales above so customers can buy one.',
              action: { label: 'Issue gift card', icon: <Plus size={14} />, onClick: () => setIssueOpen(true) },
            }}
          />
        </div>
      </div>

      {issueOpen && (
        <IssueGiftCardModal
          storeId={storeId}
          storeCurrency={storeCurrency}
          onClose={() => setIssueOpen(false)}
          onIssued={() => { setIssueOpen(false); load(); }}
        />
      )}

      {historyCard && <GiftCardHistoryModal storeId={storeId} card={historyCard} onClose={() => setHistoryCard(null)} />}

      {adjustingCard && (
        <AdjustBalanceModal
          storeId={storeId}
          giftCard={adjustingCard}
          onClose={() => setAdjustingCard(null)}
          onAdjusted={() => { setAdjustingCard(null); load(); }}
        />
      )}

      {disablingCard && (
        <DisableCardModal
          storeId={storeId}
          giftCard={disablingCard}
          onClose={() => setDisablingCard(null)}
          onDisabled={() => { setDisablingCard(null); load(); }}
        />
      )}
    </div>
  );
}
