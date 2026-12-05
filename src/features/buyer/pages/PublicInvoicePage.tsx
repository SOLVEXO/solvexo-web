import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, CreditCard, Download, FileText, Landmark } from 'lucide-react';
import { StripeCardPayment, isStripeConfigured } from '@/components/comman/ui/StripeCardPayment';
import { Button, CopyIconButton, FileDropSelect, Input } from '@/components/comman/ui';
import { formatDate } from '@/components/comman/analytics/format';
import { money, publicInvoiceApi, type PublicInvoice } from '@/api/services/customInvoices';

const RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const HEX6 = /^#[0-9a-f]{6}$/i;
const errText = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
/** Black or white text, whichever reads on the brand colour. */
const inkOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2] < 0.5 ? '#FFFFFF' : '#111111';
};

/**
 * Public, unauthenticated page for an invoice Solvexo sent for extra services (custom-invoices module):
 * reached through the token link in the invoice email. Shows the invoice, downloads the PDF, and takes payment
 * by card (Stripe) or, for PKR invoices, by bank transfer with a receipt upload that finance confirms.
 */
export default function PublicInvoicePage() {
  const { token = '' } = useParams<{ token: string }>();
  const [inv, setInv] = useState<PublicInvoice | null>(null);
  const [loadError, setLoadError] = useState('');
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(n => n + 1), []);

  useEffect(() => {
    if (!token) return;
    let live = true;
    publicInvoiceApi.get(token)
      .then(r => { if (live) { setInv(r); setLoadError(''); } })
      .catch(e => { if (live) setLoadError(errText(e, 'This invoice could not be found.')); });
    return () => { live = false; };
  }, [token, nonce]);

  if (loadError && !inv) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-4">
        <div className="max-w-sm w-full bg-white border border-bone rounded-2xl p-6 text-center flex flex-col items-center gap-3">
          <AlertTriangle size={28} className="text-error" />
          <p className="text-[14px] font-semibold text-charcoal">{loadError}</p>
          <Button size="sm" variant="outline" onClick={reload}>Try again</Button>
        </div>
      </div>
    );
  }
  if (!inv) return <div className="min-h-screen flex items-center justify-center text-[13px] text-slate">Loading invoice…</div>;

  const accent = HEX6.test(inv.issuer.accent) ? inv.issuer.accent : '#D97757';
  const payable = inv.status === 'open' || inv.status === 'uncollectible';
  const inReview = inv.pay.bankPayment?.status === 'in_review';

  return (
    <div className="min-h-screen bg-cream px-4 py-10">
      <div className="mx-auto max-w-2xl flex flex-col gap-4">
        <div className="bg-white border border-bone rounded-2xl overflow-hidden" data-testid="invoice-card">
          <div aria-hidden style={{ height: 4, background: accent }} />
          <div className="px-6 py-5 border-b border-bone flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {inv.issuer.logoUrl
                ? <img src={inv.issuer.logoUrl} alt={inv.issuer.name} className="h-10 max-w-[140px] object-contain" />
                : <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${accent}1A` }}><FileText size={18} style={{ color: accent }} /></div>}
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-charcoal">{inv.issuer.name}</p>
                <p className="text-[11px] text-slate">Invoice {inv.number}</p>
              </div>
            </div>
            <PdfButton token={token} number={inv.number} />
          </div>

          <div className="px-6 py-5 flex flex-col gap-1">
            <p className="text-[12px] text-slate m-0">{inv.status === 'paid' ? 'Amount paid' : 'Amount due'}</p>
            <p className="text-[24px] font-bold text-charcoal m-0 tabular-nums">{money(inv.total, inv.currency)}</p>
            <p className={`text-[12.5px] m-0 ${inv.overdue && payable ? 'text-error font-semibold' : 'text-slate'}`}>
              {inv.status === 'paid' ? `Paid ${inv.paidAt ? formatDate(inv.paidAt) : ''}`
                : inv.status === 'void' ? 'This invoice was cancelled.'
                  : inv.dueDate ? `${inv.overdue ? 'Overdue: was due' : 'Due'} ${formatDate(inv.dueDate)}` : ''}
            </p>
          </div>

          <dl className="px-6 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px] m-0">
            <div>
              <dt className="text-slate mb-1">Billed to</dt>
              <dd className="m-0 text-charcoal">
                <p className="m-0 font-medium">{inv.client.company || inv.client.name}</p>
                {inv.client.company && <p className="m-0">{inv.client.name}</p>}
                {inv.client.address.map(a => <p key={a} className="m-0 text-slate">{a}</p>)}
                {inv.client.taxId && <p className="m-0 text-slate">Tax ID {inv.client.taxId}</p>}
              </dd>
            </div>
            <div>
              <dt className="text-slate mb-1">From</dt>
              <dd className="m-0 text-charcoal">
                <p className="m-0 font-medium">{inv.issuer.legalName || inv.issuer.name}</p>
                {inv.issuer.address && <p className="m-0 text-slate whitespace-pre-line">{inv.issuer.address}</p>}
                {inv.issuer.ntn && <p className="m-0 text-slate">NTN {inv.issuer.ntn}</p>}
                {inv.issuer.email && <p className="m-0 text-slate">{inv.issuer.email}</p>}
              </dd>
            </div>
            {inv.customFields.map(c => <div key={c.name}><dt className="text-slate">{c.name}</dt><dd className="m-0 text-charcoal">{c.value}</dd></div>)}
          </dl>

          {inv.memo && <p className="px-6 pb-4 m-0 text-[12.5px] text-charcoal whitespace-pre-line">{inv.memo}</p>}

          <div className="px-6 py-4 border-t border-bone flex flex-col gap-3">
            {inv.lines.map((l, i) => (
              <div key={i} className="flex items-start justify-between gap-3 text-[12.5px]">
                <div className="min-w-0">
                  <p className="m-0 font-medium text-charcoal">{l.description}</p>
                  {l.details && <p className="m-0 text-[11.5px] text-slate whitespace-pre-line">{l.details}</p>}
                  <p className="m-0 text-[11.5px] text-slate">{l.quantity}{l.unitLabel ? ` ${l.unitLabel}` : ''} × {money(l.unitAmount, inv.currency)}{l.discountPercent > 0 ? `, ${l.discountPercent}% off` : ''}</p>
                </div>
                <p className="m-0 tabular-nums text-charcoal shrink-0">{money(l.amount, inv.currency)}</p>
              </div>
            ))}
            <div className="h-px bg-bone" />
            <div className="flex justify-between text-[12.5px]"><span className="text-slate">Subtotal</span><span className="tabular-nums">{money(inv.subtotal, inv.currency)}</span></div>
            {inv.discountAmount > 0 && <div className="flex justify-between text-[12.5px]"><span className="text-slate">Discount{inv.discount?.type === 'percent' ? ` (${inv.discount.value}%)` : ''}</span><span className="tabular-nums">-{money(inv.discountAmount, inv.currency)}</span></div>}
            {inv.taxAmount > 0 && <div className="flex justify-between text-[12.5px]"><span className="text-slate">{inv.taxLabel || 'Tax'} ({inv.taxRatePercent}%)</span><span className="tabular-nums">{money(inv.taxAmount, inv.currency)}</span></div>}
            <div className="flex justify-between text-[16px] font-bold text-charcoal"><span>Total</span><span className="tabular-nums">{money(inv.total, inv.currency)}</span></div>
          </div>
          {inv.footer && <p className="px-6 pb-5 m-0 text-[11.5px] text-slate whitespace-pre-line">{inv.footer}</p>}
        </div>

        {inv.status === 'paid' && <Notice icon={<CheckCircle2 size={28} className="text-success" />} title="This invoice is paid. Thank you!" body="You can download the PDF above for your records." />}
        {inv.status === 'void' && <Notice icon={<AlertTriangle size={28} className="text-slate" />} title="This invoice was cancelled" body={`There is nothing to pay. Questions? Write to ${inv.issuer.email || inv.issuer.name}.`} />}
        {payable && inReview && <Notice icon={<Clock size={28} className="text-warning" />} title="We have your bank receipt" body="Our finance team is confirming the transfer. You will get an email once it is confirmed. There is no need to pay again." />}
        {payable && !inReview && <PayOptions inv={inv} token={token} accent={accent} onPaid={reload} />}
      </div>
    </div>
  );
}

function PdfButton({ token, number }: { token: string; number: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const download = async () => {
    setBusy(true); setError('');
    try { await publicInvoiceApi.downloadPdf(token, number); } catch (e) { setError(errText(e, 'Could not download the PDF. Try again.')); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="outline" loading={busy} onClick={download}><Download size={13} /> Download PDF</Button>
      {error && <p className="text-[12px] text-error m-0" role="alert">{error}</p>}
    </div>
  );
}

function Notice({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="bg-white border border-bone rounded-2xl p-6 flex flex-col items-center gap-2 text-center">
      {icon}
      <p className="text-[14px] font-semibold text-charcoal m-0">{title}</p>
      <p className="text-[12.5px] text-slate m-0">{body}</p>
    </div>
  );
}

function PayOptions({ inv, token, accent, onPaid }: { inv: PublicInvoice; token: string; accent: string; onPaid: () => void }) {
  const card = inv.pay.card && isStripeConfigured();
  const bank = inv.pay.bank;
  const [method, setMethod] = useState<'card' | 'bank'>(card ? 'card' : 'bank');
  if (!card && !bank) {
    return <Notice icon={<FileText size={28} className="text-slate" />} title="How to pay" body={`Online payment is not set up for this invoice. Contact ${inv.issuer.email || inv.issuer.name} to pay.`} />;
  }
  return (
    <div className="bg-white border border-bone rounded-2xl p-6 flex flex-col gap-4">
      <p className="text-[14px] font-semibold text-charcoal m-0">Pay this invoice</p>
      {card && bank && (
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How to pay">
          {([['card', 'Card', <CreditCard key="c" size={15} />], ['bank', 'Bank transfer', <Landmark key="b" size={15} />]] as const).map(([id, label, icon]) => (
            <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)}
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[12.5px] font-semibold cursor-pointer ${method === id ? 'text-charcoal' : 'border-bone text-slate hover:text-charcoal'}`}
              style={method === id ? { borderColor: accent, background: `${accent}12` } : undefined}>
              {icon} {label}
            </button>
          ))}
        </div>
      )}
      {method === 'card' && card ? <CardPay inv={inv} token={token} accent={accent} onPaid={onPaid} /> : bank ? <BankPay inv={inv} token={token} accent={accent} bank={bank} onSent={onPaid} /> : null}
    </div>
  );
}

