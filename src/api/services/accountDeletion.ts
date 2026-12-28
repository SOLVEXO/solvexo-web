import client from '@/api/client';

// The safe seller account-deletion flow: identity check, a grace period, billing stopped, and it can be undone.
const BASE = '/api/seller/account-deletion';
const PUBLIC_BASE = '/api/public/account-deletion';

export interface AccountDeletionStatus {
  pending: boolean;
  requestedAt: string | null;
  scheduledFor: string | null;
  graceDays: number;
  hasPassword: boolean;
}

interface Res<T> { success: boolean; message: string; data: T }

export const apiAccountDeletionStatus = () => client.get<never, Res<AccountDeletionStatus>>(BASE);
export const apiRequestAccountDeletion = (password: string) => client.post<never, Res<unknown>>(BASE, { password });
export const apiCancelAccountDeletion = () => client.post<never, Res<unknown>>(`${BASE}/cancel`);
/** Accounts without a password (Google sign-up) prove ownership with a code sent to their email. */
export const apiEmailDeletionCode = (email: string) => client.post<never, Res<unknown>>(`${PUBLIC_BASE}/request-otp`, { email });
export const apiConfirmDeletionCode = (email: string, otp: string) => client.post<never, Res<unknown>>(`${PUBLIC_BASE}/confirm`, { email, otp });
