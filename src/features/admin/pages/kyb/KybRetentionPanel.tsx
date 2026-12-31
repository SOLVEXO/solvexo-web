import { useState } from 'react';
import { Button, Card, Input, Toggle } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { kybApi, type KybPurgeReport, type KybRetention } from '@/api/services/kyb';
import { Confirm, ErrorLine } from '@/features/seller/store/Dashboard/StoreSection/pos/posCommon';
import { useApi } from '@/features/seller/store/Dashboard/StoreSection/pos/posHooks';
import { errText } from '@/features/seller/store/Dashboard/StoreSection/pos/posFormat';

const reportText = (r: KybPurgeReport) => (r.skipped
  ? 'Nothing was done: deletion is off or no period is set.'
  : r.dryRun ? `Check only: ${r.eligible} closed store(s) would be cleared.` : `Cleared ${r.purged} of ${r.eligible} closed store(s).`);

/** How long documents of closed stores are kept. Nothing is deleted until a period is set and deletion is on. */
export function KybRetentionPanel() {
  const { data, error, reload } = useApi(() => kybApi.retention(), 'kyb-retention');
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (!data) return <p className="m-0 text-[13px] text-slate">Loading...</p>;
  return <RetentionForm initial={data} />;
}

function RetentionForm({ initial }: { initial: KybRetention }) {
  const toast = useToast();
  const [saved, setSaved] = useState(initial);
  const [days, setDays] = useState(initial.afterClosureDays ? String(initial.afterClosureDays) : '');
  const [enabled, setEnabled] = useState(initial.purgeEnabled);
  const [result, setResult] = useState('');
  const [problem, setProblem] = useState('');
  const [purging, setPurging] = useState(false);
  const dirty = enabled !== saved.purgeEnabled || days !== (saved.afterClosureDays ? String(saved.afterClosureDays) : '');

  async function act(fn: () => Promise<void>) {
    setProblem(''); setResult('');
    try { await fn(); } catch (e) { setProblem(errText(e)); }
  }

  return (
    <Card padding="md">
      <div className="flex max-w-[460px] flex-col gap-3">
        <Input label="Days to keep documents after a store closes (30 to 3650)" type="number" min={30} max={3650} value={days} onChange={(e) => setDays(e.target.value)} />
        <div className="flex items-center gap-2 text-[13px] text-carbon"><Toggle checked={enabled} onChange={setEnabled} ariaLabel="Delete after that period" /> Delete after that period</div>
        {problem && <p role="alert" className="m-0 text-[13px] text-error">{problem}</p>}
        {result && <p role="status" className="m-0 text-[13px] text-carbon">{result}</p>}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={!dirty} onClick={() => void act(async () => {
            const next = await kybApi.saveRetention({ afterClosureDays: days ? Number(days) : null, purgeEnabled: enabled });
            setSaved(next); toast.success('Saved');
          })}>Save</Button>
          <Button size="sm" variant="outline" disabled={dirty} onClick={() => void act(async () => setResult(reportText(await kybApi.runRetention(true))))}>Check what would be deleted</Button>
          <Button size="sm" variant="danger" disabled={dirty || !saved.purgeEnabled} onClick={() => setPurging(true)}>Delete now</Button>
        </div>
      </div>
      {purging && <Confirm title="Delete documents now?" text="Documents and private numbers of long-closed stores are deleted for good." confirmLabel="Delete" onClose={() => setPurging(false)}
        onConfirm={async () => { setResult(reportText(await kybApi.runRetention(false))); }} />}
    </Card>
  );
}
