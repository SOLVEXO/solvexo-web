import { useEffect, useState } from 'react';
import { Plus, Store, Users } from 'lucide-react';
import { Badge, Button, Input, Modal, SearchInput, Select, Table, Textarea, type TableColumn } from '@/components/comman/ui';
import { adminInvoicesApi, type InvoiceClient, type InvoiceCurrency, type StoreHit } from '@/api/services/customInvoices';
import { Footer } from './invoices.parts';
import { errMsg, loadErrorState, useLoad, useStableToast } from './invoices.utils';

// ── Add / edit a client ───────────────────────────────────────────────────────

/** A Solvexo store (name and email come from the store) or an outside client. */
export function ClientModal({ client, onClose, onSaved }: { client: InvoiceClient | null; onClose: () => void; onSaved: (c: InvoiceClient) => void }) {
  const toast = useStableToast();
  const [kind, setKind] = useState<'store' | 'external'>(client?.kind ?? 'store');
  const [f, setF] = useState({
    name: client?.name ?? '', company: client?.company ?? '', email: client?.email ?? '', cc: (client?.cc ?? []).join(', '), phone: client?.phone ?? '',
    address: (client?.address ?? []).join('\n'), country: client?.country ?? '', taxId: client?.taxId ?? '', currency: (client?.currency ?? 'USD') as InvoiceCurrency, notes: client?.notes ?? '',
  });
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<StoreHit[] | null>(null);
  const [store, setStore] = useState<StoreHit | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF(x => ({ ...x, [k]: v }));

  useEffect(() => {
    if (client || kind !== 'store' || q.trim().length < 2) return;
    let live = true;
    const t = setTimeout(() => { adminInvoicesApi.searchStores(q.trim()).then(r => { if (live) setHits(r); }).catch(() => { if (live) setHits([]); }); }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [q, kind, client]);

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...f, cc: f.cc, address: f.address };
      const saved = client
        ? await adminInvoicesApi.updateClient(client._id, body)
        : kind === 'store'
          ? await adminInvoicesApi.createClient({ kind: 'store', storeId: store!.storeId, ...(f.email ? { email: f.email } : {}), ...(f.cc ? { cc: f.cc } : {}), ...(f.taxId ? { taxId: f.taxId } : {}) })
          : await adminInvoicesApi.createClient({ kind: 'external', ...body });
      toast.success(client ? 'Client saved.' : 'Client added.');
      onSaved(saved);
    } catch (e) { toast.error(errMsg(e, 'Could not save the client.')); } finally { setBusy(false); }
  };
  const isStoreNew = !client && kind === 'store';
  const canSave = isStoreNew ? !!store : !!f.name.trim() && !!f.email.trim();

  return (
    <Modal title={client ? 'Edit client' : 'Add a client'} width={560} onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label={client ? 'Save' : 'Add client'} onSave={save} disabled={!canSave} />}>
      <div className="flex flex-col gap-3">
        {!client && (
          <Select label="Who is it?" value={kind} onChange={e => setKind(e.target.value as 'store' | 'external')}>
            <option value="store">A Solvexo store (seller)</option>
            <option value="external">An outside client</option>
          </Select>
        )}
        {isStoreNew ? (
          <>
            <SearchInput value={q} onChange={v => { setQ(v); setStore(null); }} placeholder="Search stores by name" aria-label="Search stores" />
            {hits && !store && (
              <div className="flex flex-col rounded-lg border border-bone max-h-56 overflow-y-auto">
                {hits.length === 0 && <p className="px-3 py-2 text-[12.5px] text-slate">No store matches.</p>}
                {hits.map(h => (
                  <button key={h.storeId} type="button" onClick={() => { setStore(h); set('email', ''); }}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-left bg-transparent border-0 border-b border-fog last:border-b-0 hover:bg-cream cursor-pointer">
                    <span className="text-[12.5px] text-charcoal">{h.name} <span className="text-slate">· {h.email || 'no email'}{h.country ? ` · ${h.country}` : ''}</span></span>
                    {h.clientId && <Badge size="sm" color="gray">Already a client</Badge>}
                  </button>
                ))}
              </div>
            )}
            {store && (
              <div className="flex flex-col gap-3">
                <p className="text-[12.5px] text-charcoal rounded-lg bg-cream border border-bone px-3 py-2"><Store size={13} className="inline -mt-0.5 mr-1.5 text-slate" />{store.name} · invoices go to {store.email || 'the seller’s email'}.</p>
                <Input label="Send invoices to a different email (optional)" type="email" value={f.email} onChange={e => set('email', e.target.value)} />
                <Input label="CC (optional, comma separated)" value={f.cc} onChange={e => set('cc', e.target.value)} />
                <Input label="Tax ID / NTN (optional)" value={f.taxId} onChange={e => set('taxId', e.target.value)} />
              </div>
            )}
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Contact name" value={f.name} onChange={e => set('name', e.target.value)} />
              <Input label="Company (optional)" value={f.company} onChange={e => set('company', e.target.value)} />
              <Input label="Email" type="email" value={f.email} onChange={e => set('email', e.target.value)} />
              <Input label="CC (optional, comma separated)" value={f.cc} onChange={e => set('cc', e.target.value)} />
              <Input label="Phone (optional)" value={f.phone} onChange={e => set('phone', e.target.value)} />
              <Input label="Tax ID / NTN (optional)" value={f.taxId} onChange={e => set('taxId', e.target.value)} />
              <Input label="Country code" placeholder="e.g. PK" maxLength={2} value={f.country} onChange={e => set('country', e.target.value.toUpperCase())} />
              <Select label="Usual currency" value={f.currency} onChange={e => set('currency', e.target.value)}>
                <option value="USD">USD ($)</option>
                <option value="PKR">PKR (Rs)</option>
              </Select>
            </div>
            <Textarea label="Billing address (optional)" rows={3} value={f.address} onChange={e => set('address', e.target.value)} />
            <Textarea label="Notes (only your team sees them)" rows={2} value={f.notes} onChange={e => set('notes', e.target.value)} />
          </>
        )}
      </div>
    </Modal>
  );
}

