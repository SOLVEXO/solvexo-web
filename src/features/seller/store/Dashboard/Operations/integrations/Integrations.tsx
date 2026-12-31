import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, AlertTriangle, RefreshCw, ShieldCheck, Copy, Check, Percent, Truck, Landmark } from 'lucide-react';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { Button, Modal, Toggle, Field, Input } from '@/components/comman/ui';
import { ConfirmDialog } from '@/features/seller/store/Dashboard/OnlineStore/builder/ConfirmDialog';
import { useToast } from '@/contexts/ToastContext';
import { API_BASE_URL } from '@/api/client';
import {
  apiListStoreIntegrations, apiConnectSafepay, apiConnectBankTransfer, apiConnectWhatsApp, apiTestIntegration,
  apiUpdateIntegration, apiDisconnectIntegration, apiConnectTax, apiConnectShipping,
  type StoreIntegrationsList, type StoreIntegrationView, type PaymentProviderKey, type ShippingOriginAddress,
} from '@/api/services/integrations';
import { apiCreateStripeConnectOnboardingLink, apiSyncStripeConnectStatus } from '@/api/services/stripeConnect';
import { ShippingSettingsSection } from './ShippingSettingsSection';
import { CourierIntegrationsSection } from '@/features/seller/store/Dashboard/courier/CourierIntegrationsSection';
import { GenericGatewayConnectModal, GenericWebhookPanel, StripeStandardActions } from './GlobalGateways';
import { CashOnDeliveryCard, ManualPaymentMethodsSection, PkGatewayConnectModal, ModeSwitch, StripePayoutsPanel, WhatsAppNotificationsPanel } from './PaymentExtras';
import { isMetaConfigured, useWhatsAppEmbeddedSignup } from '@/hooks/integrations/useWhatsAppEmbeddedSignup';
import { WhatsAppStatusPanel } from './WhatsAppStatusPanel';

const STATUS_STYLE: Record<StoreIntegrationView['status'], { label: string; bg: string; color: string }> = {
  not_connected: { label: 'Not Connected', bg: '#F0EEE6', color: '#5A5852' },
  connected:     { label: 'Connected',     bg: '#E3F4EA', color: '#1E7A3C' },
  disabled:      { label: 'Disabled',      bg: '#F0EEE6', color: '#5A5852' },
  error:         { label: 'Error',         bg: '#FDECEA', color: '#C0392B' },
  needs_reauth:  { label: 'Needs Reconnect', bg: '#FDF3E7', color: '#9A6A17' },
};

// Real display name per provider — the backend only ever fills
// `config.displayName` in AFTER a seller connects one (see
// StoreIntegrationsService.connectPayment), so the "not connected" row for
// a provider the seller has never set up yet previously fell back to the
// raw `provider` enum value verbatim ("safepay", lowercase) instead of its
// real brand name. One small lookup fixes every provider at once, not just
// Safepay — the same map also drives the card's own brand color/monogram.
const PROVIDER_BRAND: Record<PaymentProviderKey, { name: string; color: string; bg: string }> = {
  safepay:   { name: 'Safepay',   color: '#6B3FA0', bg: '#F1EBFA' },
  stripe:    { name: 'Stripe',    color: '#635BFF', bg: '#EEEDFF' },
  jazzcash:  { name: 'JazzCash',  color: '#D2232A', bg: '#FBE9EA' },
  easypaisa: { name: 'Easypaisa', color: '#0A8043', bg: '#E7F5EE' },
  payfast:   { name: 'PayFast',   color: '#0B5FFF', bg: '#E8F0FF' },
  bank_transfer: { name: 'Bank Transfer', color: '#1E7A3C', bg: '#E3F4EA' },
  stripe_own:  { name: 'Stripe',      color: '#635BFF', bg: '#EEEDFF' },
  stripe_standard: { name: 'Stripe',    color: '#635BFF', bg: '#EEEDFF' },
  paypal:      { name: 'PayPal',      color: '#003087', bg: '#E6EEF9' },
  razorpay:    { name: 'Razorpay',    color: '#0C2451', bg: '#E8EDF7' },
  paystack:    { name: 'Paystack',    color: '#0BA4DB', bg: '#E5F6FC' },
  flutterwave: { name: 'Flutterwave', color: '#F5A623', bg: '#FEF4E0' },
  mollie:      { name: 'Mollie',      color: '#111111', bg: '#EFEFEF' },
};

/** Direct wallet merchant accounts — shown under "Advanced" (Safepay/PayFast already offer these wallets). */
const DIRECT_WALLET_PROVIDERS: string[] = ['jazzcash', 'easypaisa'];

// Safepay gets its own drawn logomark (a shield + checkmark, in Safepay's
// real brand purple) instead of a plain letter — this is what "generic
// placeholder" was actually about. The other providers aren't connectable
// yet (see connectPayment's backend comment), so they keep the plain
// monogram until they're real.
function SafepayMark({ size }: { size: number }) {
  const brand = PROVIDER_BRAND.safepay;
  return (
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
      <path d="M12 2.3 4 5.2v6.1c0 5.3 3.4 9.1 8 10.2 4.6-1.1 8-4.9 8-10.2V5.2L12 2.3Z" fill={brand.color} />
      <path d="m8.3 12.1 2.5 2.5 4.9-5.2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ProviderMonogram({ provider, size = 42 }: { provider: PaymentProviderKey; size?: number }) {
  const brand = PROVIDER_BRAND[provider];
  // Stripe's real app/brand icon genuinely IS just a bold white "S" on a
  // solid indigo (#635BFF) rounded square — unlike the other providers, a
  // plain letterform here is the accurate real icon, not a generic
  // placeholder, so it gets solid brand-color fill + white text instead of
  // everyone else's tinted-background + brand-color text treatment.
  if (provider === 'stripe') {
    return (
      <div
        className="rounded-[10px] flex items-center justify-center shrink-0 font-bold text-white"
        style={{ width: size, height: size, background: brand.color, fontSize: size * 0.48 }}
      >
        S
      </div>
    );
  }
  return (
    <div
      className="rounded-[10px] flex items-center justify-center shrink-0 font-bold"
      style={{ width: size, height: size, background: brand.bg, color: brand.color, fontSize: size * 0.42 }}
    >
      {provider === 'safepay' ? <SafepayMark size={size} /> : provider === 'bank_transfer' ? <Landmark size={size * 0.5} /> : brand.name.charAt(0)}
    </div>
  );
}

/** A `CopyableRow`-style single-line value with a copy button — same pattern
 *  as `StoreSettings.tsx`'s custom-domain DNS rows, kept local here since
 *  it's a 15-line self-contained primitive, not worth sharing across features. */
function CopyableValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 min-w-0 text-[11.5px] text-charcoal bg-white border border-bone rounded-md px-2 py-1.5 truncate">{value}</code>
      <button type="button" onClick={copy} title="Copy" className="shrink-0 w-7 h-7 flex items-center justify-center rounded-md border-none bg-white border border-bone text-slate hover:text-charcoal cursor-pointer">
        {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
      </button>
    </div>
  );
}