function CardPay({ inv, token, accent, onPaid }: { inv: PublicInvoice; token: string; accent: string; onPaid: () => void }) {
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const label = `Pay ${money(inv.total, inv.currency)}`;

  const start = async () => {
    setBusy(true); setError('');
    try {
      const r = await publicInvoiceApi.startCard(token);
      if (r.paid) onPaid(); else if (r.clientSecret) setSecret(r.clientSecret);
    } catch (e) { setError(errText(e, 'Could not start the payment. Try again.')); } finally { setBusy(false); }
  };
  const confirmed = async () => {
    try { await publicInvoiceApi.confirmCard(token); } catch (e) { setError(errText(e, 'Your payment is being checked. Reload this page in a minute.')); }
    onPaid();
  };

  if (secret) return <StripeCardPayment clientSecret={secret} submitLabel={label} onConfirmed={confirmed} accent={accent} />;
  return (
    <div className="flex flex-col gap-2">
      {error && <p className="text-[12px] text-error m-0" role="alert">{error}</p>}
      <button type="button" onClick={start} disabled={busy} className="w-full py-3 rounded-lg text-[13px] font-bold cursor-pointer disabled:opacity-60" style={{ background: accent, color: inkOn(accent) }}>
        {busy ? 'Starting…' : label}
      </button>
      {inv.currency === 'PKR' && <p className="text-[11.5px] text-slate m-0">Your card is charged in Pakistani rupees.</p>}
    </div>
  );
}

