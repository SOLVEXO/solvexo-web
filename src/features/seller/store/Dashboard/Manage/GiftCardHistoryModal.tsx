import { useState } from 'react';
import { Modal, Table, type TableColumn } from '@/components/comman/ui';
import { apiListGiftCardTransactions, type GiftCard, type GiftCardTransaction } from '@/api/services/giftCards';
import { markAmount } from '@/utils/currency';
import { inStoreZone } from '@/utils/storeTimeZone';
import { ErrorLine } from '../StoreSection/pos/posCommon';
import { useApi } from '../StoreSection/pos/posHooks';

const TYPE_LABEL: Record<GiftCardTransaction['type'], string> = { issue: 'Issued', redeem: 'Used', refund: 'Given back', adjustment: 'Adjusted' };

/** Every movement of one card, online and at the till (the till writes its own wording, e.g. "Paid at till"). */
export function GiftCardHistoryModal({ storeId, card, onClose }: { storeId: string; card: GiftCard; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi(() => apiListGiftCardTransactions(storeId, card._id, page).then((r) => r.data), `gc-tx:${card._id}:${page}`);
  const columns: TableColumn<GiftCardTransaction>[] = [
    { key: 'w', header: 'What happened', render: (t) => <span className="font-semibold">{t.description || TYPE_LABEL[t.type] || t.type}</span> },
    { key: 'd', header: 'When', render: (t) => new Date(t.createdAt).toLocaleString(undefined, inStoreZone(t.createdAt)) },
    { key: 'a', header: 'Amount', align: 'right', render: (t) => <span className={t.amount < 0 ? 'text-error' : ''}>{markAmount(String(t.amount), card.currency)}</span> },
    { key: 'b', header: 'Balance after', align: 'right', render: (t) => markAmount(String(t.balanceAfter), card.currency) },
  ];
  return (
    <Modal title={`History of ${card.code}`} onClose={onClose} width={640}>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<GiftCardTransaction> columns={columns} data={data?.items ?? []} keyExtractor={(t) => t._id} loading={loading}
          pagination={{ page, total: data?.total ?? 0, perPage: 10, onChange: setPage, label: 'entries' }}
          emptyState={{ title: 'No history', description: 'Nothing has happened on this card yet.' }} />
      )}
    </Modal>
  );
}