/** Step 2 of the real Safepay connect flow (see `ConnectSafepayPayload`'s doc
 *  comment) — shown only while `maskedHints.webhookSecret` is still unset. */
function WebhookSetupPanel({ storeId, integration, onSaved }: { storeId: string; integration: StoreIntegrationView; onSaved: () => void }) {
  const [webhookSecret, setWebhookSecret] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const webhookUrl = `${API_BASE_URL ?? ''}/webhooks/payments/${integration.provider}/${integration.webhookToken ?? ''}`;

  async function save() {
    if (!integration.id || !webhookSecret) return;
    setSaving(true); setError('');
    try {
      await apiUpdateIntegration(storeId, integration.id, { webhookSecret });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save the webhook secret.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-[10px] bg-[#FDF3E7] border border-[#F0DCB8] px-3.5 py-3 flex flex-col gap-2.5">
      <p className="text-[12px] font-semibold" style={{ color: '#9A6A17' }}>One step left — register this webhook URL with Safepay</p>
      <p className="text-[11.5px] leading-[1.5] text-slate">
        Paste this into your Safepay Merchant Dashboard → Webhooks, then paste the secret Safepay gives you back below.
      </p>
      <CopyableValue value={webhookUrl} />
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Input value={webhookSecret} onChange={e => setWebhookSecret(e.target.value)} placeholder="whsec_..." className="font-mono" />
        </div>
        <Button size="sm" onClick={save} loading={saving} disabled={!webhookSecret}>Save</Button>
      </div>
      {error && <p className="text-[11.5px] text-error">{error}</p>}
    </div>
  );
}

function StatusPill({ status }: { status: StoreIntegrationView['status'] }) {
  const s = STATUS_STYLE[status];
  return (
    <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold shrink-0" style={{ background: s.bg, color: s.color }}>
      {s.label}
    </span>
  );
}

// Only the payment-card header needs this override: Stripe's synthesized
// row (see `StoreIntegrationsService.list`) reports `status: 'error'` for a
// perfectly normal, expected in-progress state — the seller already has a
// Stripe Connect account but hasn't finished Stripe's own KYC/bank-details
// step yet — not an actual failure. The shared red "Error" pill (correct for
// Safepay/WhatsApp, where `error` really does mean something broke) reads as
// alarming and wrong here, so this one combination gets its own honest label.
function PaymentStatusPill({ integration }: { integration: StoreIntegrationView }) {
  if (integration.available === false) {
    return (
      <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold shrink-0 bg-cream text-slate">
        Not available
      </span>
    );
  }
  if (integration.provider === 'stripe' && integration.status === 'error') {
    return (
      <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold shrink-0" style={{ background: '#FDF3E7', color: '#9A6A17' }}>
        Setup Incomplete
      </span>
    );
  }
  return <StatusPill status={integration.status} />;
}

// ── Safepay connect form ─────────────────────────────────────────────────────
function SafepayConnectModal({ storeId, onClose, onSaved }: { storeId: string; onClose: () => void; onSaved: (v: StoreIntegrationView) => void }) {
  const [secretKey, setSecretKey] = useState('');
  const [clientId, setClientId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Webhook Secret and Display Name are deliberately not asked here — Safepay
  // only issues a webhook secret once its webhook URL is registered in their
  // dashboard, which needs THIS connection to exist first (see the
  // `WebhookSetupPanel` step shown right after connecting), and Display Name
  // just defaults to "Safepay" server-side if never set.
  async function submit() {
    if (!secretKey || !clientId) { setError('Secret key and client ID are both required.'); return; }
    setSaving(true); setError('');
    try {
      const res = await apiConnectSafepay(storeId, { secretKey, clientId });
      onSaved(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect Safepay.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Connect Safepay"
      width={440}
      onClose={onClose}
      mobileSheet
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} loading={saving}>Connect</Button>
      </>}
    >
      <div className="flex items-start gap-2 rounded-[10px] bg-[#F1EBFA] px-3.5 py-3 mb-4">
        <ShieldCheck size={15} className="shrink-0 mt-[1px]" style={{ color: '#6B3FA0' }} />
        <p className="text-[11.5px] leading-[1.5]" style={{ color: '#5A3D80' }}>
          Get these from your Safepay Merchant Dashboard → API Keys. A sandbox key (containing <code>_test_</code>)
          connects in sandbox mode; a <code>_live_</code> key switches this to live automatically.
        </p>
      </div>
      <Field label="Secret Key" required>
        <Input value={secretKey} onChange={e => setSecretKey(e.target.value)} placeholder="sk_test_..." className="font-mono" />
      </Field>
      <Field label="Client ID" required>
        <Input value={clientId} onChange={e => setClientId(e.target.value)} placeholder="cl_test_..." className="font-mono" />
      </Field>
      {error && <p className="text-[12px] text-error -mt-1">{error}</p>}
    </Modal>
  );
}

// ── Bank Transfer connect form — the seller's own bank account, shown to the
// buyer at checkout. No secret key, no webhook, no live "Test" call: the
// buyer sends money directly here and uploads a screenshot as proof, which
// the seller reviews from the Payment Proofs page. Doubles as "Edit" —
// re-submitting just overwrites the stored details (see connect's doc). ──────
function BankTransferConnectModal({ storeId, initial, onClose, onSaved }: {
  storeId: string; initial?: StoreIntegrationView['config']; onClose: () => void; onSaved: (v: StoreIntegrationView) => void;
}) {
  const [bankName, setBankName] = useState(initial?.bankName ?? '');
  const [accountTitle, setAccountTitle] = useState(initial?.accountTitle ?? '');
  const [accountNumber, setAccountNumber] = useState(initial?.accountNumber ?? '');
  const [iban, setIban] = useState(initial?.iban ?? '');
  const [jazzcashNumber, setJazzcashNumber] = useState(initial?.jazzcashNumber ?? '');
  const [easypaisaNumber, setEasypaisaNumber] = useState(initial?.easypaisaNumber ?? '');
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!bankName.trim() || !accountTitle.trim() || !accountNumber.trim()) {
      setError('Bank name, account title and account number are all required.');
      return;
    }
    setSaving(true); setError('');
    try {
      const res = await apiConnectBankTransfer(storeId, {
        bankName: bankName.trim(), accountTitle: accountTitle.trim(), accountNumber: accountNumber.trim(),
        iban: iban.trim() || undefined,
        jazzcashNumber: jazzcashNumber.trim() || undefined,
        easypaisaNumber: easypaisaNumber.trim() || undefined,
        instructions: instructions.trim() || undefined,
      });
      onSaved(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save your bank details.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? 'Edit Bank Transfer Details' : 'Connect Bank Transfer'}
      width={460}
      onClose={onClose}
      mobileSheet
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} loading={saving}>Save</Button>
      </>}
    >
      <div className="flex items-start gap-2 rounded-[10px] bg-[#E3F4EA] px-3.5 py-3 mb-4">
        <Landmark size={15} className="shrink-0 mt-[1px]" style={{ color: '#1E7A3C' }} />
        <p className="text-[11.5px] leading-[1.5]" style={{ color: '#1E5A32' }}>
          Buyers see these details at checkout and transfer directly into your own account — money never passes
          through Solvexo. Once they upload a screenshot, review it from this store's Payment Proofs page.
        </p>
      </div>
      <Field label="Bank Name" required>
        <Input value={bankName} onChange={e => setBankName(e.target.value)} placeholder="Meezan Bank" />
      </Field>
      <Field label="Account Title" required>
        <Input value={accountTitle} onChange={e => setAccountTitle(e.target.value)} placeholder="Your business name" />
      </Field>
      <Field label="Account Number" required>
        <Input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} className="font-mono" />
      </Field>
      <Field label="IBAN"><Input value={iban} onChange={e => setIban(e.target.value)} className="font-mono" /></Field>
      <Field label="JazzCash Number"><Input value={jazzcashNumber} onChange={e => setJazzcashNumber(e.target.value)} /></Field>
      <Field label="Easypaisa Number"><Input value={easypaisaNumber} onChange={e => setEasypaisaNumber(e.target.value)} /></Field>
      <Field label="Instructions for buyer"><Input value={instructions} onChange={e => setInstructions(e.target.value)} placeholder="Optional note shown at checkout" /></Field>
      {error && <p className="text-[12px] text-error -mt-1">{error}</p>}
    </Modal>
  );
}

