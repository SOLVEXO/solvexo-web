import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

const api = vi.hoisted(() => ({ traffic: vi.fn() }));
vi.mock('@/api/services/store', () => ({ apiGetTrafficSetup: api.traffic }));

import { TrafficSetupCard } from './TrafficSetupCard';

const IDS = ['seo_basics', 'search_console', 'pixel', 'signup_form', 'first_subscribers', 'first_campaign', 'first_discount', 'review_emails'];
const steps = (done: string[], counts: Record<string, number> = {}) =>
  IDS.map(id => ({ id, done: done.includes(id), ...(id in counts ? { count: counts[id] } : {}) }));
const reply = (done: string[], counts?: Record<string, number>) => ({
  data: { steps: steps(done, counts), doneCount: done.length, total: IDS.length },
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}{l.search}</div>; }
const view = () => render(
  <MemoryRouter initialEntries={['/store/s1/dashboard']}>
    <Routes>
      <Route path="/store/:storeId/*" element={<><TrafficSetupCard storeId="s1" /><Where /></>} />
    </Routes>
  </MemoryRouter>,
);

afterEach(() => { cleanup(); api.traffic.mockReset(); });

describe('TrafficSetupCard', () => {
  it('lists the steps with the real done count', async () => {
    api.traffic.mockResolvedValue(reply(['seo_basics', 'pixel']));
    view();
    expect(await screen.findByText('2 of 8 done')).toBeInTheDocument();
    expect(screen.getByText('Connect Google Search Console')).toBeInTheDocument();
    expect(screen.getByText(/Solvexo does not send visitors/)).toBeInTheDocument();
  });

  it('a done step shows View, not its action, and drops the long description', async () => {
    api.traffic.mockResolvedValue(reply(['seo_basics']));
    view();
    await screen.findByText('1 of 8 done');
    expect(screen.getByRole('button', { name: /^View$/ })).toBeInTheDocument();
    expect(screen.queryByText(/This is what people read on Google/)).not.toBeInTheDocument();
  });

  it('shows how many subscribers once there are some', async () => {
    api.traffic.mockResolvedValue(reply(['first_subscribers'], { first_subscribers: 14 }));
    view();
    expect(await screen.findByText('(14)')).toBeInTheDocument();
  });

  it('the button opens the right page', async () => {
    api.traffic.mockResolvedValue(reply([]));
    view();
    fireEvent.click(await screen.findByRole('button', { name: /Connect Google/ }));
    expect(screen.getByTestId('where')).toHaveTextContent('/store/s1/seo/search');
  });

  it('shows an error with Retry, never an empty card, and recovers', async () => {
    api.traffic.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(reply([]));
    view();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load these steps.');
    fireEvent.click(screen.getByRole('button', { name: /Retry/ }));
    await waitFor(() => expect(screen.getByText('0 of 8 done')).toBeInTheDocument());
  });

  it('renders nothing when every step is done', async () => {
    api.traffic.mockResolvedValue(reply(IDS));
    const { container } = view();
    await waitFor(() => expect(api.traffic).toHaveBeenCalled());
    await waitFor(() => expect(container.querySelector('button')).toBeNull());
  });

  it('can be collapsed', async () => {
    api.traffic.mockResolvedValue(reply([]));
    view();
    await screen.findByText('0 of 8 done');
    fireEvent.click(screen.getByRole('button', { name: /Get traffic/ }));
    expect(screen.queryByText('Connect Google Search Console')).not.toBeInTheDocument();
  });
});
