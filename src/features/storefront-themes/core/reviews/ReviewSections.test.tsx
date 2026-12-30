import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { PublicReviewForm } from '@/api/services/publicReviews';

const api = vi.hoisted(() => ({ form: vi.fn(), submit: vi.fn(), upload: vi.fn(), list: vi.fn() }));
const edit = vi.hoisted(() => ({ active: false }));
vi.mock('@/api/services/publicReviews', () => ({
  apiGetPublicReviewForm: api.form, apiSubmitLinkReview: api.submit, apiUploadReviewPhoto: api.upload, apiGetPublicReviews: api.list,
}));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1' } }) }));
vi.mock('../../inlineEdit', () => ({ useInlineEditActive: () => edit.active }));

import { LiveReviewsSection, ReviewFormSection } from './ReviewSections';

const Shell = ({ heading, children }: { heading?: string; children: ReactNode }) => <section>{heading && <h2>{heading}</h2>}{children}</section>;
const colors = { ink: '#111', inkMuted: '#555', accent: '#8a1f3d', border: '#ccc' };
const section = (settings: Record<string, unknown> = {}) => ({ _id: 'sec1', type: 'review_form', settings: { heading: 'Tell us how we did', ...settings } }) as never;

const settings = (over: Record<string, unknown> = {}) => ({
  contactMode: 'either', askComment: true, commentRequired: false, askPhotos: true, askProduct: true, extraQuestions: [],
  buttonText: 'Submit review', thankYouTitle: 'Thank you!', thankYouText: 'Sent.', redirectUrl: '', ...over,
});
const formData = (over: { form?: Record<string, unknown>; products?: unknown[]; order?: unknown } = {}): { data: PublicReviewForm } => ({
  data: { enabled: true, store: { name: 'Amara', logo: null }, form: settings(over.form), products: over.products ?? [{ id: 'p1', name: 'Tee', image: null }], order: over.order ?? null } as PublicReviewForm,
});

const renderForm = (s?: Record<string, unknown>) => render(<ReviewFormSection section={section(s)} colors={colors} Shell={Shell as never} />);
const stars = (n: number) => fireEvent.click(screen.getByRole('radio', { name: `${n} stars` }));

beforeEach(() => { window.history.replaceState({}, '', '/review'); edit.active = false; });
afterEach(() => { cleanup(); Object.values(api).forEach(m => m.mockReset()); });