function BankTransferIntegrationCard({ integration, storeId, onChanged }: {
  integration: StoreIntegrationView; storeId: string; onChanged: () => void;
}) {
  const toast = useToast();
  const [showConnect, setShowConnect] = useState(false);
  const [togglingCheckout, setTogglingCheckout] = useState(false);
  const [pendingDisconnect, setPendingDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [checkedOverride, setCheckedOverride] = useState<boolean | null>(null);
  const isCheckoutEnabled = checkedOverride ?? integration.isEnabledForCheckout;
  useEffect(() => {
    if (checkedOverride !== null && integration.isEnabledForCheckout === checkedOverride) {
      setCheckedOverride(null);
    }
  }, [integration.isEnabledForCheckout, checkedOverride]);

  const isConnected = integration.status === 'connected';

  async function toggleCheckout(next: boolean) {
    if (!integration.id) return;
    setCheckedOverride(next);
    setTogglingCheckout(true);
    try {
      await apiUpdateIntegration(storeId, integration.id, { isEnabledForCheckout: next });
      onChanged();
    } catch (err) {
      setCheckedOverride(null);
      toast.error(err instanceof Error ? err.message : 'Failed to update checkout setting.');
    } finally {
      setTogglingCheckout(false);
    }
  }

  async function confirmDisconnect() {
    if (!integration.id) return;
    setDisconnecting(true);
    try {
      await apiDisconnectIntegration(storeId, integration.id);
      setPendingDisconnect(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disconnect.');
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="bg-white border border-bone rounded-[10px] px-4 sm:px-[22px] py-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <ProviderMonogram provider="bank_transfer" />
          <div className="min-w-0">
            <p className="text-[14.5px] font-bold text-carbon truncate">Bank Transfer (with payment proof)</p>
            <div className="flex items-center gap-1.5 mt-[3px]">
              <span className="text-[10px] font-semibold px-[7px] py-[1.5px] rounded-full bg-cream text-slate">PKR</span>
            </div>
          </div>
        </div>
        <StatusPill status={integration.status} />
      </div>

      {!isConnected ? (
        <>
          <p className="text-[12.5px] text-slate mb-3">Buyers transfer straight into your own bank account and upload a screenshot as proof — you review it yourself, no gateway needed.</p>
          <Button size="sm" onClick={() => setShowConnect(true)}>Connect</Button>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span className="text-[11.5px] text-slate">{integration.config?.bankName}</span>
            <span className="text-[11.5px] text-slate font-mono">{integration.config?.accountNumber}</span>
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="flex items-center gap-2 cursor-pointer">
              <Toggle checked={isCheckoutEnabled} disabled={togglingCheckout} onChange={toggleCheckout} ariaLabel="Enable Bank Transfer at checkout" />
              <span className="text-[12.5px] text-graphite">Enabled at checkout</span>
            </label>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setShowConnect(true)}>Edit</Button>
              <Button size="sm" variant="outline" onClick={() => setPendingDisconnect(true)}>Disconnect</Button>
            </div>
          </div>
        </div>
      )}

      {showConnect && (
        <BankTransferConnectModal
          storeId={storeId}
          initial={isConnected ? integration.config : undefined}
          onClose={() => setShowConnect(false)}
          onSaved={() => { setShowConnect(false); onChanged(); }}
        />
      )}
      {pendingDisconnect && (
        <ConfirmDialog
          title="Disconnect Bank Transfer"
          message="Buyers will no longer see this option at checkout. You can reconnect it any time."
          confirmLabel="Disconnect"
          loading={disconnecting}
          onCancel={() => setPendingDisconnect(false)}
          onConfirm={confirmDisconnect}
        />
      )}
    </div>
  );
}

// ── Stripe Connect (moved in from the old StoreSettings "Payment Gateway"
// card — same real onboarding flow, now living in the one place a seller
// actually manages every payment gateway). Unlike Safepay, this provider has
// no `StoreIntegration` row of its own — `integration` here is the backend's
// live-synthesized view of the seller's Stripe Connect status (see
// `StoreIntegrationsService.list`), so status/mode/currency are already
// correct in the shared card header above this; this section only owns the
// actual connect/continue-setup action and the post-onboarding-return sync. ──
function StripeConnectSection({ integration, storeId, onChanged }: { integration: StoreIntegrationView; storeId: string; onChanged: () => void }) {
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  // Stripe's hosted onboarding redirects back here with `?connect=done` —
  // that's the one moment the DB-cached status can be stale, so this is the
  // only place that calls the real `sync` (a live Stripe API round-trip),
  // then asks the parent to reload the (now-correct) synthesized row.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('connect') !== 'done') return;
    setSyncing(true);
    apiSyncStripeConnectStatus(storeId)
      .then(() => onChanged())
      .catch(() => {})
      .finally(() => {
        setSyncing(false);
        url.searchParams.delete('connect');
        window.history.replaceState({}, '', url.toString());
      });
    // Runs once, on the return-from-onboarding mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startConnect() {
    setConnecting(true); setError('');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('connect');
      const refreshUrl = url.toString();
      url.searchParams.set('connect', 'done');
      const returnUrl = url.toString();
      const res = await apiCreateStripeConnectOnboardingLink(storeId, refreshUrl, returnUrl);
      window.location.href = res.data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start Stripe onboarding.');
      setConnecting(false);
    }
  }

  const isActive = integration.status === 'connected';
  const hasStarted = integration.status !== 'not_connected';

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12.5px] text-slate">
        Connect your Stripe account to accept card payments at checkout — without it your store can't take cards (cash on delivery and bank transfer still work). Buyer payments go straight to your Stripe account and are paid out to your bank on Stripe's own schedule. Solvexo takes no commission on these sales; you only pay the card processing fee.
      </p>
      {integration.lastError && (
        // Amber, not red — this just means "not finished yet," not "broken"
        // (see `PaymentStatusPill`'s doc comment on the badge above).
        <p className="flex items-center gap-1.5 text-[12px]" style={{ color: '#9A6A17' }}><AlertTriangle size={12} className="shrink-0" /> {integration.lastError}</p>
      )}
      {error && <p className="text-[12px] text-error">{error}</p>}
      {!isActive && (
        <div>
          <Button size="sm" loading={connecting || syncing} onClick={startConnect}>
            {hasStarted ? 'Continue Setup' : 'Connect with Stripe'}
          </Button>
        </div>
      )}
      {isActive && <StripePayoutsPanel storeId={storeId} />}
    </div>
  );
}

