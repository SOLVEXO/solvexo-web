import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiListBookingReviews, apiHideBookingReview, type BookingReviewRow } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Badge, Button, Card, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';

/** Ratings customers left after their appointment. A hidden review disappears from the store but stays here. */
export function ReviewsTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const load = useKeyedLoad(() => apiListBookingReviews(storeId, page), `booking-reviews:${storeId}:${page}`);

  async function toggle(r: BookingReviewRow) {
    try { await apiHideBookingReview(storeId, r._id, !r.hidden); toast.success(r.hidden ? 'Review is public again' : 'Review hidden'); load.retry(); } catch (e) { toast.error(errorMessage(e)); }
  }

  const columns: TableColumn<BookingReviewRow>[] = [
    { key: 'rating', header: 'Rating', render: (r) => <span aria-label={`${r.rating} of 5`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span> },
    { key: 'who', header: 'Customer', render: (r) => r.displayName },
    { key: 'service', header: 'Service', render: (r) => r.serviceName },
    { key: 'comment', header: 'Comment', render: (r) => r.comment || <span className="text-slate">No comment</span> },
    { key: 'state', header: 'Status', render: (r) => (r.hidden ? <Badge color="gray" size="sm">Hidden</Badge> : <Badge color="green" size="sm">Public</Badge>) },
    { key: 'a', header: 'Actions', align: 'right', render: (r) => <Button size="xs" variant="outline" onClick={() => void toggle(r)}>{r.hidden ? 'Show' : 'Hide'}</Button> },
  ];

  const total = load.data?.total ?? 0;
  const limit = load.data?.limit ?? 20;
  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="m-0 text-[12px] text-slate">Customers can rate an appointment once it is completed, from the link in their "thank you" email or from their booking page. Turn that email on in Settings, Notifications, Customer emails.</p>
      {load.error ? <p role="alert" className="m-0 text-[13px] text-error">{load.error} <button className="underline" onClick={load.retry}>Retry</button></p> : (
        <Table columns={columns} data={load.data?.items ?? []} keyExtractor={(r) => r._id} loading={load.loading}
          emptyState={{ title: 'No reviews yet', description: 'Ratings appear here after customers review a finished appointment.' }} />
      )}
      {total > limit && (
        <div className="flex items-center justify-between text-[13px]">
          <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {Math.ceil(total / limit)}</span>
          <Button size="xs" variant="outline" disabled={page * limit >= total} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </Card>
  );
}
