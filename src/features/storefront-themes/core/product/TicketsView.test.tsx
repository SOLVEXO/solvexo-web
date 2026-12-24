import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';

const get = vi.fn();
let token: string | null = 'tok';
vi.mock('@/api/client', () => ({ default: { get: (...a: unknown[]) => get(...a) } }));
vi.mock('@/api/services/auth', () => ({ TokenStorage: { getToken: () => token } }));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1' } }) }));
vi.mock('qrcode', () => ({ default: { toDataURL: async (code: string) => `data:image/png;base64,${code}` } }));

import { TicketsView, type TicketsKit } from './TicketsView';

const box = (name: string) => ({ children }: { children?: ReactNode }) => <div data-kit={name}>{children}</div>;
const kit: TicketsKit = {
  Page: box('page'), PageTitle: box('title'), Card: box('card'),
  Notice: ({ children }) => <p role="alert">{children}</p>,
  EmptyState: ({ title, action }) => <div data-kit="empty">{title}{action}</div>,
  ErrorState: ({ message, onRetry }) => <div data-kit="error">{message}<button onClick={onRetry}>retry</button></div>,
  SkeletonBlock: () => <div data-kit="skeleton" />,
  StatusPill: ({ children }) => <span data-kit="pill">{children}</span>,
  PillButton: ({ children, onClick, disabled }) => <button onClick={onClick} disabled={disabled}>{children}</button>,
};

const row = (o: Record<string, unknown>) => ({ id: 'a', code: 'TK-AAAA-BBBB-CCCC', seq: 1, productName: 'Concert', holder: null, startsAt: null, venue: 'Hall', seat: 'A:1:2', status: 'issued', ...o });
const wrap = () => render(<MemoryRouter><TicketsView kit={kit} /></MemoryRouter>);

beforeEach(() => { get.mockReset(); token = 'tok'; });
afterEach(cleanup);

describe('TicketsView', () => {
  it('asks a signed-out visitor to sign in and never calls the API', () => {
    token = null;
    wrap();
    expect(screen.getByText(/sign in to see your tickets/i)).toBeTruthy();
    expect(get).not.toHaveBeenCalled();
  });

  it('shows a valid ticket with its code, seat, status and a PDF button', async () => {
    get.mockResolvedValueOnce([row({})]);
    wrap();
    expect(await screen.findByText('Concert')).toBeTruthy();
    expect(screen.getByText('TK-AAAA-BBBB-CCCC')).toBeTruthy();
    expect(screen.getByText('A:1:2')).toBeTruthy();
    expect(screen.getByText('Valid')).toBeTruthy();
    expect(screen.getByRole('button', { name: /download pdf/i })).toBeTruthy();
    await waitFor(() => expect(screen.getByAltText(/QR code for ticket TK-AAAA-BBBB-CCCC/)).toBeTruthy());
  });

  it('does not offer a PDF or QR for a refunded ticket', async () => {
    get.mockResolvedValueOnce([row({ status: 'void' })]);
    wrap();
    expect(await screen.findByText('Cancelled (refunded)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /download/i })).toBeNull();
    expect(screen.queryByAltText(/QR code/)).toBeNull();
  });

  it('says so when there are no tickets', async () => {
    get.mockResolvedValueOnce([]);
    wrap();
    expect(await screen.findByText(/no tickets yet/i)).toBeTruthy();
  });

  it('shows an error with retry when loading fails', async () => {
    get.mockRejectedValueOnce(new Error('boom'));
    wrap();
    expect(await screen.findByRole('button', { name: 'retry' })).toBeTruthy();
  });
});
