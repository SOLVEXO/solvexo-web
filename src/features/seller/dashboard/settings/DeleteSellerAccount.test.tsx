import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DeleteSellerAccount } from './DeleteSellerAccount';
import * as api from '@/api/services/accountDeletion';

vi.mock('@/api/services/accountDeletion', () => ({
  apiAccountDeletionStatus: vi.fn(), apiRequestAccountDeletion: vi.fn(), apiCancelAccountDeletion: vi.fn(),
  apiEmailDeletionCode: vi.fn(), apiConfirmDeletionCode: vi.fn(),
}));

const status = (extra: Partial<api.AccountDeletionStatus> = {}) => vi.mocked(api.apiAccountDeletionStatus).mockResolvedValue({
  success: true, message: '', data: { pending: false, requestedAt: null, scheduledFor: null, graceDays: 30, hasPassword: true, ...extra },
});
const ok = { success: true, message: '', data: null };

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('DeleteSellerAccount', () => {
  it('asks for the password before scheduling the deletion', async () => {
    status();
    vi.mocked(api.apiRequestAccountDeletion).mockResolvedValue(ok);
    const onDeleted = vi.fn();
    render(<DeleteSellerAccount email="a@b.co" onDeleted={onDeleted} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete My Account' }));
    const confirm = screen.getByRole('button', { name: 'Delete Account' });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Your password'), { target: { value: 'secret' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(api.apiRequestAccountDeletion).toHaveBeenCalledWith('secret');
  });

  it('uses an emailed code for an account without a password', async () => {
    status({ hasPassword: false });
    vi.mocked(api.apiEmailDeletionCode).mockResolvedValue(ok);
    vi.mocked(api.apiConfirmDeletionCode).mockResolvedValue(ok);
    const onDeleted = vi.fn();
    render(<DeleteSellerAccount email="a@b.co" onDeleted={onDeleted} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete My Account' }));
    fireEvent.click(screen.getByRole('button', { name: 'Email me a code' }));
    fireEvent.change(await screen.findByLabelText('Code from your email'), { target: { value: ' 123456 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(api.apiConfirmDeletionCode).toHaveBeenCalledWith('a@b.co', '123456');
  });

  it('offers to keep an account that is already scheduled for deletion', async () => {
    status({ pending: true, scheduledFor: '2027-01-30T00:00:00.000Z' });
    vi.mocked(api.apiCancelAccountDeletion).mockResolvedValue(ok);
    render(<DeleteSellerAccount email="a@b.co" onDeleted={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Keep my account' }));
    await waitFor(() => expect(api.apiCancelAccountDeletion).toHaveBeenCalled());
  });
});