// ── Payment card (one per provider row: Safepay or the synthesized Stripe row) ──
function PaymentIntegrationCard({ integration, storeId, onChanged }: {
  integration: StoreIntegrationView; storeId: string; onChanged: () => void;
}) {
  const toast = useToast();
  const [showConnect, setShowConnect] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [togglingCheckout, setTogglingCheckout] = useState(false);
  const [pendingDisconnect, setPendingDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  // Optimistic flip — same feel as the Notifications toggle — instead of
  // waiting on the PATCH + a full refetch before the switch visibly moves.
  // Cleared once the server-confirmed value (from the next `onChanged`
  // refresh) actually catches up to it; reset to null on failure so the
  // switch snaps back to the real, unchanged server state.
  const [checkedOverride, setCheckedOverride] = useState<boolean | null>(null);
  const isCheckoutEnabled = checkedOverride ?? integration.isEnabledForCheckout;
  useEffect(() => {
    if (checkedOverride !== null && integration.isEnabledForCheckout === checkedOverride) {
      setCheckedOverride(null);
    }
  }, [integration.isEnabledForCheckout, checkedOverride]);

  const isStripe = integration.provider === 'stripe';
  const brand = PROVIDER_BRAND[integration.provider as PaymentProviderKey];
  const displayName = integration.config?.displayName ?? (isStripe ? 'Card payment (Stripe)' : brand.name);

  async function runTest() {
    if (!integration.id) return;
    setTesting(true); setTestResult(null);
    try {
      const res = await apiTestIntegration(storeId, integration.id);
      setTestResult(res.data);
      onChanged();
    } catch (err) {
      setTestResult({ ok: false, message: err instanceof Error ? err.message : 'Test failed.' });
    } finally {
      setTesting(false);
    }
  }

  // Previously had no catch at all — a rejected request (e.g. the backend's
  // "run a successful test before enabling a live-mode integration" 400)
  // silently reset the toggle with zero feedback, reading as "the button
  // doesn't do anything." Now surfaces the real reason via a toast.
  async function toggleCheckout(next: boolean) {
    if (!integration.id) return;
    setCheckedOverride(next);
    setTogglingCheckout(true);
    try {
      await apiUpdateIntegration(storeId, integration.id, { isEnabledForCheckout: next });
      onChanged();
    } catch (err) {
      setCheckedOverride(null);
      toast.error(err instanceof Error ? err.message : 'Failed to update checkout setting.');
    } finally {
      setTogglingCheckout(false);
    }
  }

  async function confirmDisconnect() {
    if (!integration.id) return;
    setDisconnecting(true);
    try {
      await apiDisconnectIntegration(storeId, integration.id);
      setPendingDisconnect(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disconnect.');
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="bg-white border border-bone rounded-[10px] px-4 sm:px-[22px] py-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <ProviderMonogram provider={integration.provider as PaymentProviderKey} />
          <div className="min-w-0">
            <p className="text-[14.5px] font-bold text-carbon truncate">{displayName}</p>
            <div className="flex items-center gap-1.5 mt-[3px]">
              <span className="text-[10px] font-semibold px-[7px] py-[1.5px] rounded-full bg-cream text-slate">
                {integration.config?.currency ?? integration.catalog?.chargeCurrency ?? 'PKR'}
              </span>
              {/* Stripe's mode mirrors the platform key — only meaningful once the store's account is connected. */}
              {(!isStripe || integration.status === 'connected') && (
                <span
                  className="text-[10px] font-semibold px-[7px] py-[1.5px] rounded-full"
                  style={integration.mode === 'live' ? { background: '#E3F4EA', color: '#1E7A3C' } : { background: '#F0EEE6', color: '#5A5852' }}
                >
                  {integration.mode === 'live' ? 'Live' : 'Test mode'}
                </span>
              )}
            </div>
          </div>
        </div>
        <PaymentStatusPill integration={integration} />
      </div>

      {integration.available !== false && integration.catalog?.warning && (
        <p className="flex items-start gap-1.5 text-[12px] leading-[1.5] text-slate bg-cream rounded-[8px] px-3 py-2 mb-3" role="note">
          <AlertTriangle size={13} className="shrink-0 mt-[2px]" />
          <span>{integration.catalog.warning}</span>
        </p>
      )}

      {integration.available === false ? (
        <p className="flex items-start gap-1.5 text-[12.5px] text-slate" role="status">
          <AlertTriangle size={13} className="shrink-0 mt-[2px]" />
          <span>{integration.unavailableReason ?? 'This payment option is not available for your store country.'}</span>
        </p>
      ) : isStripe ? (
        <StripeConnectSection integration={integration} storeId={storeId} onChanged={onChanged} />
      ) : integration.status === 'not_connected' || integration.status === 'disabled' ? (
        <>
          {integration.provider === 'stripe_standard' ? (
            <StripeStandardActions storeId={storeId} integration={integration} onChanged={onChanged} />
          ) : (
            <>
              <p className="text-[12.5px] text-slate mb-3">Accept real customer payments through {displayName} on your storefront checkout.</p>
              <Button size="sm" onClick={() => setShowConnect(true)}>Connect</Button>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {integration.provider === 'safepay' && !integration.maskedHints?.webhookSecret && (
            <WebhookSetupPanel storeId={storeId} integration={integration} onSaved={onChanged} />
          )}
          {integration.provider === 'stripe_standard' && integration.status === 'error' && (
            <StripeStandardActions storeId={storeId} integration={integration} onChanged={onChanged} />
          )}
          {integration.catalog?.generic && (
            <GenericWebhookPanel storeId={storeId} integration={integration} onSaved={onChanged} />
          )}
          {integration.provider === 'payfast' && integration.webhookToken && (
            <div className="flex flex-col gap-1.5">
              <p className="text-[11.5px] text-slate">PayFast IPN URL (set it in your PayFast merchant portal if it asks for a notification URL — it is also sent with every payment):</p>
              <CopyableValue value={`${API_BASE_URL ?? ''}/webhooks/payments/payfast/${integration.webhookToken}`} />
            </div>
          )}
          <ModeSwitch storeId={storeId} integration={integration} onChanged={onChanged} />
          {Object.keys(integration.maskedHints).length > 0 && (
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              {Object.entries(integration.maskedHints).map(([k, v]) => (
                <span key={k} className="text-[11.5px] text-slate font-mono">{k}: <span className="text-charcoal">{v}</span></span>
              ))}
            </div>
          )}
          {integration.lastError && (
            <p className="flex items-center gap-1.5 text-[12px] text-error"><AlertTriangle size={12} className="shrink-0" /> {integration.lastError}</p>
          )}
          {testResult && (
            <p className={`text-[12px] ${testResult.ok ? 'text-success' : 'text-error'}`}>{testResult.message}</p>
          )}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="flex items-center gap-2 cursor-pointer">
              <Toggle checked={isCheckoutEnabled} disabled={togglingCheckout} onChange={toggleCheckout} ariaLabel={`Enable ${displayName} at checkout`} />
              <span className="text-[12.5px] text-graphite">Enabled at checkout</span>
            </label>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" icon={<RefreshCw size={12} />} loading={testing} onClick={runTest}>Test</Button>
              <Button size="sm" variant="outline" onClick={() => setPendingDisconnect(true)}>Disconnect</Button>
            </div>
          </div>
          {integration.mode === 'live' && !integration.lastVerifiedAt && (
            <p className="text-[11.5px] text-slate italic">Run "Test" at least once before you can enable a live gateway at checkout.</p>
          )}
        </div>
      )}

      {showConnect && (integration.provider === 'jazzcash' || integration.provider === 'payfast' || integration.provider === 'easypaisa') && (
        <PkGatewayConnectModal storeId={storeId} provider={integration.provider} onClose={() => setShowConnect(false)} onSaved={() => { setShowConnect(false); onChanged(); }} />
      )}
      {showConnect && integration.catalog?.generic && (
        <GenericGatewayConnectModal storeId={storeId} integration={integration} onClose={() => setShowConnect(false)} onSaved={() => { setShowConnect(false); onChanged(); }} />
      )}
      {showConnect && integration.provider === 'safepay' && (
        <SafepayConnectModal storeId={storeId} onClose={() => setShowConnect(false)} onSaved={() => { setShowConnect(false); onChanged(); }} />
      )}
      {pendingDisconnect && (
        <ConfirmDialog
          title={`Disconnect ${displayName}`}
          message="Buyers will no longer see this option at checkout. You can reconnect it any time."
          confirmLabel="Disconnect"
          loading={disconnecting}
          onCancel={() => setPendingDisconnect(false)}
          onConfirm={confirmDisconnect}
        />
      )}
    </div>
  );
}

// ── WhatsApp card ─────────────────────────────────────────────────────────────
function WhatsAppCard({ integration, storeId, onChanged }: { integration: StoreIntegrationView; storeId: string; onChanged: () => void }) {
  const toast = useToast();
  const { connect, connecting, error: signupError } = useWhatsAppEmbeddedSignup();
  const [saveError, setSaveError] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pendingDisconnect, setPendingDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  async function handleConnect() {
    setSaveError('');
    const result = await connect();
    if (!result) return;
    try {
      await apiConnectWhatsApp(storeId, result);
      onChanged();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save the WhatsApp connection.');
    }
  }

  async function runTest() {
    if (!integration.id) return;
    setTesting(true); setTestResult(null);
    try {
      const res = await apiTestIntegration(storeId, integration.id);
      setTestResult(res.data);
      onChanged();
    } catch (err) {
      setTestResult({ ok: false, message: err instanceof Error ? err.message : 'Test failed.' });
    } finally {
      setTesting(false);
    }
  }

  async function confirmDisconnect() {
    if (!integration.id) return;
    setDisconnecting(true);
    try {
      await apiDisconnectIntegration(storeId, integration.id);
      setPendingDisconnect(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disconnect.');
    } finally {
      setDisconnecting(false);
    }
  }

  const isConnected = integration.status === 'connected' || integration.status === 'needs_reauth';

  return (
    <div className="bg-white border border-bone rounded-[10px] px-4 sm:px-[22px] py-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[42px] h-[42px] rounded-[10px] bg-[#E3F4EA] flex items-center justify-center shrink-0">
            <MessageCircle size={19} style={{ color: '#1E7A3C' }} />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-carbon truncate">{integration.config?.displayName ?? 'WhatsApp Business'}</p>
            <p className="text-[11px] text-slate">Order, appointment and review messages sent to your buyers' WhatsApp</p>
          </div>
        </div>
        <StatusPill status={integration.status} />
      </div>

      {!isConnected ? (
        <>
          <p className="text-[12.5px] text-slate mb-3">Connect once: log in with Facebook, pick your business and verify your number. The message templates are then sent to WhatsApp for approval, and each message switches on when approved. WhatsApp charges your Meta account per message.</p>
          {!isMetaConfigured() ? (
            <Button size="sm" disabled title="WhatsApp connect is not available yet">Connect WhatsApp</Button>
          ) : (
            <Button size="sm" loading={connecting} onClick={handleConnect}>Connect WhatsApp</Button>
          )}
          {!isMetaConfigured() && <p className="text-[12px] text-slate mt-2">Not available yet: Solvexo is waiting for WhatsApp's approval.</p>}
          {(signupError || saveError) && <p className="text-[12px] text-error mt-2">{signupError || saveError}</p>}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {integration.status === 'needs_reauth' && (
            <p className="flex items-center gap-1.5 text-[12px] text-[#9A6A17]"><AlertTriangle size={12} className="shrink-0" /> Your WhatsApp access has expired or been revoked — reconnect to keep sending order updates.</p>
          )}
          {integration.lastError && (
            <p className="flex items-center gap-1.5 text-[12px] text-error"><AlertTriangle size={12} className="shrink-0" /> {integration.lastError}</p>
          )}
          {testResult && <p className={`text-[12px] ${testResult.ok ? 'text-success' : 'text-error'}`}>{testResult.message}</p>}
          {integration.status === 'connected' && <WhatsAppStatusPanel storeId={storeId} />}
          {integration.status === 'connected' && <WhatsAppNotificationsPanel storeId={storeId} />}
          <div className="flex items-center gap-2">
            {integration.status === 'needs_reauth' ? (
              !isMetaConfigured() ? (
                <Button size="sm" disabled title="WhatsApp connect is not available yet">Reconnect</Button>
              ) : (
                <Button size="sm" loading={connecting} onClick={handleConnect}>Reconnect</Button>
              )
            ) : (
              <Button size="sm" variant="outline" icon={<RefreshCw size={12} />} loading={testing} onClick={runTest}>Test</Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setPendingDisconnect(true)}>Disconnect</Button>
          </div>
        </div>
      )}

      {pendingDisconnect && (
        <ConfirmDialog
          title="Disconnect WhatsApp"
          message="Order-update messages will stop sending until you reconnect."
          confirmLabel="Disconnect"
          loading={disconnecting}
          onCancel={() => setPendingDisconnect(false)}
          onConfirm={confirmDisconnect}
        />
      )}
    </div>
  );
}

// ── Tax card (TaxJar) — real, live, per-country tax calculation. Simpler
// connect flow than Safepay/WhatsApp: a single API token, verified against
// TaxJar's own API before saving (see TaxService.connect). ──────────────────
function TaxConnectModal({ storeId, onClose, onSaved }: { storeId: string; onClose: () => void; onSaved: () => void }) {
  const [apiToken, setApiToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!apiToken.trim()) { setError('API token is required.'); return; }
    setSaving(true); setError('');
    try {
      await apiConnectTax(storeId, apiToken.trim());
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect TaxJar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Connect TaxJar"
      width={440}
      onClose={onClose}
      mobileSheet
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} loading={saving}>Connect</Button>
      </>}
    >
      <div className="flex items-start gap-2 rounded-[10px] bg-[#EEF4FF] px-3.5 py-3 mb-4">
        <ShieldCheck size={15} className="shrink-0 mt-[1px]" style={{ color: '#0B5FFF' }} />
        <p className="text-[11.5px] leading-[1.5]" style={{ color: '#1D3E7A' }}>
          From your TaxJar account → Account → SmartCalcs API. Real US state/local sales tax, EU/UK/Canada/Australia
          VAT/GST — calculated live at checkout from your buyer's real address, instead of one flat percentage.
        </p>
      </div>
      <Field label="TaxJar API Token" required>
        <Input value={apiToken} onChange={e => setApiToken(e.target.value)} placeholder="tj_..." className="font-mono" />
      </Field>
      {error && <p className="text-[12px] text-error -mt-1">{error}</p>}
    </Modal>
  );
}

function TaxIntegrationCard({ integration, storeId, onChanged }: { integration: StoreIntegrationView; storeId: string; onChanged: () => void }) {
  const toast = useToast();
  const [showConnect, setShowConnect] = useState(false);
  const [pendingDisconnect, setPendingDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const isConnected = integration.status === 'connected';

  async function confirmDisconnect() {
    if (!integration.id) return;
    setDisconnecting(true);
    try {
      await apiDisconnectIntegration(storeId, integration.id);
      setPendingDisconnect(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disconnect.');
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="bg-white border border-bone rounded-[10px] px-4 sm:px-[22px] py-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[42px] h-[42px] rounded-[10px] bg-[#EEF4FF] flex items-center justify-center shrink-0">
            <Percent size={19} style={{ color: '#0B5FFF' }} />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-carbon truncate">TaxJar</p>
            <p className="text-[11px] text-slate">Real live per-country tax, instead of one flat rate</p>
          </div>
        </div>
        <StatusPill status={integration.status} />
      </div>

      {!isConnected ? (
        <>
          <p className="text-[12.5px] text-slate mb-3">Not connected — this store still uses its flat Tax Rate (Store Settings) for every order.</p>
          <Button size="sm" onClick={() => setShowConnect(true)}>Connect TaxJar</Button>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {integration.lastError && (
            <p className="flex items-center gap-1.5 text-[12px] text-error"><AlertTriangle size={12} className="shrink-0" /> {integration.lastError}</p>
          )}
          <p className="text-[12px] text-slate">Live tax is now calculated at checkout for every order from this store.</p>
          <div>
            <Button size="sm" variant="outline" onClick={() => setPendingDisconnect(true)}>Disconnect</Button>
          </div>
        </div>
      )}

      {showConnect && (
        <TaxConnectModal storeId={storeId} onClose={() => setShowConnect(false)} onSaved={() => { setShowConnect(false); onChanged(); }} />
      )}
      {pendingDisconnect && (
        <ConfirmDialog
          title="Disconnect TaxJar"
          message="This store will go back to its flat Tax Rate for every order. You can reconnect any time."
          confirmLabel="Disconnect"
          loading={disconnecting}
          onCancel={() => setPendingDisconnect(false)}
          onConfirm={confirmDisconnect}
        />
      )}
    </div>
  );
}

// ── Shipping card (Shippo) — real, live multi-carrier rates. Needs the
// store's real ship-from address in addition to the API token, since a
// carrier can't quote a rate without knowing where the package ships from. ──
function ShippingConnectModal({ storeId, onClose, onSaved }: { storeId: string; onClose: () => void; onSaved: () => void }) {
  const [apiToken, setApiToken] = useState('');
  const [address, setAddress] = useState<ShippingOriginAddress>({
    name: '', street1: '', street2: '', city: '', state: '', zip: '', country: '', phone: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set<K extends keyof ShippingOriginAddress>(key: K, value: ShippingOriginAddress[K]) {
    setAddress(a => ({ ...a, [key]: value }));
  }

  async function submit() {
    if (!apiToken.trim()) { setError('API token is required.'); return; }
    if (!address.street1 || !address.city || !address.state || !address.zip || !address.country) {
      setError('A complete ship-from address (street, city, state, zip, country) is required.');
      return;
    }
    setSaving(true); setError('');
    try {
      await apiConnectShipping(storeId, apiToken.trim(), address);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect Shippo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Connect Shippo"
      width={480}
      onClose={onClose}
      mobileSheet
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} loading={saving}>Connect</Button>
      </>}
    >
      <div className="flex items-start gap-2 rounded-[10px] bg-[#EEF9F1] px-3.5 py-3 mb-4">
        <ShieldCheck size={15} className="shrink-0 mt-[1px]" style={{ color: '#1E7A3C' }} />
        <p className="text-[11.5px] leading-[1.5]" style={{ color: '#1E5A32' }}>
          From your Shippo account → API. Real live rates from DHL/FedEx/UPS/USPS (and more, via your connected carrier
          accounts) shown to buyers at checkout, and real label + tracking-number generation at fulfillment.
        </p>
      </div>
      <Field label="Shippo API Token" required>
        <Input value={apiToken} onChange={e => setApiToken(e.target.value)} placeholder="shippo_live_..." className="font-mono" />
      </Field>
      <p className="text-[11.5px] font-semibold text-charcoal mt-3 mb-2">Ship-from address</p>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="col-span-2"><Field label="Name" required><Input value={address.name} onChange={e => set('name', e.target.value)} /></Field></div>
        <div className="col-span-2"><Field label="Street" required><Input value={address.street1} onChange={e => set('street1', e.target.value)} /></Field></div>
        <div className="col-span-2"><Field label="Street 2"><Input value={address.street2 ?? ''} onChange={e => set('street2', e.target.value)} /></Field></div>
        <Field label="City" required><Input value={address.city} onChange={e => set('city', e.target.value)} /></Field>
        <Field label="State" required><Input value={address.state} onChange={e => set('state', e.target.value)} /></Field>
        <Field label="Zip" required><Input value={address.zip} onChange={e => set('zip', e.target.value)} /></Field>
        <Field label="Country" required><Input value={address.country} onChange={e => set('country', e.target.value)} placeholder="US" /></Field>
        <div className="col-span-2"><Field label="Phone"><Input value={address.phone ?? ''} onChange={e => set('phone', e.target.value)} /></Field></div>
      </div>
      {error && <p className="text-[12px] text-error mt-2">{error}</p>}
    </Modal>
  );
}

function ShippingIntegrationCard({ integration, storeId, onChanged }: { integration: StoreIntegrationView; storeId: string; onChanged: () => void }) {
  const toast = useToast();
  const [showConnect, setShowConnect] = useState(false);
  const [pendingDisconnect, setPendingDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const isConnected = integration.status === 'connected';
  // Shopify rule: live (third-party calculated) rates at checkout are a plan
  // feature (Advanced and up); labels + tracking work on every plan. Same
  // gate the backend applies in CheckoutService (calculatedShippingRatesAllowed).
  const { entitlements } = useStoreWorkspace();
  const liveRatesFeature = entitlements?.calculatedShippingRatesAllowed as { allowed: boolean; requiredPlan: string | null } | undefined;
  const liveRatesLocked = liveRatesFeature ? !liveRatesFeature.allowed : false;
  const liveRatesLockNote = liveRatesLocked && (
    <p className="text-[12px] text-slate">
      Live carrier rates at checkout aren't included in your plan{liveRatesFeature?.requiredPlan ? ` — available on ${liveRatesFeature.requiredPlan}` : ''}.
      {' '}Labels and tracking still work.{' '}
      <Link to={`/store/${storeId}/plan-billing`} className="font-semibold text-brand-orange hover:underline">Upgrade plan</Link>
    </p>
  );

  async function confirmDisconnect() {
    if (!integration.id) return;
    setDisconnecting(true);
    try {
      await apiDisconnectIntegration(storeId, integration.id);
      setPendingDisconnect(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to disconnect.');
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="bg-white border border-bone rounded-[10px] px-4 sm:px-[22px] py-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[42px] h-[42px] rounded-[10px] bg-[#EEF9F1] flex items-center justify-center shrink-0">
            <Truck size={19} style={{ color: '#1E7A3C' }} />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-carbon truncate">Shippo</p>
            <p className="text-[11px] text-slate">Real live carrier rates + labels, instead of flat per-zone pricing</p>
          </div>
        </div>
        <StatusPill status={integration.status} />
      </div>

      {!isConnected ? (
        <>
          <p className="text-[12.5px] text-slate mb-3">Not connected — this store still uses its flat per-zone shipping rates (Shipping) for every order.</p>
          {liveRatesLockNote && <div className="mb-3">{liveRatesLockNote}</div>}
          <Button size="sm" onClick={() => setShowConnect(true)}>Connect Shippo</Button>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          {integration.lastError && (
            <p className="flex items-center gap-1.5 text-[12px] text-error"><AlertTriangle size={12} className="shrink-0" /> {integration.lastError}</p>
          )}
          {liveRatesLocked
            ? liveRatesLockNote
            : <p className="text-[12px] text-slate">Buyers now see real live carrier rates at checkout alongside your flat zones.</p>}
          <ShippingSettingsSection key={JSON.stringify([integration.config.packages, integration.config.handlingFeeType, integration.config.handlingFeeValue])} storeId={storeId} config={integration.config} onSaved={onChanged} />
          <div>
            <Button size="sm" variant="outline" onClick={() => setPendingDisconnect(true)}>Disconnect</Button>
          </div>
        </div>
      )}

      {showConnect && (
        <ShippingConnectModal storeId={storeId} onClose={() => setShowConnect(false)} onSaved={() => { setShowConnect(false); onChanged(); }} />
      )}
      {pendingDisconnect && (
        <ConfirmDialog
          title="Disconnect Shippo"
          message="Buyers will stop seeing live carrier rates and go back to your flat per-zone pricing. You can reconnect any time."
          confirmLabel="Disconnect"
          loading={disconnecting}
          onCancel={() => setPendingDisconnect(false)}
          onConfirm={confirmDisconnect}
        />
      )}
    </div>
  );
}

/** `section`: 'payments' = gateways and manual methods (Settings → Payments); 'other' = WhatsApp, tax, shipping and couriers. */
export function StoreIntegrations({ embedded = false, section = 'all' }: { embedded?: boolean; section?: 'all' | 'payments' | 'other' } = {}) {
  const { storeId } = useStoreWorkspace();
  const [data, setData] = useState<StoreIntegrationsList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Every card's Connect/Test/Toggle/Disconnect calls `onChanged` -> `load()`
  // to pick up the fresh row afterward. `load` used to always flip `loading`
  // back to true first, which blanked the ENTIRE page to the skeleton state
  // (and re-mounted every card, closing whichever one you'd just touched) for
  // what should have been a silent, in-place refresh. Only the very first
  // load — before any data exists yet — should show the skeleton.
  const hasLoadedOnce = useRef(false);

  const load = useCallback(() => {
    if (!storeId) return;
    if (!hasLoadedOnce.current) setLoading(true);
    setError('');
    apiListStoreIntegrations(storeId)
      .then(res => { setData(res.data); hasLoadedOnce.current = true; })
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load integrations.'))
      .finally(() => setLoading(false));
  }, [storeId]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      {!embedded && (
        <StorePageHeader
          title="Integrations"
          subtitle="Connect a payment gateway and WhatsApp Business to your own storefront checkout and order updates."
        />
      )}

      <div className="px-4 lg:px-7 pb-8 pt-5 flex flex-col gap-6">
        {loading ? null : error ? (
          <div className="flex items-center gap-3">
            <p className="text-[13px] text-error">{error}</p>
            <Button size="sm" variant="outline" icon={<RefreshCw size={12} />} onClick={load}>Retry</Button>
          </div>
        ) : data && (
          <>
            {section !== 'other' && <>
            <div>
              <p className="text-[13px] font-bold text-carbon mb-1">Payment providers</p>
              <p className="text-[12px] text-slate mb-3">Online payments go straight to your own provider account. Every provider you enable is shown to buyers at checkout.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {data.payment.filter(i => i.provider !== 'bank_transfer' && !DIRECT_WALLET_PROVIDERS.includes(i.provider)).map(integration => (
                  <PaymentIntegrationCard key={integration.provider} integration={integration} storeId={storeId} onChanged={load} />
                ))}
              </div>
              {/* Like Shopify, one gateway = one option: Safepay and PayFast already offer wallets on their own payment
                  page. Direct JazzCash / Easypaisa merchant accounts stay available, tucked away. A wallet that is
                  already connected stays visible (open by default) so nobody loses sight of a live setup. */}
              {data.payment.some(i => DIRECT_WALLET_PROVIDERS.includes(i.provider)) && (
                <details className="mt-4 group" open={data.payment.some(i => DIRECT_WALLET_PROVIDERS.includes(i.provider) && i.status !== 'not_connected')}>
                  <summary className="cursor-pointer text-[12.5px] font-semibold text-graphite select-none">
                    Advanced: connect JazzCash or Easypaisa directly
                  </summary>
                  <p className="text-[12px] text-slate mt-2 mb-3">
                    Only needed if you have your own JazzCash or Easypaisa merchant account. Buyers can already pay with these wallets through Safepay or PayFast.
                  </p>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {data.payment.filter(i => DIRECT_WALLET_PROVIDERS.includes(i.provider)).map(integration => (
                      <PaymentIntegrationCard key={integration.provider} integration={integration} storeId={storeId} onChanged={load} />
                    ))}
                  </div>
                </details>
              )}
            </div>

            <div>
              <p className="text-[13px] font-bold text-carbon mb-1">Manual payment methods</p>
              <p className="text-[12px] text-slate mb-3">Payments you collect yourself. The order stays unpaid until you mark it paid; no transaction fee.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                <CashOnDeliveryCard />
                {data.payment.filter(i => i.provider === 'bank_transfer' && i.status === 'connected').map(integration => (
                  <BankTransferIntegrationCard key={integration.provider} integration={integration} storeId={storeId} onChanged={load} />
                ))}
              </div>
              <ManualPaymentMethodsSection storeId={storeId} methods={data.manualMethods ?? []} onChanged={load} />
            </div>
            </>}

            {section !== 'payments' && <>
            <div>
              <p className="text-[13px] font-bold text-carbon mb-1">Messaging</p>
              <p className="text-[12px] text-slate mb-3">Automatic order-status updates for your buyers.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <WhatsAppCard integration={data.whatsapp} storeId={storeId} onChanged={load} />
              </div>
            </div>

            <div>
              <p className="text-[13px] font-bold text-carbon mb-1">Tax &amp; Shipping</p>
              <p className="text-[12px] text-slate mb-3">Optional, real live calculation instead of your store's flat rate/zone pricing — connect either whenever you're ready.</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <TaxIntegrationCard integration={data.tax} storeId={storeId} onChanged={load} />
                <ShippingIntegrationCard integration={data.shipping} storeId={storeId} onChanged={load} />
              </div>
            </div>

            <CourierIntegrationsSection storeId={storeId} couriers={data.couriers} onChanged={load} />
            </>}
          </>
        )}
      </div>
    </>
  );
}
