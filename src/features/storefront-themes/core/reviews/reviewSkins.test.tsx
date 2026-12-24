import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { PublicReviewForm } from '@/api/services/publicReviews';

const api = vi.hoisted(() => ({ form: vi.fn(), submit: vi.fn(), upload: vi.fn(), list: vi.fn() }));
vi.mock('@/api/services/publicReviews', () => ({
  apiGetPublicReviewForm: api.form, apiSubmitLinkReview: api.submit, apiUploadReviewPhoto: api.upload, apiGetPublicReviews: api.list,
}));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1' } }) }));
vi.mock('../../inlineEdit', () => ({ useInlineEditActive: () => false }));

import { makeReviewSections } from './ReviewSections';
import { maisonReviewSkin } from '../../theme-03-fashion/sections/reviewSkin';
import { techReviewSkin } from '../../theme-04-tech/sections/reviewSkin';
import { ledupReviewSkin } from '../../theme-05-ledup/sections/reviewSkin';
import { freshcartReviewSkin } from '../../theme-06-freshcart/sections/reviewSkin';
import { gravityReviewSkin } from '../../theme-07-gravity/sections/reviewSkin';
import { serviceReviewSkin } from '../../theme-08-service/sections/reviewSkin';

const skins = { maison: maisonReviewSkin, tech: techReviewSkin, ledup: ledupReviewSkin, freshcart: freshcartReviewSkin, gravity: gravityReviewSkin, service: serviceReviewSkin };

const Shell = ({ heading, children }: { heading?: string; children: ReactNode }) => <section>{heading && <h2>{heading}</h2>}{children}</section>;
const colors = { ink: '#111', inkMuted: '#555', accent: '#8a1f3d', accentInk: '#fff', border: '#ccc', bg: '#fff', bgAlt: '#f4f4f4' };
const formData = (): { data: PublicReviewForm } => ({
  data: { enabled: true, store: { name: 'Amara', logo: null }, form: { contactMode: 'either', askComment: true, commentRequired: false, askPhotos: true, askProduct: true, extraQuestions: [{ id: 'q1', label: 'How did you find us?', required: false }], buttonText: 'Submit review', thankYouTitle: 'Thank you!', thankYouText: 'Sent.', redirectUrl: '' }, products: [{ id: 'p1', name: 'Tee', image: null }], order: null } as PublicReviewForm,
});
const review = (over = {}) => ({ id: 'r1', name: 'Ayesha', rating: 5, comment: 'Lovely shop', media: [], verified: true, createdAt: '2026-12-01T00:00:00Z', productName: 'Tee', reply: 'Thank you!', ...over });

afterEach(() => { cleanup(); Object.values(api).forEach(m => m.mockReset()); });

describe.each(Object.entries(skins))('review skin: %s', (_name, skin) => {
  const { ReviewFormSection, LiveReviewsSection } = makeReviewSections(skin);
  const section = (settings = {}) => ({ _id: 's', type: 'review_form', settings: { heading: 'Tell us', ...settings } }) as never;

  it('draws every question with the theme\'s own controls, and the rating works', async () => {
    api.form.mockResolvedValue(formData());
    render(<ReviewFormSection section={section()} colors={colors} Shell={Shell as never} />);
    expect(await screen.findByLabelText('Your name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email or phone number')).toBeInTheDocument();
    expect(screen.getByLabelText('What is your review about?')).toBeInTheDocument();
    expect(screen.getByLabelText(/Your review/)).toBeInTheDocument();
    expect(screen.getByLabelText(/How did you find us\?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a photo' })).toBeInTheDocument();
    const four = screen.getByRole('radio', { name: '4 stars' });
    fireEvent.click(four);
    expect(four).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: 'Submit review' })).toBeInTheDocument();
  });

  it('sends the answers and shows the thank-you', async () => {
    api.form.mockResolvedValue(formData());
    api.submit.mockResolvedValue({ data: { thankYouTitle: 'Shukriya', thankYouText: 'Mil gaya', redirectUrl: null } });
    render(<ReviewFormSection section={section()} colors={colors} Shell={Shell as never} />);
    await screen.findByLabelText('Your name');
    fireEvent.click(screen.getByRole('radio', { name: '5 stars' }));
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ayesha' } });
    fireEvent.change(screen.getByLabelText('Email or phone number'), { target: { value: 'a@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    await waitFor(() => expect(api.submit).toHaveBeenCalledTimes(1));
    expect(api.submit.mock.calls[0][1]).toMatchObject({ name: 'Ayesha', contact: 'a@x.com', rating: 5 });
    expect(await screen.findByText('Shukriya')).toBeInTheDocument();
  });

  it('says what is missing before sending anything', async () => {
    api.form.mockResolvedValue(formData());
    render(<ReviewFormSection section={section()} colors={colors} Shell={Shell as never} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Submit review' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/1 to 5 stars/);
    expect(api.submit).not.toHaveBeenCalled();
  });

  it('shows the reviews with name, text, verified mark and the store reply, and hides what the seller switched off', async () => {
    api.list.mockResolvedValue({ data: { stats: { count: 12, average: 4.8 }, reviews: [review(), review({ id: 'r2', name: '', comment: 'Good', verified: false, reply: null })] } });
    const { unmount } = render(<LiveReviewsSection section={{ _id: 'l', type: 'customer_reviews', settings: { heading: 'Say' } } as never} colors={colors} Shell={Shell as never} />);
    expect(await screen.findByText(/Lovely shop/)).toBeInTheDocument();
    expect(screen.getByText(/4\.8/)).toBeInTheDocument();
    expect(screen.getByText(/Based on 12 reviews/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified purchase/i)).toBeInTheDocument();
    expect(screen.getByText(/Thank you!/)).toBeInTheDocument();
    expect(screen.getByText(/Anonymous/i)).toBeInTheDocument();
    unmount();
    api.list.mockResolvedValue({ data: { stats: { count: 12, average: 4.8 }, reviews: [review()] } });
    render(<LiveReviewsSection section={{ _id: 'l', type: 'customer_reviews', settings: { showVerified: false, showReply: false, showSummary: false } } as never} colors={colors} Shell={Shell as never} />);
    await screen.findByText(/Lovely shop/);
    expect(screen.queryByText(/Verified purchase/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Thank you!/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Based on/i)).not.toBeInTheDocument();
  });
});
