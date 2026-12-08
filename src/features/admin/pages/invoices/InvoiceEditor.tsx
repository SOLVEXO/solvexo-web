import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { Button, DateField, Input, Modal, Select, Textarea, Toggle } from '@/components/comman/ui';
import {
  INTERVAL_LABELS, adminInvoicesApi, money, type Invoice, type InvoiceClient, type InvoiceCurrency, type InvoiceInput, type InvoiceLine,
  type SavedService, type Schedule, type ScheduleInput, type Totals,
} from '@/api/services/customInvoices';
import { today } from '../payroll/payroll.utils';
import { Heading } from './invoices.parts';
import { digits, errMsg, useStableToast } from './invoices.utils';
import { ClientModal } from './ClientsTab';

type LineForm = { itemId: string | null; description: string; details: string; quantity: string; unitAmount: string; discountPercent: string; taxable: boolean; unitLabel: string };
const blankLine = (): LineForm => ({ itemId: null, description: '', details: '', quantity: '1', unitAmount: '', discountPercent: '', taxable: true, unitLabel: '' });
const toLineForm = (l: InvoiceLine): LineForm => ({
  itemId: l.itemId ?? null, description: l.description, details: l.details ?? '', quantity: String(l.quantity), unitAmount: String(l.unitAmount),
  discountPercent: l.discountPercent ? String(l.discountPercent) : '', taxable: l.taxable !== false, unitLabel: l.unitLabel ?? '',
});

interface Form {
  clientId: string; currency: InvoiceCurrency; lines: LineForm[]; discountType: '' | 'percent' | 'amount'; discountValue: string; taxRate: string; taxLabel: string;
  daysUntilDue: string; memo: string; footer: string; fields: { name: string; value: string }[]; internalNote: string; card: boolean; bankTransfer: boolean;
  // recurring only
  name: string; interval: Schedule['interval']; startDate: string; endAfter: string; autoSend: boolean;
}

function initial(src: Invoice | Schedule | null, defaults: { daysUntilDue: number; memo: string; footer: string }): Form {
  const s = src as (Partial<Invoice> & Partial<Schedule>) | null;
  return {
    clientId: s?.clientId ?? '', currency: s?.currency ?? 'USD', lines: s?.lines?.length ? s.lines.map(toLineForm) : [blankLine()],
    discountType: s?.discount?.type ?? '', discountValue: s?.discount ? String(s.discount.value) : '', taxRate: s?.taxRatePercent ? String(s.taxRatePercent) : '', taxLabel: s?.taxLabel ?? '',
    daysUntilDue: String(s?.daysUntilDue ?? defaults.daysUntilDue), memo: s?.memo ?? defaults.memo, footer: s?.footer ?? defaults.footer,
    fields: s?.customFields ?? [], internalNote: s?.internalNote ?? '', card: s?.paymentMethods?.card ?? true, bankTransfer: s?.paymentMethods?.bankTransfer ?? false,
    name: s?.name ?? '', interval: s?.interval ?? 'month', startDate: s?.startDate ? s.startDate.slice(0, 10) : today(), endAfter: s?.endAfterCount ? String(s.endAfterCount) : '', autoSend: s?.autoSend ?? true,
  };
}

function toInput(f: Form): InvoiceInput {
  return {
    clientId: f.clientId, currency: f.currency,
    lines: f.lines.filter(l => l.description.trim() || Number(l.unitAmount)).map(l => ({
      itemId: l.itemId, description: l.description.trim(), details: l.details.trim(), quantity: Number(l.quantity) || 0, unitAmount: Number(l.unitAmount) || 0,
      discountPercent: Number(l.discountPercent) || 0, taxable: l.taxable, unitLabel: l.unitLabel,
    })),
    discount: f.discountType && Number(f.discountValue) > 0 ? { type: f.discountType, value: Number(f.discountValue) } : null,
    taxRatePercent: Number(f.taxRate) || 0, taxLabel: f.taxLabel.trim(), daysUntilDue: Number(f.daysUntilDue) || 0,
    memo: f.memo, footer: f.footer, customFields: f.fields.filter(x => x.name.trim() && x.value.trim()), internalNote: f.internalNote,
    paymentMethods: { card: f.card, bankTransfer: f.currency === 'PKR' && f.bankTransfer },
  };
}

/**
 * The invoice editor (Stripe-style): who, what, discount and tax, how they can pay, and the texts — with a live preview
 * beside it. Used for draft invoices and for recurring schedules (`mode="schedule"`).
 */
