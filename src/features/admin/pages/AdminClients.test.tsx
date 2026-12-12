import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { SellerRow } from '@/api/services/users/adminUsers';

const api = vi.hoisted(() => ({ apiGetAdminUsersStats: vi.fn(), apiListAdminUsers: vi.fn() }));
vi.mock('@/api/services/users/adminUsers', async (orig) => ({ ...(await orig<typeof import('@/api/services/users/adminUsers')>()), ...api }));
vi.mock('@/hooks/auth/useCan', () => ({ can: () => true }));
vi.mock('@/components/comman/ui/AdminPageHeader', () => ({ AdminPageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
vi.mock('./clients/MerchantHealthTab', () => ({ MerchantHealthTab: () => null }));
vi.mock('./AdminModeration', () => ({ AdminModeration: () => null }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));

import { AdminClients } from './AdminClients';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const row = (over: Partial<SellerRow>): SellerRow => ({
  id: 'se1', name: 'Bilal Ahmed', email: 'bilal.glow@example.com', status: 'active',
  createdAt: '2026-11-02T10:00:00Z', storeCount: 1, country: 'PK', hasNtn: false, ntn: null,
  verificationStatus: 'not_started', riskLevel: 'high', ...over,
});

const setup = (items: SellerRow[]) => {
  api.apiGetAdminUsersStats.mockResolvedValue({ success: true, data: { totalBuyers: 10, activeSellerAccounts: 2, suspended: 0 } });
  api.apiListAdminUsers.mockResolvedValue({ success: true, data: { items, total: items.length, page: 1, limit: 25 } });
  return render(<MemoryRouter initialEntries={['/admin/clients']}><AdminClients /></MemoryRouter>);
};

describe('AdminClients', () => {
  it('lists an account that has no name yet (signed up by e-mail code only) instead of crashing', async () => {
    setup([
      row({}),
      // What the API returns for such an account: `name` is missing, not an empty string.
      row({ id: 'se2', name: undefined as unknown as string, email: 'nameless@example.com', riskLevel: null, verificationStatus: null }),
    ]);
    // The table renders each row twice (desktop table + narrow-screen cards), hence the *All* queries.
    expect((await screen.findAllByText('Bilal Ahmed')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('BA').length).toBeGreaterThan(0);
    // The nameless row shows its e-mail in place of the name, and initials taken from the e-mail.
    expect(screen.getAllByText('nameless@example.com').length).toBeGreaterThan(1);
    expect(screen.getAllByText('NE').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Something went wrong/)).not.toBeInTheDocument();
  });
});
