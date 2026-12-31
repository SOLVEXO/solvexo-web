import { useState } from 'react';
import { Badge, Button, Input, Select, Table, TabBar } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import type { TableColumn } from '@/components/comman/ui/Table';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useToast } from '@/contexts/ToastContext';
import { can } from '@/hooks/auth/useCan';
import { kybApi, type KybRow } from '@/api/services/kyb';
import { Confirm, ErrorLine } from '@/features/seller/store/Dashboard/StoreSection/pos/posCommon';
import { useApi, usePage } from '@/features/seller/store/Dashboard/StoreSection/pos/posHooks';
import { errText, when } from '@/features/seller/store/Dashboard/StoreSection/pos/posFormat';
import { KYB_BUSINESS, KYB_DOCUMENT, KYB_STATUS } from '@/features/seller/store/Dashboard/StoreSection/pos/kybLabels';
import { KybRetentionPanel } from './KybRetentionPanel';

const PER_PAGE = 20;

/** Review of the business verifications that unlock digital payments at the till. */
export function AdminKyb() {
  usePageTitle('POS payment verification');
  const review = can('kyb.review');
  const settings = can('kyb.settings');
  const [tab, setTab] = useState(review ? 'queue' : 'retention');
  return (
    <div>
      <AdminPageHeader title="POS payment verification" subtitle="Businesses asking to take digital payments at the till" />
      <div className="flex flex-col gap-4 px-4 pb-10 pt-5 sm:px-7">
        {review && settings && <TabBar tabs={[{ id: 'queue', label: 'Applications' }, { id: 'retention', label: 'Document retention' }]} active={tab} onChange={setTab} />}
        {tab === 'queue' && review && <KybQueue />}
        {tab === 'retention' && settings && <KybRetentionPanel />}
      </div>
    </div>
  );
}