// ── Clients tab ───────────────────────────────────────────────────────────────

export function ClientsTab({ onOpenInvoices }: { onOpenInvoices: (clientId: string) => void }) {
  const toast = useStableToast();
  const [q, setQ] = useState('');
  const [rows, reload, failed] = useLoad<InvoiceClient[]>(() => adminInvoicesApi.clients(q.trim() || undefined), [q], 'Could not load clients.');
  const [editing, setEditing] = useState<InvoiceClient | 'new' | null>(null);
  const [archiving, setArchiving] = useState<string | null>(null);
  const archive = async (c: InvoiceClient) => {
    setArchiving(c._id);
    try { await adminInvoicesApi.archiveClient(c._id); toast.success('Client archived. Their invoices stay.'); reload(); }
    catch (e) { toast.error(errMsg(e, 'Could not archive the client.')); } finally { setArchiving(null); }
  };
  const columns: TableColumn<InvoiceClient>[] = [
    { key: 'name', header: 'Client', render: c => <div><p className="font-medium text-charcoal">{c.company || c.name}</p><p className="text-[11.5px] text-slate">{[c.company ? c.name : '', c.email].filter(Boolean).join(' · ')}</p></div> },
    { key: 'kind', header: 'Type', render: c => (c.kind === 'store' ? <Badge size="sm" color="orange">Solvexo store</Badge> : <Badge size="sm" color="gray">Outside client</Badge>) },
    { key: 'country', header: 'Country', render: c => c.country || '—' },
    { key: 'currency', header: 'Currency', render: c => c.currency },
    { key: 'actions', header: '', align: 'right', render: c => (
      <div className="flex justify-end gap-1">
        <Button size="xs" variant="ghost" onClick={() => onOpenInvoices(c._id)}>Invoices</Button>
        <Button size="xs" variant="ghost" onClick={() => setEditing(c)}>Edit</Button>
        <Button size="xs" variant="ghost" loading={archiving === c._id} onClick={() => archive(c)}>Archive</Button>
      </div>
    ) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SearchInput className="w-full sm:w-72" value={q} onChange={setQ} placeholder="Search clients" aria-label="Search clients" />
        <Button onClick={() => setEditing('new')}><Plus size={14} /> Add a client</Button>
      </div>
      <Table columns={columns} data={rows ?? []} keyExtractor={c => c._id} loading={!rows && !failed}
        emptyState={failed ? loadErrorState(reload) : { icon: <Users size={28} className="text-slate/50" />, title: q ? 'No client matches' : 'No clients yet', description: 'Add a Solvexo store or an outside business you invoice for extra services.' }} />
      {editing && <ClientModal client={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}
