import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Sparkles, Store as StoreIcon } from 'lucide-react';
import { Button, Input, Modal, Select, Table, type TableColumn } from '@/components/comman/ui';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { formatDate } from '@/components/comman/analytics/format';
import { useToast } from '@/contexts/ToastContext';
import { apiCreateDemoStore, apiListDemoStores, type DemoStoreCreated, type DemoStoreRow, type DemoStoresList } from '@/api/services/admin/adminDemoStores';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Ready-made example stores (a skin & aesthetic clinic first): one click builds a complete, public store — theme,
 * pages, blog, bookable services with hours and staff, reviews, products, a members' plan — owned by the seller
 * account whose e-mail is given, so sales can show a prospect their industry on Solvexo, and the owner can log in
 * and edit it like any store.
 */
export function DemoStoresTab() {
  const toast = useToast();
  const [data, setData] = useState<DemoStoresList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => { setLoading(true); setNonce(n => n + 1); }, []);

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState<DemoStoreCreated | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiListDemoStores()
      .then(res => { if (!cancelled) { setData(res); setError(''); if (!kind && res.kinds[0]) setKind(res.kinds[0].key); } })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load demo stores.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // `kind` is only seeded once, from the first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  async function create() {
    const trimmed = email.trim();
    if (!kind) { setFormError('Choose which demo store to build.'); return; }
    if (!EMAIL_RE.test(trimmed)) { setFormError('Give the e-mail of the seller account that will own it.'); return; }
    setBusy(true); setFormError('');
    try {
      const res = await apiCreateDemoStore(kind, trimmed);
      setCreated(res); setOpen(false); setEmail('');
      toast.success(`"${res.name}" is live at ${res.storefrontUrl}`);
      reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not build the demo store.');
    } finally { setBusy(false); }
  }

  const selectedKind = data?.kinds.find(k => k.key === kind) ?? null;
  const kindName = (key: string) => data?.kinds.find(k => k.key === key)?.name ?? key;

  const columns: TableColumn<DemoStoreRow>[] = [
    { key: 'name', header: 'Store', render: (r) => (<span className="text-[12.5px] font-semibold text-charcoal">{r.name}<br /><span className="font-normal text-slate">{kindName(r.kind)}</span></span>) },
    { key: 'sellerEmail', header: 'Owner', render: (r) => <span className="text-[12.5px] text-charcoal">{r.sellerEmail ?? '—'}</span> },
    { key: 'createdAt', header: 'Built', render: (r) => <span className="text-[12px] text-slate">{formatDate(r.createdAt)}</span> },
    {
      key: 'storefrontUrl', header: 'Storefront',
      render: (r) => (
        <a href={r.storefrontUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-charcoal underline-offset-2 hover:underline">
          {r.slug} <ExternalLink size={12} aria-hidden />
        </a>
      ),
    },
  ];

  return (
    <div className="px-4 sm:px-7 pt-6 pb-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Sparkles size={16} className="text-slate" aria-hidden />
        <h2 className="text-[14px] font-semibold text-charcoal">Demo stores <span className="font-normal text-slate">(complete example stores to show an industry)</span></h2>
        <Button size="sm" icon={<Sparkles size={13} />} onClick={() => { setFormError(''); setOpen(true); }} className="ml-auto" disabled={!data?.kinds.length}>Build a demo store</Button>
      </div>

      <div className="mb-4 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
        {(data?.kinds ?? []).map(k => (
          <div key={k.key} className="rounded-[10px] border border-bone bg-white px-4 py-3">
            <p className="text-[12.5px] font-semibold text-charcoal">{k.name}</p>
            <p className="mt-0.5 text-[11.5px] leading-[1.5] text-slate">{k.description}</p>
            <p className="mt-1.5 text-[11px] text-slate">Built as “{k.storeName}”</p>
          </div>
        ))}
      </div>

      {created && (
        <div role="status" className="mb-4 rounded-[10px] border border-bone bg-white px-4 py-3">
          <p className="text-[13px] font-semibold text-charcoal">“{created.name}” is ready.</p>
          <p className="mt-0.5 text-[12px] leading-[1.6] text-slate">
            {created.counts.pages + 1} pages, {created.counts.posts} journal posts, {created.counts.services} bookable treatments with {created.counts.packages} courses, {created.counts.providers} doctors, {created.counts.reviews} reviews, {created.counts.products} products and {created.counts.plans} members' plan.
            {created.sellerCreated ? ` A seller account was created for ${created.sellerEmail}; they sign in with the e-mail code.` : ` Owned by the existing account ${created.sellerEmail}.`}
          </p>
          <a href={created.storefrontUrl} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-charcoal underline-offset-2 hover:underline">
            Open the storefront <ExternalLink size={12} aria-hidden />
          </a>
        </div>
      )}

      {error ? (
        <AnalyticsErrorState message={error} onRetry={reload} />
      ) : (
        <div className="overflow-hidden rounded-[10px] border border-bone bg-white">
          <Table
            columns={columns}
            data={data?.stores ?? []}
            keyExtractor={(r) => r.id}
            loading={loading}
            emptyState={{ icon: <StoreIcon size={26} className="text-slate/50" />, title: 'No demo stores yet', description: 'Build one to get a complete example store you can open and show in minutes.' }}
          />
        </div>
      )}

      {open && (
        <Modal
          mobileSheet title="Build a demo store" onClose={() => { if (!busy) setOpen(false); }}
          footer={<><Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button><Button loading={busy} onClick={create}>Build it</Button></>}
        >
          <div className="flex flex-col gap-3">
            <Select label="Demo store" value={kind} onValueChange={setKind} options={(data?.kinds ?? []).map(k => ({ value: k.key, label: k.name }))} />
            {selectedKind && <p className="text-[12px] leading-[1.6] text-slate">{selectedKind.description} It is built as “{selectedKind.storeName}” with sample photos, prices and reviews.</p>}
            <Input label="Owner's e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="who@example.com" autoComplete="off" />
            <p className="text-[12px] leading-[1.6] text-slate">The store belongs to this seller account. If there is none, one is created and they sign in with the e-mail code. Building takes a few seconds.</p>
            {formError && <p role="alert" className="text-[12px] text-error">{formError}</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
