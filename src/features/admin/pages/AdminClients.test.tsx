import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { SellerRow } from '@/api/services/users/adminUsers';

const row = (o: Partial<SellerRow> = {}): SellerRow => ({
  id: 's1', name: 'Ayesha Khan', email: 'ayesha@example.com', status: 'active', createdAt: '2026-11-01T00:00:00Z', storeCount: 1,
  phone: null, country: 'PK', hasNtn: false, ntn: null, verificationStatus: 'not_started', riskLevel: 'low', dueAt: null, sells: null,
  ...o,
} as SellerRow);

let items: SellerRow[] = [];
vi.mock('@/hooks/admin/useAdminUsers', () => ({
  useAdminUsersStats: () => ({ data: { totalBuyers: 1, activeSellerAccounts: 2, suspended: 0 }, loading: false, error: null, refetch: () => {} }),
  useAdminUsersList: () => ({ data: { items, total: items.length }, loading: false, error: null, refetch: () => {} }),
}));
vi.mock('./clients/MerchantHealthTab', () => ({ MerchantHealthTab: () => null }));
vi.mock('@/components/comman/ui/NotificationBell', () => ({ NotificationBell: () => null, default: () => null }));
vi.mock('@/components/comman/ui/ProfileAvatar', () => ({ ProfileAvatar: () => null, default: () => null }));
vi.mock('./AdminModeration', () => ({ AdminModeration: () => null }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }));

import { AdminClients } from './AdminClients';

afterEach(cleanup);

describe('Clients Manage', () => {
  it('lists a client with no name (an Apple sign-in that shared none) instead of breaking the page', () => {
    items = [row(), row({ id: 's2', name: null, email: 'noname@privaterelay.appleid.com' })];
    render(<MemoryRouter><AdminClients /></MemoryRouter>);
    expect(screen.getAllByText('Ayesha Khan').length).toBeGreaterThan(0);
    expect(screen.getAllByText('No name').length).toBeGreaterThan(0);
    expect(screen.getAllByText('noname@privaterelay.appleid.com').length).toBeGreaterThan(0);
  });
});
