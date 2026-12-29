import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ledupReviewSkin } from '../../theme-05-ledup/sections/reviewSkin';
import { freshcartReviewSkin } from '../../theme-06-freshcart/sections/reviewSkin';
import { gravityReviewSkin } from '../../theme-07-gravity/sections/reviewSkin';
import { ProductReviews } from './ProductReviews';
import type { ProductReviewsData } from '../hooks/useProductReviews';

const session = vi.hoisted(() => ({ loggedIn: false }));
vi.mock('@/api/services/auth', () => ({ TokenStorage: { isLoggedIn: () => session.loggedIn, getToken: () => null, getUser: () => null }, isGuestUser: () => false }));
vi.mock('../../useReviewedProducts', () => ({ useReviewedProducts: () => ({ byProduct: new Map(), reload: vi.fn() }) }));

const data: ProductReviewsData = {
  stats: { averageRating: 4, totalReviews: 1, ratingBreakdown: { '1': 0, '2': 0, '3': 0, '4': 1, '5': 0 } },
  reviews: [{
    reviewId: 'r1', customerName: 'Sara', isOwn: false, status: 'published', rating: 4, comments: [{ text: 'Fits well', createdAt: '2026-01-01' }],
    media: ['https://example.com/a.jpg'], isVerifiedPurchase: true, sellerReply: { text: 'Thank you', createdAt: '2026-01-02', updatedAt: '2026-01-02' },
    helpfulCount: 0, helpfulByMe: false, createdAt: '2026-01-01',
  }],
};
const colors = { ink: '#111', inkMuted: '#666', bg: '#fff' };
const dialog = vi.fn(() => <div>review form</div>);

afterEach(() => { cleanup(); session.loggedIn = false; dialog.mockClear(); });

describe.each([['LedUp', ledupReviewSkin], ['FreshCart', freshcartReviewSkin], ['Gravity', gravityReviewSkin]] as const)('%s product reviews', (_name, skin) => {
  const show = (d: ProductReviewsData | null = data) => render(
    <MemoryRouter>
      <ProductReviews skin={skin} colors={colors} productId="p1" storeName="Shop" data={d} onSaved={() => {}}
        button={(label, onClick) => <button type="button" onClick={onClick}>{label}</button>} dialog={dialog} />
    </MemoryRouter>,
  );

  it('shows the review, its photo and the store reply', () => {
    const { container } = show();
    expect(screen.getByText('Fits well')).toBeTruthy();
    expect(screen.getByText('Thank you', { exact: false })).toBeTruthy();
    expect(container.querySelectorAll('img[src="https://example.com/a.jpg"]').length).toBe(1);
  });

  it('asks a visitor to sign in before writing, and opens the form for a buyer', () => {
    show({ ...data, reviews: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }));
    expect(dialog).not.toHaveBeenCalled();
    cleanup();
    session.loggedIn = true;
    show({ ...data, reviews: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }));
    expect(screen.getByText('review form')).toBeTruthy();
  });
});
