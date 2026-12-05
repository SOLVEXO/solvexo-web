import { useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { Badge, Button, Input, Modal, Table, Textarea, type TableColumn } from '@/components/comman/ui';
import { adminInvoicesApi, money, type SavedService } from '@/api/services/customInvoices';
import { Footer } from './invoices.parts';
import { digits, errMsg, loadErrorState, useLoad, useStableToast } from './invoices.utils';

function ServiceModal({ service, onClose, onSaved }: { service: SavedService | null; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [f, setF] = useState({
    name: service?.name ?? '', description: service?.description ?? '', priceUSD: service?.priceUSD != null ? String(service.priceUSD) : '',
    pricePKR: service?.pricePKR != null ? String(service.pricePKR) : '', unitLabel: service?.unitLabel ?? '', taxable: service?.taxable ?? true,
  });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const body = { name: f.name.trim(), description: f.description.trim(), unitLabel: f.unitLabel.trim(), taxable: f.taxable, priceUSD: f.priceUSD ? Number(f.priceUSD) : null, pricePKR: f.pricePKR ? Number(f.pricePKR) : null };
      if (service) await adminInvoicesApi.updateService(service._id, body); else await adminInvoicesApi.createService(body);
      toast.success('Service saved.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not save the service.')); } finally { setBusy(false); }
  };
  return (
    <Modal title={service ? 'Edit service' : 'Add a service'} width={520} onClose={onClose} mobileSheet
      footer={<Footer onClose={onClose} busy={busy} label="Save" onSave={save} disabled={!f.name.trim() || (!f.priceUSD && !f.pricePKR)} />}>
      <div className="flex flex-col gap-3">
        <Input label="Name" placeholder="e.g. Custom theme design" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <Textarea label="Description (printed under the name)" rows={2} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input label="Price in USD" inputMode="decimal" leftAddon="$" value={f.priceUSD} onChange={e => setF({ ...f, priceUSD: digits(e.target.value) })} />
          <Input label="Price in PKR" inputMode="numeric" leftAddon="Rs" value={f.pricePKR} onChange={e => setF({ ...f, pricePKR: e.target.value.replace(/\D/g, '') })} />
          <Input label="Unit (optional)" placeholder="e.g. hour" value={f.unitLabel} onChange={e => setF({ ...f, unitLabel: e.target.value })} />
        </div>
        <label className="flex items-center gap-2 text-[12.5px] text-charcoal">
          <input type="checkbox" className="accent-brand-orange" checked={f.taxable} onChange={e => setF({ ...f, taxable: e.target.checked })} /> Tax applies to this service
        </label>
        <p className="text-[12px] text-slate">Fill in the price for each currency you invoice it in.</p>
      </div>
    </Modal>
  );
}

/** Saved services: the extras Solvexo sells (setup, design, migration…), to add to an invoice in one click. */
export function ServicesTab() {
  const toast = useStableToast();
  const [rows, reload, failed] = useLoad<SavedService[]>(() => adminInvoicesApi.services(), [], 'Could not load services.');
  const [editing, setEditing] = useState<SavedService | 'new' | null>(null);
  const [archiving, setArchiving] = useState<string | null>(null);
  const archive = async (s: SavedService) => {
    setArchiving(s._id);
    try { await adminInvoicesApi.archiveService(s._id); toast.success('Service archived.'); reload(); }
    catch (e) { toast.error(errMsg(e, 'Could not archive the service.')); } finally { setArchiving(null); }
  };
  const columns: TableColumn<SavedService>[] = [
    { key: 'name', header: 'Service', render: s => <div><p className="font-medium text-charcoal">{s.name}</p>{s.description && <p className="text-[11.5px] text-slate line-clamp-1">{s.description}</p>}</div> },
    { key: 'usd', header: 'USD', align: 'right', render: s => (s.priceUSD != null ? <span className="tabular-nums">{money(s.priceUSD, 'USD')}</span> : <span className="text-slate">—</span>) },
    { key: 'pkr', header: 'PKR', align: 'right', render: s => (s.pricePKR != null ? <span className="tabular-nums">{money(s.pricePKR, 'PKR')}</span> : <span className="text-slate">—</span>) },
    { key: 'unit', header: 'Unit', render: s => s.unitLabel || '—' },
    { key: 'tax', header: 'Tax', render: s => (s.taxable ? <Badge size="sm" color="gray">Taxable</Badge> : <Badge size="sm" color="gray">No tax</Badge>) },
    { key: 'actions', header: '', align: 'right', render: s => (
      <div className="flex justify-end gap-1">
        <Button size="xs" variant="ghost" onClick={() => setEditing(s)}>Edit</Button>
        <Button size="xs" variant="ghost" loading={archiving === s._id} onClick={() => archive(s)}>Archive</Button>
      </div>
    ) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div><Button onClick={() => setEditing('new')}><Plus size={14} /> Add a service</Button></div>
      <Table columns={columns} data={rows ?? []} keyExtractor={s => s._id} loading={!rows && !failed}
        emptyState={failed ? loadErrorState(reload) : { icon: <Package size={28} className="text-slate/50" />, title: 'No saved services', description: 'Save the services you sell (setup, design, migration…) with a USD and PKR price to add them to invoices in one click.' }} />
      {editing && <ServiceModal service={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}