describe('ReviewFormSection', () => {
  it('asks exactly what the seller chose', async () => {
    api.form.mockResolvedValue(formData({ form: { contactMode: 'email', commentRequired: true, extraQuestions: [{ id: 'q1', label: 'How did you find us?', required: false }], buttonText: 'Send it' } }));
    renderForm();
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Your review')).toBeInTheDocument(); // required => no "(optional)"
    expect(screen.getByLabelText(/How did you find us\?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send it' })).toBeInTheDocument();
    expect(screen.getByLabelText('What is your review about?')).toBeInTheDocument();
  });

  it('hides what the seller switched off', async () => {
    api.form.mockResolvedValue(formData({ form: { askComment: false, askPhotos: false, askProduct: false } }));
    renderForm();
    await screen.findByLabelText('Your name');
    expect(screen.queryByLabelText(/Your review/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('What is your review about?')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Add a photo')).not.toBeInTheDocument();
  });

  it('tells the visitor what is missing and sends nothing', async () => {
    api.form.mockResolvedValue(formData());
    renderForm();
    const send = await screen.findByRole('button', { name: 'Submit review' });
    fireEvent.click(send);
    expect(await screen.findByRole('alert')).toHaveTextContent(/1 to 5 stars/);
    stars(4);
    fireEvent.click(send);
    expect(await screen.findByRole('alert')).toHaveTextContent(/your name/);
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ayesha' } });
    fireEvent.click(send);
    expect(await screen.findByRole('alert')).toHaveTextContent(/email or phone/);
    expect(api.submit).not.toHaveBeenCalled();
  });

  it('draws the fields the seller built, with their words, in their order', async () => {
    api.form.mockResolvedValue(formData());
    api.submit.mockResolvedValue({ data: { thankYouTitle: 'Thanks', thankYouText: 'x', redirectUrl: null } });
    render(<ReviewFormSection section={section({ fields: [
      { id: 'rv_rating', type: 'rating', label: 'Your rating' },
      { id: 'rv_name', type: 'name', label: 'Aap ka naam', required: true },
      { id: 'q_city', type: 'radio', label: 'City', required: true, options: ['Lahore', 'Karachi'] },
    ] })} colors={colors} Shell={Shell as never} />);
    fireEvent.change(await screen.findByLabelText('Aap ka naam'), { target: { value: 'Ali' } });
    expect(screen.queryByLabelText(/Email or phone/)).not.toBeInTheDocument();
    stars(5);
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('City');
    fireEvent.click(screen.getByLabelText('Lahore'));
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    await waitFor(() => expect(api.submit).toHaveBeenCalledTimes(1));
    expect(api.submit.mock.calls[0][1]).toMatchObject({ name: 'Ali', rating: 5, sectionId: 'sec1', answers: [{ questionId: 'q_city', value: 'Lahore' }] });
  });

  it('sends the cleaned answers, then shows the seller\'s thank-you text', async () => {
    api.form.mockResolvedValue(formData({ form: { extraQuestions: [{ id: 'q1', label: 'How did you find us?', required: true }] } }));
    api.submit.mockResolvedValue({ data: { thankYouTitle: 'Shukriya', thankYouText: 'Review mil gaya', redirectUrl: null } });
    renderForm();
    await screen.findByLabelText('Your name');
    stars(5);
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: '  Ayesha  ' } });
    fireEvent.change(screen.getByLabelText('Email or phone number'), { target: { value: ' ayesha@x.com ' } });
    fireEvent.change(screen.getByLabelText('What is your review about?'), { target: { value: 'p1' } });
    fireEvent.change(screen.getByLabelText(/Your review/), { target: { value: ' Lovely ' } });
    fireEvent.change(screen.getByLabelText(/How did you find us\?/), { target: { value: 'Instagram' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    await waitFor(() => expect(api.submit).toHaveBeenCalledTimes(1));
    expect(api.submit).toHaveBeenCalledWith('s1', {
      name: 'Ayesha', contact: 'ayesha@x.com', rating: 5, comment: 'Lovely', productId: 'p1', media: [],
      answers: [{ questionId: 'q1', value: 'Instagram' }], orderToken: undefined, website: '', sectionId: 'sec1',
    });
    expect(await screen.findByText('Shukriya')).toBeInTheDocument();
    expect(screen.getByText('Review mil gaya')).toBeInTheDocument();
  });

  it('shows the server\'s reason and lets the visitor try again', async () => {
    api.form.mockResolvedValue(formData());
    api.submit.mockRejectedValue({ response: { data: { message: 'You have already reviewed this store.' } } });
    renderForm();
    await screen.findByLabelText('Your name');
    stars(5);
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText('Email or phone number'), { target: { value: 'a@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You have already reviewed this store.');
    expect(screen.getByRole('button', { name: 'Submit review' })).toBeEnabled();
  });

  it('an order link asks for no contact, fills the name and sends the link\'s token', async () => {
    window.history.replaceState({}, '', '/review?o=tok123');
    api.form.mockResolvedValue(formData({ order: { buyerName: 'Bilal', reviewedProductIds: ['p2'], storeReviewed: false }, products: [{ id: 'p1', name: 'Tee', image: null }, { id: 'p2', name: 'Mug', image: null }] }));
    api.submit.mockResolvedValue({ data: { thankYouTitle: 'Thanks', thankYouText: 'x', redirectUrl: null } });
    renderForm();
    expect(await screen.findByDisplayValue('Bilal')).toBeInTheDocument();
    expect(api.form).toHaveBeenCalledWith('s1', 'tok123', false);
    expect(screen.queryByLabelText(/Email|Phone/)).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Mug — already reviewed/ })).toBeDisabled();
    stars(4);
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    await waitFor(() => expect(api.submit).toHaveBeenCalled());
    const [, body] = api.submit.mock.calls[0];
    expect(body.orderToken).toBe('tok123');
    expect(body.contact).toBeUndefined();
  });

  it('carries the hidden bot-trap field, out of reach of people', async () => {
    api.form.mockResolvedValue(formData());
    renderForm();
    await screen.findByLabelText('Your name');
    const trap = screen.getByLabelText('Website', { selector: 'input' });
    expect(trap.closest('[aria-hidden]')).not.toBeNull();
    expect(trap).toHaveAttribute('tabindex', '-1');
  });

  it('says so when the seller closed the link, and offers a retry when loading failed', async () => {
    api.form.mockResolvedValueOnce({ data: { enabled: false, store: { name: 'Amara' } } });
    renderForm();
    expect(await screen.findByText(/Amara is not collecting reviews right now/)).toBeInTheDocument();
    cleanup();
    api.form.mockRejectedValueOnce(new Error('x')).mockResolvedValue(formData());
    renderForm();
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByLabelText('Your name')).toBeInTheDocument();
  });

  it('in the editor preview nothing is sent', async () => {
    edit.active = true;
    api.form.mockResolvedValue(formData());
    renderForm();
    await screen.findByLabelText('Your name');
    stars(5);
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText('Email or phone number'), { target: { value: 'a@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit review' }));
    expect(screen.getByText(/This is a preview/)).toBeInTheDocument();
    expect(api.submit).not.toHaveBeenCalled();
  });
});

