import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const post = vi.fn();
const get = vi.fn();
vi.mock('@/api/client', () => ({ default: { get: (...a: unknown[]) => get(...a), post: (...a: unknown[]) => post(...a) } }));
vi.mock('@/hooks/auth/useCan', () => ({ can: () => true }));

import { TicketsTab } from './TicketsTab';

const ticket = { id: 't1', code: 'TK-AAAA-BBBB-CCCC', seq: 1, productName: 'Gala', holder: null, startsAt: null, venue: null, status: 'used', usedAt: null };

describe('TicketsTab check-in', () => {
  afterEach(() => cleanup());
  beforeEach(() => {
    post.mockReset(); get.mockReset();
    get.mockResolvedValue({ items: [], total: 0 });
    delete (window as unknown as Record<string, unknown>).BarcodeDetector;
  });

  it('checks a typed code in and shows the result', async () => {
    post.mockResolvedValue({ result: 'ok', ticket });
    render(<TicketsTab storeId="s1" />);
    fireEvent.change(screen.getByLabelText(/ticket code/i), { target: { value: 'TK-AAAA-BBBB-CCCC' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    expect(await screen.findByText(/valid ticket/i)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/api/tickets/store/s1/check-in', { code: 'TK-AAAA-BBBB-CCCC' });
  });

  it('shows a refusal for a used ticket', async () => {
    post.mockResolvedValue({ result: 'already_used', ticket });
    render(<TicketsTab storeId="s1" />);
    fireEvent.change(screen.getByLabelText(/ticket code/i), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check in' }));
    await waitFor(() => expect(screen.getByText(/do not let them in/i)).toBeInTheDocument());
  });

  it('resends the e-mail for a ticket and tells the seller the outcome', async () => {
    get.mockResolvedValue({ items: [{ ...ticket, status: 'issued' }], total: 1 });
    post.mockResolvedValue({ result: 'sent' });
    render(<TicketsTab storeId="s1" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resend e-mail' }));
    expect(await screen.findByText(/sent again/i)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/api/digital/s1/tickets/t1/resend', {});
  });

  it('explains why a resend did not go out', async () => {
    get.mockResolvedValue({ items: [{ ...ticket, status: 'issued' }], total: 1 });
    post.mockResolvedValue({ result: 'disabled' });
    render(<TicketsTab storeId="s1" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resend e-mail' }));
    expect(await screen.findByText(/switched off/i)).toBeInTheDocument();
  });

  it('offers no resend for a void ticket', async () => {
    get.mockResolvedValue({ items: [{ ...ticket, status: 'void' }], total: 1 });
    render(<TicketsTab storeId="s1" />);
    await screen.findByText(/Void/);
    expect(screen.queryByRole('button', { name: 'Resend e-mail' })).toBeNull();
  });

  it('hides the camera button when the browser cannot scan', () => {
    render(<TicketsTab storeId="s1" />);
    expect(screen.queryByRole('button', { name: /scan with camera/i })).toBeNull();
  });
});
