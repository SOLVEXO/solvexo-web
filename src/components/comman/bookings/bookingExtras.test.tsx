import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExtraServicesPicker } from './ExtraServicesPicker';
import { ReviewForm } from './ReviewForm';
import { ServiceReviews } from './ServiceReviews';
import type { BookingFlow } from '@/features/storefront-themes/core/booking/useBookingFlow';
import type { PublicBookableService } from '@/api/services/bookings';

afterEach(cleanup);
const sent: unknown[] = [];
let reviewState: { canReview: boolean; review: { rating: number; comment: string } | null } = { canReview: true, review: null };
vi.mock('@/api/services/bookings', async (orig) => ({
  ...(await orig<typeof import('@/api/services/bookings')>()),
  apiManageReviewState: async () => reviewState,
  apiManageSendReview: async (_t: string, b: unknown) => { sent.push(b); },
  apiPublicServiceReviews: async () => ({ average: 4.5, count: 2, reviews: [{ rating: 5, comment: 'Lovely', displayName: 'Sara' }, { rating: 4, comment: '', displayName: 'Ali' }] }),
}));

const svc = (id: string, name: string, mode = 'pay_later') => ({ _id: id, name, price: 10, currency: 'USD', status: 'active', paymentMode: mode } as unknown as PublicBookableService);
const flowOf = (over: Partial<BookingFlow>) => ({ services: [svc('a', 'Haircut'), svc('b', 'Facial'), svc('c', 'Card thing', 'online')], extraIds: [], setExtraIds: vi.fn(), usePkg: '', party: 1, mustSignIn: () => false, ...over } as unknown as BookingFlow);

describe('extra services picker', () => {
  it('offers only the other pay-at-appointment services', () => {
    render(<ExtraServicesPicker flow={flowOf({})} s={svc('a', 'Haircut')} />);
    expect(screen.getByText('Facial')).toBeTruthy();
    expect(screen.queryByText('Card thing')).toBeNull();
    expect(screen.queryByText('Haircut')).toBeNull();
  });
  it('is hidden for a card service, a package booking, a group booking or when sign-in is needed', () => {
    for (const [s, over] of [[svc('c', 'Card thing', 'online'), {}], [svc('a', 'Haircut'), { usePkg: 'p1' }], [svc('a', 'Haircut'), { party: 2 }], [svc('a', 'Haircut'), { mustSignIn: () => true }]] as [PublicBookableService, Partial<BookingFlow>][]) {
      const { container, unmount } = render(<ExtraServicesPicker flow={flowOf(over)} s={s} />);
      // The "Need a custom price?" box stays for every service; only the extra services are hidden.
      expect(container.querySelector('input[type="checkbox"]')).toBeNull();
      expect(screen.queryByText('Facial')).toBeNull();
      unmount();
    }
  });
  it('ticking a service reports it, and at most 3 can be chosen', () => {
    const setExtraIds = vi.fn();
    render(<ExtraServicesPicker flow={flowOf({ setExtraIds })} s={svc('a', 'Haircut')} />);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(setExtraIds).toHaveBeenCalledWith(['b']);
    setExtraIds.mockClear();
    render(<ExtraServicesPicker flow={flowOf({ setExtraIds, extraIds: ['x', 'y', 'z'] })} s={svc('a', 'Haircut')} />);
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(setExtraIds).toHaveBeenCalledWith(['x', 'y', 'z']);
  });
});

describe('review form', () => {
  it('asks for a rating, then sends it with the comment', async () => {
    reviewState = { canReview: true, review: null };
    render(<ReviewForm token="t" />);
    await screen.findByText('How was your appointment?');
    fireEvent.click(screen.getByText('Send review'));
    await screen.findByText('Pick a rating from 1 to 5.');
    fireEvent.click(screen.getByLabelText('4'));
    fireEvent.change(screen.getByPlaceholderText(/Tell others/), { target: { value: 'Great' } });
    fireEvent.click(screen.getByText('Send review'));
    await waitFor(() => expect(sent).toEqual([{ rating: 4, comment: 'Great' }]));
  });
  it('shows the saved review instead of the form', async () => {
    reviewState = { canReview: false, review: { rating: 5, comment: 'Lovely' } };
    render(<ReviewForm token="t" />);
    await screen.findByText('Lovely');
    expect(screen.queryByText('Send review')).toBeNull();
  });
});

describe('service reviews', () => {
  it('shows the average, count and comments', async () => {
    render(<ServiceReviews storeId="s" serviceId="a" />);
    await screen.findByText('Lovely');
    expect(screen.getByText('4.5')).toBeTruthy();
  });
});
