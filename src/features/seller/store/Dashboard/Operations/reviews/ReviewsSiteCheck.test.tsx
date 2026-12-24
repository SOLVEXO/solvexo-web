import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const api = vi.hoisted(() => ({ check: vi.fn() }));
vi.mock('@/api/services/reviewLink', () => ({ apiReviewSiteCheck: api.check }));

import { ReviewsSiteCheck } from './ReviewsSiteCheck';

const show = (reloadKey = 0) => render(<MemoryRouter><ReviewsSiteCheck storeId="s1" reloadKey={reloadKey} /></MemoryRouter>);
afterEach(() => { cleanup(); api.check.mockReset(); });

describe('ReviewsSiteCheck', () => {
  it('says nothing when the section is live on the site', async () => {
    api.check.mockResolvedValue({ data: { status: 'live', pages: [{ title: 'Home page', state: 'live' }] } });
    const { container } = show();
    await waitFor(() => expect(api.check).toHaveBeenCalledWith('s1'));
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it('tells the seller the reviews are not shown when there is no section, and where to add it', async () => {
    api.check.mockResolvedValue({ data: { status: 'missing', pages: [] } });
    show();
    expect(await screen.findByText(/no “Live customer reviews” section yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Customize and add the section/ })).toHaveAttribute('href', '/store/s1/online-store/themes');
  });

  it('asks to publish when the section is only in a draft', async () => {
    api.check.mockResolvedValue({ data: { status: 'draft_only', pages: [{ title: 'Home page', state: 'draft' }] } });
    show();
    expect(await screen.findByText(/added but not published yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Customize and publish/ })).toBeInTheDocument();
  });

  it('shows no warning at all when the check itself fails (never a wrong warning)', async () => {
    api.check.mockRejectedValue(new Error('offline'));
    const { container } = show();
    await waitFor(() => expect(api.check).toHaveBeenCalled());
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it('checks again when asked to (a review was just switched on)', async () => {
    api.check.mockResolvedValue({ data: { status: 'missing', pages: [] } });
    const { rerender } = show(0);
    await screen.findByText(/no “Live customer reviews” section yet/);
    rerender(<MemoryRouter><ReviewsSiteCheck storeId="s1" reloadKey={1} /></MemoryRouter>);
    await waitFor(() => expect(api.check).toHaveBeenCalledTimes(2));
  });
});