function BankPay({ inv, token, accent, bank, onSent }: { inv: PublicInvoice; token: string; accent: string; bank: NonNullable<PublicInvoice['pay']['bank']>; onSent: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [txn, setTxn] = useState('');
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const rejected = inv.pay.bankPayment?.status === 'rejected' ? inv.pay.bankPayment.rejectReason : null;

  const submit = async () => {
    if (!file) return;
    setBusy(true); setProblems([]);
    try {
      const r = await publicInvoiceApi.bankReceipt(token, file, txn);
      if (r.accepted) { setFile(null); onSent(); } else setProblems(r.problems.length ? r.problems : ['We could not accept this receipt. Check it and try again.']);
    } catch (e) { setProblems([errText(e, 'Could not upload the receipt. Try again.')]); } finally { setBusy(false); }
  };

  const rows: [string, string][] = [['Account title', bank.accountTitle], ['Bank', bank.bankName], ['IBAN', bank.iban], ['Account number', bank.accountNumber], ['Reference', bank.reference]];
  return (
    <div className="flex flex-col gap-4">
      {rejected && <p className="rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-[12.5px] text-charcoal m-0" role="alert">Your last receipt was not accepted: {rejected}</p>}
      <p className="text-[12.5px] text-charcoal m-0">Transfer exactly <strong>{money(inv.total, inv.currency)}</strong> and write <strong>{bank.reference}</strong> as the reference. Then upload the receipt below.</p>
      <div className="flex flex-wrap items-start gap-4">
        {bank.qrImageUrl && <img src={bank.qrImageUrl} alt="Payment QR code" className="w-32 h-32 object-contain rounded-lg border border-bone bg-white p-1" />}
        <dl className="flex-1 min-w-[220px] grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12.5px] m-0">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate">{k}</dt>
              <dd className="m-0 text-charcoal inline-flex items-center gap-1.5 break-all">{v} <CopyIconButton value={v} title={`Copy ${k.toLowerCase()}`} /></dd>
            </div>
          ))}
        </dl>
      </div>
      <FileDropSelect value={file} onChange={setFile} accept={RECEIPT_ACCEPT} label="Choose the receipt (screenshot, photo or PDF)" />
      <Input label="Transaction ID (optional)" value={txn} onChange={e => setTxn(e.target.value)} placeholder="As shown on the receipt" />
      {problems.length > 0 && <ul className="m-0 pl-4 list-disc text-[12.5px] text-error" role="alert">{problems.map(p => <li key={p}>{p}</li>)}</ul>}
      <button type="button" onClick={submit} disabled={!file || busy} className="w-full py-3 rounded-lg text-[13px] font-bold cursor-pointer disabled:opacity-60" style={{ background: accent, color: inkOn(accent) }}>
        {busy ? 'Sending…' : 'Send receipt'}
      </button>
    </div>
  );
}