describe('LiveReviewsSection', () => {
  const rv = (over = {}) => ({ id: 'r1', name: 'Ayesha', rating: 5, comment: 'Lovely shop', media: [], verified: true, createdAt: '2026-12-01T00:00:00Z', productName: 'Tee', reply: 'Thank you!', ...over });
  const live = (settings: Record<string, unknown> = {}) => <LiveReviewsSection section={{ _id: 's', type: 'customer_reviews', settings: { heading: 'What our customers say', ...settings } } as never} colors={colors} Shell={Shell as never} />;

  it('shows the summary, the cards, the badge and the store\'s reply', async () => {
    api.list.mockResolvedValue({ data: { stats: { count: 12, average: 4.8 }, reviews: [rv()] } });
    render(live());
    expect(await screen.findByText('Lovely shop')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText(/Based on 12 reviews/)).toBeInTheDocument();
    expect(screen.getByText(/Verified purchase/)).toBeInTheDocument();
    expect(screen.getByText('Thank you!')).toBeInTheDocument();
  });

  it('asks for what the seller chose and hides what was switched off', async () => {
    api.list.mockResolvedValue({ data: { stats: { count: 1, average: 5 }, reviews: [rv()] } });
    render(live({ source: 'all', kind: 'store', minRating: 4, limit: 3, showSummary: false, showVerified: false, showReply: false }));
    await screen.findByText('Lovely shop');
    expect(api.list).toHaveBeenCalledWith('s1', { mode: 'all', kind: 'store', minRating: 4, limit: 3 });
    expect(screen.queryByText(/Based on/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Verified purchase/)).not.toBeInTheDocument();
    expect(screen.queryByText('Thank you!')).not.toBeInTheDocument();
  });

  it('an empty section takes no room on the live site', async () => {
    api.list.mockResolvedValue({ data: { stats: { count: 0, average: 0 }, reviews: [] } });
    const { container } = render(live());
    await waitFor(() => expect(api.list).toHaveBeenCalled());
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it('in the editor an empty section explains how to fill it', async () => {
    edit.active = true;
    api.list.mockResolvedValue({ data: { stats: { count: 0, average: 0 }, reviews: [] } });
    render(live());
    expect(await screen.findByText(/switch “On website” on/)).toBeInTheDocument();
  });

  it('a name-less (anonymous) review is labelled Anonymous', async () => {
    api.list.mockResolvedValue({ data: { stats: { count: 1, average: 3 }, reviews: [rv({ name: '' })] } });
    render(live());
    expect(await screen.findByText('Anonymous')).toBeInTheDocument();
  });
});
