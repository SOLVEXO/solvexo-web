import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import type { ReviewFormSettings } from '@/api/services/reviewLink';

const api = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn(), ensure: vi.fn() }));
vi.mock('@/api/services/reviewLink', async () => {
  const actual = await vi.importActual<typeof import('@/api/services/reviewLink')>('@/api/services/reviewLink');
  return { ...actual, apiGetReviewLinkSettings: api.get, apiSaveReviewLinkSettings: api.save, apiEnsureReviewPage: api.ensure };
});
vi.mock('@/components/layouts/StoreLayout', () => ({ useStoreWorkspace: () => ({ storeId: 's1', store: { name: 'Amara', slug: 'amara' } }) }));
vi.mock('qrcode', () => ({ default: { toDataURL: async () => 'data:image/png;base64,AAA' } }));

import { CollectReviewsCard } from './CollectReviewsCard';

const form = (over: Partial<ReviewFormSettings> = {}): ReviewFormSettings => ({
  enabled: true, contactMode: 'either', askComment: true, commentRequired: false, askPhotos: true, askProduct: true,
  extraQuestions: [], buttonText: 'Submit review', thankYouTitle: 'Thank you!', thankYouText: 'Sent.', redirectUrl: '', ...over,
});
const render = (ui: ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>);
const PAGE = { exists: true, published: true, pageId: 'pg1' };
const loaded = (over: Partial<ReviewFormSettings> = {}, page: typeof PAGE | { exists: false; published: false; pageId: null } = PAGE) => ({ data: { form: form(over), link: { url: 'https://amara.solvexo.store/review' }, page } });

afterEach(() => { cleanup(); api.get.mockReset(); api.save.mockReset(); api.ensure.mockReset(); });

describe('CollectReviewsCard', () => {
  it('shows the common link, a WhatsApp button that carries it, the QR code and the approval note', async () => {
    api.get.mockResolvedValue(loaded());
    render(<CollectReviewsCard />);
    expect(await screen.findByText('https://amara.solvexo.store/review')).toBeInTheDocument();
    const wa = screen.getByRole('link', { name: /Send on WhatsApp/ });
    expect(decodeURIComponent(wa.getAttribute('href') ?? '')).toContain('https://amara.solvexo.store/review');
    expect(await screen.findByAltText(/QR code that opens the review form of Amara/)).toBeInTheDocument();
    expect(screen.getByText(/waits for your approval/)).toBeInTheDocument();
  });

  it('switching the link off saves only that and tells the seller what customers will see', async () => {
    api.get.mockResolvedValue(loaded());
    api.save.mockResolvedValue({ data: { form: form({ enabled: false }) } });
    render(<CollectReviewsCard />);
    fireEvent.click(await screen.findByRole('switch', { name: 'Accept reviews through the link' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledWith('s1', { enabled: false }));
    expect(await screen.findByText(/customers who open it see a “closed” message/)).toBeInTheDocument();
  });

  it('shows the error with a way to try again, never an empty card', async () => {
    api.get.mockRejectedValueOnce(new Error('Network down'));
    api.get.mockResolvedValue(loaded());
    render(<CollectReviewsCard />);
    expect(await screen.findByText('Network down')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('https://amara.solvexo.store/review')).toBeInTheDocument();
  });

  it('the questions form saves the new question and never sends the on/off switch', async () => {
    api.get.mockResolvedValue(loaded());
    api.save.mockResolvedValue({ data: { form: form({ extraQuestions: [{ id: 'q1', label: 'How did you find us?', required: true }] }) } });
    render(<CollectReviewsCard />);
    fireEvent.click(await screen.findByRole('button', { name: 'Customize questions' }));
    fireEvent.click(screen.getByRole('button', { name: /Add a question/ }));
    // an empty question is refused before anything is sent
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/needs a text/);
    expect(api.save).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Extra question 1'), { target: { value: 'How did you find us?' } });
    fireEvent.click(screen.getByLabelText('Required'));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    const [, patch] = api.save.mock.calls[0];
    expect('enabled' in patch).toBe(false);
    expect(patch.extraQuestions).toHaveLength(1);
    expect(patch.extraQuestions[0]).toMatchObject({ label: 'How did you find us?', required: true });
    await waitFor(() => expect(screen.queryByText('Review form')).not.toBeInTheDocument());
  });

  it('turning comments off also drops the "required" option', async () => {
    api.get.mockResolvedValue(loaded({ commentRequired: true }));
    render(<CollectReviewsCard />);
    fireEvent.click(await screen.findByRole('button', { name: 'Customize questions' }));
    expect(screen.getByRole('switch', { name: 'The comment is required' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Ask for a comment' }));
    expect(screen.queryByRole('switch', { name: 'The comment is required' })).not.toBeInTheDocument();
  });

  it('makes the review page itself the first time, then shows the link', async () => {
    api.get.mockResolvedValue(loaded({}, { exists: false, published: false, pageId: null }));
    api.ensure.mockResolvedValue({ created: true, data: { pageId: 'pg9', published: true, url: 'https://amara.solvexo.store/review' } });
    render(<CollectReviewsCard />);
    expect(await screen.findByText('https://amara.solvexo.store/review')).toBeInTheDocument();
    expect(api.ensure).toHaveBeenCalledTimes(1);
    expect(api.ensure).toHaveBeenCalledWith('s1');
    expect(screen.getByRole('link', { name: 'Edit the review page' })).toHaveAttribute('href', '/store/s1/online-store/pages?page=pg9');
  });

  it('when the page cannot be made it says so and can try again (never shows a link that opens nothing)', async () => {
    api.get.mockResolvedValue(loaded({}, { exists: false, published: false, pageId: null }));
    api.ensure.mockRejectedValueOnce(new Error('Could not make the page'));
    api.ensure.mockResolvedValue({ created: true, data: { pageId: 'pg9', published: true, url: 'x' } });
    render(<CollectReviewsCard />);
    expect(await screen.findByText('Could not make the page')).toBeInTheDocument();
    expect(screen.queryByText('https://amara.solvexo.store/review')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('https://amara.solvexo.store/review')).toBeInTheDocument();
    expect(api.ensure).toHaveBeenCalledTimes(2);
  });

  it('warns when the review page exists but is not published', async () => {
    api.get.mockResolvedValue(loaded({}, { exists: true, published: false, pageId: 'pg1' } as never));
    render(<CollectReviewsCard />);
    expect(await screen.findByText(/not published, so the link does not open yet/)).toBeInTheDocument();
    expect(api.ensure).not.toHaveBeenCalled();
  });
});
