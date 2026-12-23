import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Card } from '@/components/comman/ui/Card';
import { Button } from '@/components/comman/ui/Button';
import { Modal } from '@/components/comman/ui/Modal';
import { Input, Select } from '@/components/comman/ui/Input';
import { Field } from '@/components/comman/ui/Field';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { RedirectsTable, type RedirectRowData } from '@/components/comman/seo';
import { useSeoRedirects, useSeoRedirectMutations } from '@/hooks/seller/seo/useSeoRedirects';
import { BulkImportButton } from '@/components/comman/bulk-import/BulkImportButton';

interface RedirectsTabProps {
  storeId: string;
}

export function RedirectsTab({ storeId }: RedirectsTabProps) {
  const [page, setPage] = useState(1);
  const { data, loading, error, refetch } = useSeoRedirects(storeId, { page, limit: 20 });
  const { createRedirect, updateRedirect, deleteRedirect, submitting, error: saveError } = useSeoRedirectMutations();
  const [editing, setEditing] = useState<RedirectRowData | 'new' | null>(null);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [statusCode, setStatusCode] = useState<301 | 302>(301);
  const [showErr, setShowErr] = useState(false);

  if (error) return <AnalyticsErrorState message={error} onRetry={refetch} />;

  const openNew = () => { setSource(''); setDestination(''); setStatusCode(301); setShowErr(false); setEditing('new'); };
  const openEdit = (row: RedirectRowData) => {
    setSource(row.source); setDestination(row.destination); setStatusCode(row.statusCode as 301 | 302); setShowErr(false); setEditing(row);
  };

  const handleSave = async () => {
    setShowErr(true);
    const ok = editing === 'new'
      ? await createRedirect(storeId, { source, destination, statusCode })
      : await updateRedirect(storeId, (editing as RedirectRowData)._id, { source, destination, statusCode });
    if (ok) { setEditing(null); refetch(); }
  };

  const handleDelete = async (row: RedirectRowData) => {
    if (await deleteRedirect(storeId, row._id)) refetch();
  };

  const handleToggle = async (row: RedirectRowData, next: boolean) => {
    if (await updateRedirect(storeId, row._id, { isActive: next })) refetch();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-[15px] font-bold text-carbon">Redirect Manager</p>
        <div className="flex items-center gap-2">
          <BulkImportButton
            entityLabel="redirects"
            basePath={`/api/store/${storeId}/seo/redirects`}
            onImported={refetch}
            notes={['One redirect per source path — a source that already exists is skipped.', 'Status Code 301 or 302 (blank = 301); Destination is a path starting with / or a Solvexo https URL.']}
          />
          <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={openNew}>New Redirect</Button>
        </div>
      </div>

      <Card padding="none">
        <RedirectsTable
          data={data?.items ?? []}
          loading={loading}
          pagination={data ? {
            page: data.pagination.page,
            total: data.pagination.total,
            perPage: data.pagination.limit,
            onChange: setPage,
            label: 'redirects',
          } : undefined}
          onEdit={openEdit}
          onDelete={handleDelete}
          onToggleActive={handleToggle}
        />
        {!loading && (data?.items ?? []).length === 0 && (
          <div className="px-5 py-10 text-center text-[12px] text-slate">No redirects configured yet.</div>
        )}
      </Card>

      {editing && (
        <Modal
          title={editing === 'new' ? 'New Redirect' : 'Edit Redirect'}
          onClose={() => setEditing(null)}
          mobileSheet
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="primary" size="sm" loading={submitting} onClick={handleSave}>Save</Button>
            </>
          }
        >
          <Field label="Source Path" className="mb-3">
            <Input value={source} onChange={e => setSource(e.target.value)} placeholder="/old-product-slug" />
          </Field>
          <Field label="Destination Path" className="mb-3">
            <Input value={destination} onChange={e => setDestination(e.target.value)} placeholder="/new-product-slug" />
          </Field>
          {showErr && saveError && <p role="alert" className="text-[12px] text-red-600 mb-3">{saveError}</p>}
          <Field label="Status Code">
            <Select value={statusCode} onChange={e => setStatusCode(Number(e.target.value) as 301 | 302)}>
              <option value={301}>301 — Permanent</option>
              <option value={302}>302 — Temporary</option>
            </Select>
          </Field>
        </Modal>
      )}
    </div>
  );
}
