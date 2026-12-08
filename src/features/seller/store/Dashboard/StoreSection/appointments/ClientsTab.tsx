import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiGetClient, apiListClients, apiSaveClientNote, type ClientRow } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card, Input, StatusBadge, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { money } from './money';

import { AnswerValue } from './AnswerValue';

function ClientModal({ storeId, clientKey, currency, onClose, onSaved }: { storeId: string; clientKey: string; currency: string; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const loaded = useKeyedLoad(() => apiGetClient(storeId, clientKey), `client:${clientKey}`);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const c = loaded.data;
  const text = note ?? c?.note ?? '';

  async function save() {
    setBusy(true); setErr('');
    try { await apiSaveClientNote(storeId, clientKey, text); toast.success('Note saved'); onSaved(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={c?.name || 'Client'} onClose={onClose} width={600}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Close</Button><Button size="sm" loading={busy} disabled={!c} onClick={() => void save()}>Save note</Button></>}>
      {loaded.error ? <p role="alert" className="m-0 text-[13px] text-error">{loaded.error} <button className="underline" onClick={loaded.retry}>Retry</button></p> : !c ? <p className="m-0 text-[13px] text-slate">Loading…</p> : (
        <div className="flex flex-col gap-3 text-[13px]">
          <p className="m-0 text-slate">{[c.email, c.phone].filter(Boolean).join(' · ') || 'No contact details'}</p>
          <label className="flex flex-col gap-1 text-[12px]">Private note (only you see this: allergies, preferences, history)
            <textarea value={text} maxLength={2000} rows={4} onChange={(e) => setNote(e.target.value)} className="rounded-lg border border-bone px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-brand-orange/30" />
          </label>
          {err && <p role="alert" className="m-0 text-error">{err}</p>}
          <p className="m-0 font-medium">Visits ({c.bookings.length})</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {c.bookings.map((b) => (
              <li key={b._id} className="rounded-lg border border-bone p-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{b.serviceName} · {b.date} {b.startTime}</span><StatusBadge status={b.status} />
                </div>
                <div className="text-[12px] text-slate">{money(b.price, b.currency || currency)} · paid {money(b.amountPaid, b.currency || currency)}{b.balanceDue > 0 ? ` · owes ${money(b.balanceDue, b.currency || currency)}` : ''}</div>
                {b.answers?.map((a, i) => <div key={i} className="text-[12px] text-slate">{a.label}: <AnswerValue storeId={storeId} bookingId={b._id} answer={a.answer} /></div>)}
                {b.people?.map((p, pi) => p.answers.length > 0 && <div key={`p${pi}`} className="text-[12px] text-slate">Person {pi + 1}: {p.answers.map((a) => `${a.label}: ${a.answer}`).join(' · ')}</div>)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}

/** Everyone who has booked, with their visit history and a private note. */
export function ClientsTab({ storeId, currency }: { storeId: string; currency: string }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const loaded = useKeyedLoad(() => apiListClients(storeId, { q: q.trim() || undefined, page, limit: 20 }), `clients:${storeId}:${q}:${page}`);

  const columns: TableColumn<ClientRow>[] = [
    { key: 'name', header: 'Client', render: (r) => <div><div className="font-medium">{r.name || '—'}</div><div className="text-[12px] text-slate">{r.email || r.phone}</div></div> },
    { key: 'visits', header: 'Visits', render: (r) => r.visits },
    { key: 'upcoming', header: 'Upcoming', render: (r) => r.upcoming },
    { key: 'noShows', header: 'No-shows', render: (r) => r.noShows },
    { key: 'spent', header: 'Paid', render: (r) => money(r.spent, currency) },
    { key: 'last', header: 'Last visit', render: (r) => r.lastVisit ?? '—' },
    { key: 'open', header: 'Details', render: (r) => <Button size="xs" variant="outline" onClick={() => setOpen(r.key)}>{r.hasNote ? 'Open (has note)' : 'Open'}</Button> },
  ];
  const d = loaded.data;

  return (
    <Card className="flex flex-col gap-3 p-4">
      <Input label="Search by name, email or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      {loaded.error ? <p role="alert" className="m-0 text-[13px] text-error">{loaded.error} <button className="underline" onClick={loaded.retry}>Retry</button></p> : !d ? <p className="m-0 text-[13px] text-slate">Loading…</p> : !d.clients.length ? (
        <p className="m-0 text-[13px] text-slate">No clients yet. They appear here after their first booking.</p>
      ) : <Table columns={columns} data={d.clients} keyExtractor={(r) => r.key} />}
      {d && d.total > d.limit && (
        <div className="flex items-center justify-between text-[12px]">
          <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {Math.ceil(d.total / d.limit)}</span>
          <Button size="xs" variant="outline" disabled={page * d.limit >= d.total} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {open && <ClientModal storeId={storeId} currency={currency} clientKey={open} onClose={() => setOpen(null)} onSaved={loaded.retry} />}
    </Card>
  );
}
