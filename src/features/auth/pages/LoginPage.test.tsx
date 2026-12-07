import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const auth = vi.hoisted(() => ({ apiLogin: vi.fn(), apiResendOtp: vi.fn() }));
vi.mock('@/api/services/auth', async (orig) => ({ ...(await orig<typeof import('@/api/services/auth')>()), ...auth }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }) }));

import { LoginPage } from './LoginPage';
import { AuthContext } from '@/api/services/auth';

window.matchMedia = ((q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;

// jsdom has no IntersectionObserver (used by the page's motion components)
class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
(globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = NoopObserver;

afterEach(() => { cleanup(); sessionStorage.clear(); localStorage.clear(); });

describe('LoginPage: account not verified', () => {
  it('sends a fresh code and opens the code page', async () => {
    auth.apiLogin.mockRejectedValue(new Error('Account not verified. Please verify OTP first'));
    auth.apiResendOtp.mockResolvedValue({ success: true, message: '', data: { userId: 'u1' } });
    render(
      <MemoryRouter initialEntries={['/login?step=password&new=1']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify-otp" element={<p>Code page</p>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByPlaceholderText(/email/i), { target: { value: 'seller@example.test' } });
    fireEvent.change(screen.getByPlaceholderText(/password/i), { target: { value: 'whatever-1A' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    const send = await screen.findByRole('button', { name: 'Send code and verify' });
    expect(screen.getByText(/We will send a new code to seller@example.test/)).toBeInTheDocument();
    fireEvent.click(send);
    await waitFor(() => expect(auth.apiResendOtp).toHaveBeenCalledWith({ email: 'seller@example.test', role: 'seller' }));
    expect(await screen.findByText('Code page')).toBeInTheDocument();
    expect(AuthContext.get()).toMatchObject({ email: 'seller@example.test', role: 'seller', flow: 'register' });
  });
});