function KybQueue() {
  const [status, setStatus] = useState('submitted');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const { page, setPage } = usePage(`${status}|${search}`);
  const q = search.trim();
  const { data, error, loading, reload } = useApi(() => kybApi.list({ status, page, limit: PER_PAGE, ...(q ? { q } : {}) }), `kyb-queue:${status}:${q}:${page}`);

  const columns: TableColumn<KybRow>[] = [
    { key: 's', header: 'Store', render: (r) => <span className="font-semibold">{r.storeName ?? r.storeId}</span> },
    { key: 'n', header: 'Legal name', render: (r) => r.legalBusinessName ?? '-' },
    { key: 't', header: 'Type', render: (r) => (r.businessType ? KYB_BUSINESS[r.businessType] : '-') },
    { key: 'd', header: 'Sent', render: (r) => (r.submittedAt ? when(r.submittedAt) : '-') },
    { key: 'c', header: 'Documents', align: 'right', render: (r) => r.documentCount },
    { key: 'st', header: 'Status', render: (r) => <Badge color={KYB_STATUS[r.status].color}>{KYB_STATUS[r.status].label}</Badge> },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64"><Input label="Find" placeholder="Legal name or store id" value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="w-52"><Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="submitted">Waiting for review</option><option value="verified">Verified</option><option value="rejected">Rejected</option><option value="draft">Not sent yet</option><option value="all">All</option>
        </Select></div>
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<KybRow> columns={columns} data={data?.items ?? []} keyExtractor={(r) => r.storeId} loading={loading} onRowClick={(r) => setOpen(r.storeId)}
          pagination={{ page, total: data?.total ?? 0, perPage: PER_PAGE, onChange: setPage, label: 'applications' }}
          emptyState={{ title: 'Nothing to review' }} />
      )}
      {open && <KybReview storeId={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}

function KybReview({ storeId, onClose, onChanged }: { storeId: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { data, error, reload } = useApi(() => kybApi.detail(storeId), `kyb-detail:${storeId}`);
  const [ask, setAsk] = useState<'approve' | 'reject' | null>(null);
  const [reason, setReason] = useState('');
  const [provider, setProvider] = useState('');
  const [ref, setRef] = useState('');
  const [problem, setProblem] = useState('');
  const changed = () => { reload(); onChanged(); };

  async function view(docId: string) {
    // opened before the request so the browser does not block it as a pop-up
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    try {
      const { url } = await kybApi.documentUrl(storeId, docId);
      if (tab) tab.location.href = url;
    } catch (e) { tab?.close(); setProblem(errText(e)); }
  }

  async function saveSubMerchant() {
    setProblem('');
    try {
      await kybApi.setSubMerchant(storeId, provider.trim(), ref.trim());
      toast.success('Payment account saved');
      changed();
    } catch (e) { setProblem(errText(e)); }
  }

  const rows: [string, string | null | undefined][] = data ? [
    ['Legal name', data.legalBusinessName], ['Type', data.businessType ? KYB_BUSINESS[data.businessType] : null], ['Address', data.businessAddress],
    ['Contact', [data.contact.name, data.contact.email, data.contact.phone].filter(Boolean).join(', ')], ['CNIC', data.cnic], ['NTN', data.ntn],
    ['Bank', data.bankName], ['Account title', data.accountTitle], ['IBAN', data.iban],
  ] : [];

  return (
    <Modal title={data?.store?.name ?? 'Application'} onClose={onClose} width={620}>
      {error && <ErrorLine message={error} onRetry={reload} />}
      {!data && !error && <p className="m-0 text-[13px] text-slate">Loading...</p>}
      {data && (
        <div className="flex flex-col gap-3 text-[13px] text-carbon">
          <Badge color={KYB_STATUS[data.status].color}>{KYB_STATUS[data.status].label}</Badge>
          <p className="m-0 text-[12px] text-slate">Opening this page and each document is recorded.</p>
          <dl className="m-0 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-[130px_1fr]">
            {rows.map(([label, value]) => <div key={label} className="contents"><dt className="text-slate">{label}</dt><dd className="m-0 break-words">{value || '-'}</dd></div>)}
          </dl>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {data.documents.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-2"><span>{KYB_DOCUMENT[d.type]}</span><span className="min-w-0 break-all text-slate">{d.fileName}</span>
                <Button size="xs" variant="outline" onClick={() => void view(d.id)}>View</Button></li>
            ))}
            {data.requirements.missingDocuments.map((t) => <li key={t} className="text-error">Missing: {KYB_DOCUMENT[t]}</li>)}
          </ul>
          {data.status === 'verified' && (
            <div className="flex flex-col gap-2 rounded-lg border border-silver/40 p-3">
              <p className="m-0 font-semibold">Payment account at the provider</p>
              <p className="m-0 text-slate">{data.subMerchant.ref ? `${data.subMerchant.providerKey}: ${data.subMerchant.ref}` : 'Not set yet, so digital payments are still off.'}</p>
              <Input label="Provider key" value={provider} maxLength={40} onChange={(e) => setProvider(e.target.value)} />
              <Input label="Sub-merchant reference" value={ref} maxLength={100} onChange={(e) => setRef(e.target.value)} />
              <div><Button size="sm" disabled={!provider.trim() || !ref.trim()} onClick={() => void saveSubMerchant()}>Save payment account</Button></div>
            </div>
          )}
          {data.history.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-[12px] text-slate">
              {data.history.map((h, i) => <li key={i}>{h.action.replace(/_/g, ' ')} ({h.actorRole}), {when(h.at)}{h.note ? `: ${h.note}` : ''}</li>)}
            </ul>
          )}
          {problem && <p role="alert" className="m-0 text-error">{problem}</p>}
          <div className="flex flex-wrap gap-2">
            {data.status === 'submitted' && <Button onClick={() => setAsk('approve')}>Approve</Button>}
            {(data.status === 'submitted' || data.status === 'verified') && <Button variant="danger" onClick={() => { setReason(''); setAsk('reject'); }}>{data.status === 'verified' ? 'Withdraw verification' : 'Reject'}</Button>}
          </div>
        </div>
      )}
      {ask === 'approve' && <Confirm title="Approve this business?" text="It can take digital payments once a payment account is also set." confirmLabel="Approve" danger={false}
        onClose={() => setAsk(null)} onConfirm={async () => { await kybApi.approve(storeId); toast.success('Approved'); changed(); }} />}
      {ask === 'reject' && (
        <Confirm title="Reject this business?" text="Digital payments stop at once. The owner sees the reason." confirmLabel="Reject" onClose={() => setAsk(null)}
          onConfirm={async () => {
            if (reason.trim().length < 10) throw new Error('Write a reason of at least 10 characters.');
            await kybApi.reject(storeId, reason.trim()); toast.success('Rejected'); changed();
          }}>
          <div className="mt-3"><Input label="Reason" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} /></div>
        </Confirm>
      )}
    </Modal>
  );
}