export function InvoiceEditor({ mode, source, onClose, onSaved }: {
  mode: 'invoice' | 'schedule'; source: Invoice | Schedule | null; onClose: () => void; onSaved: (saved: Invoice | Schedule) => void;
}) {
  const toast = useStableToast();
  const [clients, setClients] = useState<InvoiceClient[] | null>(null);
  const [services, setServices] = useState<SavedService[]>([]);
  const [defaults, setDefaults] = useState<{ daysUntilDue: number; memo: string; footer: string } | null>(source ? { daysUntilDue: 14, memo: '', footer: '' } : null);
  const [f, setF] = useState<Form>(() => initial(source, { daysUntilDue: 14, memo: '', footer: '' }));
  const [totals, setTotals] = useState<Totals | null>(null);
  const [totalsError, setTotalsError] = useState('');
  const [busy, setBusy] = useState(false);
  const [addingClient, setAddingClient] = useState(false);
  const [suggested, setSuggested] = useState<string>('');

  useEffect(() => {
    adminInvoicesApi.clients().then(setClients).catch(e => { setClients([]); toast.error(errMsg(e, 'Could not load clients. Close and open the editor again.')); });
    adminInvoicesApi.services().then(setServices).catch(e => { setServices([]); toast.error(errMsg(e, 'Could not load saved services.')); });
    if (!source) {
      adminInvoicesApi.settings().then(s => {
        const d = { daysUntilDue: s.daysUntilDue, memo: s.defaultMemo, footer: s.defaultFooter };
        setDefaults(d);
        setF(x => ({ ...x, daysUntilDue: String(d.daysUntilDue), memo: x.memo || d.memo, footer: x.footer || d.footer }));
      }).catch(() => setDefaults({ daysUntilDue: 14, memo: '', footer: '' }));
    }
  }, [source, toast]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(x => ({ ...x, [k]: v }));
  const setLine = (i: number, patch: Partial<LineForm>) => setF(x => ({ ...x, lines: x.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));
  const input = useMemo(() => toInput(f), [f]);
  const client = clients?.find(c => c._id === f.clientId) ?? null;

  // Live totals from the server (the same arithmetic the invoice will use).
  const previewKey = JSON.stringify([input.currency, input.lines, input.discount, input.taxRatePercent]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      adminInvoicesApi.preview(input)
        .then(r => { if (live) { setTotals(r); setTotalsError(''); } })
        .catch(e => { if (live) setTotalsError(errMsg(e, 'Check the lines.')); });
    }, 300);
    return () => { live = false; clearTimeout(t); };
    // previewKey carries everything the totals depend on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey]);

  const chooseClient = (id: string, list: InvoiceClient[] | null = clients) => {
    const c = list?.find(x => x._id === id);
    setF(x => ({ ...x, clientId: id, ...(c && !source ? { currency: c.currency, bankTransfer: c.currency === 'PKR' } : {}) }));
    setSuggested('');
    if (!id) return;
    adminInvoicesApi.suggestTax(id).then(r => {
      if (r.ratePercent > 0) {
        setSuggested(`${r.label || 'Tax'} ${r.ratePercent}%`);
        setF(x => (x.taxRate ? x : { ...x, taxRate: String(r.ratePercent), taxLabel: r.label || 'Tax' }));
      }
    }).catch(() => undefined);
  };

  const addService = (id: string) => {
    const s = services.find(x => x._id === id);
    if (!s) return;
    const price = f.currency === 'PKR' ? s.pricePKR : s.priceUSD;
    const line: LineForm = { itemId: s._id, description: s.name, details: s.description, quantity: '1', unitAmount: price != null ? String(price) : '', discountPercent: '', taxable: s.taxable, unitLabel: s.unitLabel };
    setF(x => ({ ...x, lines: [...x.lines.filter(l => l.description.trim() || l.unitAmount), line] }));
    // Saved without a price in this invoice's currency: added all the same, the price is left for you to type.
    if (price == null) toast.info(`${s.name} has no ${f.currency} price saved. Enter the price on the line.`);
  };

  const save = async () => {
    setBusy(true);
    try {
      let saved: Invoice | Schedule;
      if (mode === 'schedule') {
        const body: ScheduleInput = { ...input, internalNote: undefined, name: f.name.trim(), interval: f.interval, startDate: source ? undefined : new Date(`${f.startDate}T09:00:00+05:00`).toISOString(), endAfterCount: f.endAfter ? Number(f.endAfter) : null, autoSend: f.autoSend };
        saved = source ? await adminInvoicesApi.updateSchedule(source._id, body) : await adminInvoicesApi.createSchedule(body);
        toast.success(source ? 'Recurring invoice saved.' : 'Recurring invoice set up.');
      } else {
        saved = source ? await adminInvoicesApi.update(source._id, input) : await adminInvoicesApi.create(input);
        toast.success('Draft saved.');
      }
      onSaved(saved);
    } catch (e) { toast.error(errMsg(e, 'Could not save.')); } finally { setBusy(false); }
  };

  const priceIn = (s: SavedService) => (f.currency === 'PKR' ? s.pricePKR : s.priceUSD);
  const canSave = !!f.clientId && input.lines!.length > 0 && !totalsError && (mode === 'invoice' || !!f.startDate);
  const title = mode === 'schedule' ? (source ? 'Edit recurring invoice' : 'New recurring invoice') : (source ? 'Edit draft invoice' : 'New invoice');

  return (
    <Modal title={title} width={1120} onClose={onClose} mobileSheet
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!canSave} onClick={save}>{mode === 'schedule' ? 'Save recurring invoice' : 'Save draft'}</Button></div>}>
      {!defaults ? <div className="h-64 rounded-xl bg-cream animate-pulse" aria-busy="true" /> : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6">
          <div className="flex flex-col gap-5 min-w-0">
            {/* Customer */}
            <section className="flex flex-col gap-3">
              <Heading>Client</Heading>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3 items-end">
                <Select label="Bill to" value={f.clientId} disabled={!clients} onChange={e => chooseClient(e.target.value)}>
                  <option value="">{clients ? 'Choose a client…' : 'Loading clients…'}</option>
                  {(clients ?? []).map(c => <option key={c._id} value={c._id}>{c.company || c.name} · {c.email}{c.kind === 'store' ? ' (store)' : ''}</option>)}
                </Select>
                <Select label="Currency" value={f.currency} onChange={e => set('currency', e.target.value as InvoiceCurrency)}>
                  <option value="USD">USD ($)</option>
                  <option value="PKR">PKR (Rs)</option>
                </Select>
              </div>
              <div><Button size="xs" variant="ghost" onClick={() => setAddingClient(true)}><UserPlus size={12} /> Add a new client</Button></div>
            </section>

            {mode === 'schedule' && (
              <section className="flex flex-col gap-3 border-t border-bone pt-4">
                <Heading>How often</Heading>
                <Input label="Name (for you)" placeholder="e.g. Monthly maintenance retainer" value={f.name} onChange={e => set('name', e.target.value)} />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Select label="Repeats" value={f.interval} onChange={e => set('interval', e.target.value as Schedule['interval'])}>
                    {(Object.keys(INTERVAL_LABELS) as Schedule['interval'][]).map(k => <option key={k} value={k}>{INTERVAL_LABELS[k]}</option>)}
                  </Select>
                  <DateField label="First invoice on" value={f.startDate} min={today()} disabled={!!source} onValueChange={v => set('startDate', v)} />
                  <Input label="Stop after (invoices)" inputMode="numeric" placeholder="Never" value={f.endAfter} onChange={e => set('endAfter', e.target.value.replace(/\D/g, ''))} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-charcoal">Email each invoice to the client automatically</span>
                  <Toggle checked={f.autoSend} onChange={v => set('autoSend', v)} ariaLabel="Email each invoice automatically" />
                </div>
              </section>
            )}

            {/* Items */}
            <section className="flex flex-col gap-3 border-t border-bone pt-4">
              <Heading>Items</Heading>
              {f.lines.map((l, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-lg border border-bone p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-start">
                    <Input aria-label={`Description, item ${i + 1}`} placeholder="Description, e.g. Custom theme design" value={l.description} onChange={e => setLine(i, { description: e.target.value })} />
                    <button type="button" aria-label={`Remove item ${i + 1}`} onClick={() => setF(x => ({ ...x, lines: x.lines.length > 1 ? x.lines.filter((_, j) => j !== i) : [blankLine()] }))}
                      className="hidden sm:block mt-2 bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                  <Textarea aria-label={`Details, item ${i + 1}`} rows={1} placeholder="Details (optional)" value={l.details} onChange={e => setLine(i, { details: e.target.value })} />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <Input label="Qty" inputMode="decimal" value={l.quantity} onChange={e => setLine(i, { quantity: digits(e.target.value) })} />
                    <Input label="Unit price" inputMode="decimal" leftAddon={f.currency === 'PKR' ? 'Rs' : '$'} value={l.unitAmount} onChange={e => setLine(i, { unitAmount: digits(e.target.value) })} />
                    <Input label="Discount %" inputMode="decimal" placeholder="0" value={l.discountPercent} onChange={e => setLine(i, { discountPercent: digits(e.target.value) })} />
                    <label className="flex items-center gap-2 text-[12.5px] text-charcoal mb-[14px]">
                      <input type="checkbox" className="accent-brand-orange" checked={l.taxable} onChange={e => setLine(i, { taxable: e.target.checked })} /> Taxable
                    </label>
                  </div>
                  <div className="flex justify-between items-center sm:hidden">
                    <span className="text-[12px] text-slate">{totals?.lines[i] ? money(totals.lines[i].amount ?? 0, f.currency) : ''}</span>
                    <Button size="xs" variant="ghost" onClick={() => setF(x => ({ ...x, lines: x.lines.length > 1 ? x.lines.filter((_, j) => j !== i) : [blankLine()] }))}><Trash2 size={12} /> Remove</Button>
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap items-end gap-3">
                <Button size="xs" variant="ghost" onClick={() => set('lines', [...f.lines, blankLine()])}><Plus size={12} /> Add an item</Button>
                {services.length > 0 && (
                  <div className="w-72">
                    <Select aria-label="Add a saved service" value="" searchable searchPlaceholder="Search saved services" onChange={e => addService(e.target.value)}>
                      <option value="">Add a saved service…</option>
                      {services.map(s => { const p = priceIn(s); return <option key={s._id} value={s._id}>{s.name} · {p != null ? money(p, f.currency) : `no ${f.currency} price`}</option>; })}
                    </Select>
                  </div>
                )}
              </div>
            </section>

            {/* Discount and tax */}
            <section className="flex flex-col gap-3 border-t border-bone pt-4">
              <Heading>Discount and tax</Heading>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                <Select label="Invoice discount" value={f.discountType} onChange={e => set('discountType', e.target.value as Form['discountType'])}>
                  <option value="">None</option>
                  <option value="percent">Percent</option>
                  <option value="amount">Fixed amount</option>
                </Select>
                <Input label={f.discountType === 'amount' ? `Amount (${f.currency})` : 'Percent'} inputMode="decimal" disabled={!f.discountType} value={f.discountValue} onChange={e => set('discountValue', digits(e.target.value))} />
                <Input label="Tax rate %" inputMode="decimal" placeholder="0" value={f.taxRate} onChange={e => set('taxRate', digits(e.target.value))} />
                <Input label="Tax name" placeholder="e.g. Sales Tax" value={f.taxLabel} onChange={e => set('taxLabel', e.target.value)} />
              </div>
              {suggested && <p className="text-[12px] text-slate -mt-1">Suggested for this client: {suggested} (from Platform tax settings).</p>}
            </section>

            {/* Payment */}
            <section className="flex flex-col gap-3 border-t border-bone pt-4">
              <Heading>Payment</Heading>
              <div className="w-48"><Input label="Days until due" inputMode="numeric" value={f.daysUntilDue} onChange={e => set('daysUntilDue', e.target.value.replace(/\D/g, ''))} /></div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12.5px] text-charcoal">Card (online, by Stripe)</span>
                <Toggle checked={f.card} onChange={v => set('card', v)} ariaLabel="Allow card payment" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12.5px] text-charcoal">Bank transfer with receipt upload {f.currency !== 'PKR' && <span className="text-slate">(PKR invoices only)</span>}</span>
                <Toggle checked={f.currency === 'PKR' && f.bankTransfer} disabled={f.currency !== 'PKR'} onChange={v => set('bankTransfer', v)} ariaLabel="Allow bank transfer" />
              </div>
            </section>

            {/* Texts */}
            <section className="flex flex-col gap-3 border-t border-bone pt-4">
              <Heading>Notes</Heading>
              <Textarea label="Memo (shown above the items)" rows={2} value={f.memo} onChange={e => set('memo', e.target.value)} />
              <Textarea label="Footer (shown at the bottom)" rows={2} value={f.footer} onChange={e => set('footer', e.target.value)} />
              <div className="flex flex-col gap-2">
                <p className="text-[12px] font-medium text-charcoal">Custom fields (e.g. PO number)</p>
                {f.fields.map((x, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                    <Input aria-label={`Field name ${i + 1}`} placeholder="Name" value={x.name} onChange={e => set('fields', f.fields.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} />
                    <Input aria-label={`Field value ${i + 1}`} placeholder="Value" value={x.value} onChange={e => set('fields', f.fields.map((y, j) => (j === i ? { ...y, value: e.target.value } : y)))} />
                    <button type="button" aria-label={`Remove field ${i + 1}`} onClick={() => set('fields', f.fields.filter((_, j) => j !== i))} className="bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                ))}
                {f.fields.length < 4 && <div><Button size="xs" variant="ghost" onClick={() => set('fields', [...f.fields, { name: '', value: '' }])}><Plus size={12} /> Add a field</Button></div>}
              </div>
              {mode === 'invoice' && <Textarea label="Internal note (only your team sees it)" rows={2} value={f.internalNote} onChange={e => set('internalNote', e.target.value)} />}
            </section>
          </div>

          {/* Live preview */}
          <aside className="lg:sticky lg:top-0 self-start rounded-xl border border-bone bg-white p-5 flex flex-col gap-3" aria-label="Invoice preview">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[18px] font-bold text-charcoal">Invoice</p>
              <p className="text-[11px] text-slate text-right">{mode === 'schedule' ? INTERVAL_LABELS[f.interval] : 'Draft'}</p>
            </div>
            <div className="text-[12px]">
              <p className="text-slate">Bill to</p>
              <p className="font-semibold text-charcoal">{client ? client.company || client.name : 'No client chosen'}</p>
              {client && <p className="text-slate">{client.email}</p>}
            </div>
            <p className="text-[20px] font-bold text-charcoal">{totals ? money(totals.total, f.currency) : '—'}</p>
            <p className="text-[12px] text-slate -mt-2">Due {Number(f.daysUntilDue) ? `${f.daysUntilDue} days after it is sent` : 'when it is sent'}</p>
            {f.memo.trim() && <p className="text-[12px] text-slate whitespace-pre-line">{f.memo}</p>}
            <div className="border-t border-bone pt-3 flex flex-col gap-2">
              {(totals?.lines ?? []).map((l, i) => (
                <div key={i} className="flex justify-between gap-3 text-[12px]">
                  <div className="min-w-0">
                    <p className="text-charcoal font-medium truncate">{l.description || 'Untitled item'}</p>
                    <p className="text-slate">{l.quantity} × {money(l.unitAmount, f.currency)}{l.discountPercent ? ` · ${l.discountPercent}% off` : ''}</p>
                  </div>
                  <span className="tabular-nums text-charcoal">{money(l.amount ?? 0, f.currency)}</span>
                </div>
              ))}
              {totals && totals.lines.length === 0 && <p className="text-[12px] text-slate">Add an item to see the total.</p>}
            </div>
            {totals && (
              <div className="border-t border-bone pt-3 flex flex-col gap-1 text-[12px]">
                <div className="flex justify-between"><span className="text-slate">Subtotal</span><span className="tabular-nums">{money(totals.subtotal, f.currency)}</span></div>
                {totals.discountAmount > 0 && <div className="flex justify-between"><span className="text-slate">Discount</span><span className="tabular-nums">-{money(totals.discountAmount, f.currency)}</span></div>}
                {totals.taxAmount > 0 && <div className="flex justify-between"><span className="text-slate">{f.taxLabel || 'Tax'} ({f.taxRate}%)</span><span className="tabular-nums">{money(totals.taxAmount, f.currency)}</span></div>}
                <div className="flex justify-between font-semibold text-charcoal text-[13px] pt-1"><span>Amount due</span><span className="tabular-nums">{money(totals.total, f.currency)}</span></div>
              </div>
            )}
            {totalsError && <p role="alert" className="text-[12px] text-error">{totalsError}</p>}
            {f.footer.trim() && <p className="text-[11px] text-slate whitespace-pre-line border-t border-bone pt-3">{f.footer}</p>}
          </aside>
        </div>
      )}
      {addingClient && <ClientModal client={null} onClose={() => setAddingClient(false)} onSaved={c => {
        setAddingClient(false);
        const list = [c, ...(clients ?? []).filter(x => x._id !== c._id)];
        setClients(list);
        chooseClient(c._id, list);
      }} />}
    </Modal>
  );
}
