import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MetaCapiStatus } from '@/api/services/trackingPixels';

const api = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn(), clear: vi.fn() }));
vi.mock('@/api/services/trackingPixels', () => ({ apiGetMetaCapi: api.get, apiSaveMetaCapi: api.save, apiClearMetaCapi: api.clear }));

import { MetaCapiCard } from './MetaCapiCard';

const status = (over: Partial<MetaCapiStatus> = {}): MetaCapiStatus => ({ enabled: false, hasToken: false, tokenLast4: null, testEventCode: null, hasPixelId: true, last7Days: { sent: 0, failed: 0 }, lastError: null, ...over });
afterEach(() => { cleanup(); api.get.mockReset(); api.save.mockReset(); api.clear.mockReset(); });

describe('MetaCapiCard', () => {
  it('starts Off, and cannot be switched on before a token is saved', async () => {
    api.get.mockResolvedValue({ data: status() });
    render(<MetaCapiCard storeId="s1" hasPixelId />);
    expect(await screen.findByText('Off')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Switch on' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('saves the pasted token, then clears the field and shows only the last 4 characters', async () => {
    api.get.mockResolvedValue({ data: status() });
    api.save.mockResolvedValue({ data: status({ hasToken: true, tokenLast4: 'abcd' }) });
    render(<MetaCapiCard storeId="s1" hasPixelId />);
    const field = await screen.findByLabelText('Access token');
    fireEvent.change(field, { target: { value: 'EAAB-secret-token-1234567890abcd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledWith('s1', { accessToken: 'EAAB-secret-token-1234567890abcd', testEventCode: '' }));
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect((screen.getByLabelText('Access token') as HTMLInputElement).value).toBe('');
    expect(screen.getByLabelText('Access token')).toHaveAttribute('placeholder', expect.stringContaining('abcd'));
    expect(screen.getByRole('button', { name: 'Switch on' })).toBeEnabled();
  });

  it('switching on sends enabled:true and shows test mode when a test code is set', async () => {
    api.get.mockResolvedValue({ data: status({ hasToken: true, tokenLast4: 'abcd', testEventCode: 'TEST1' }) });
    api.save.mockResolvedValue({ data: status({ enabled: true, hasToken: true, tokenLast4: 'abcd', testEventCode: 'TEST1', last7Days: { sent: 3, failed: 1 }, lastError: 'Invalid token' }) });
    render(<MetaCapiCard storeId="s1" hasPixelId />);
    fireEvent.click(await screen.findByRole('button', { name: 'Switch on' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledWith('s1', { enabled: true }));
    expect(await screen.findByText('On (test mode)')).toBeInTheDocument();
    expect(screen.getByText(/3 sent, 1 failed/)).toBeInTheDocument();
    expect(screen.getByText(/Last error: Invalid token/)).toBeInTheDocument();
  });

  it('warns and blocks switching on when the pixel id is missing', async () => {
    api.get.mockResolvedValue({ data: status({ hasToken: true, tokenLast4: 'abcd', hasPixelId: false }) });
    render(<MetaCapiCard storeId="s1" hasPixelId={false} />);
    expect(await screen.findByText(/Add and save your Facebook Pixel ID/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Switch on' })).toBeDisabled();
  });

  it('shows the server message when saving fails, and keeps what was typed', async () => {
    api.get.mockResolvedValue({ data: status() });
    api.save.mockRejectedValue({ response: { data: { message: 'That does not look like a Meta access token.' } } });
    render(<MetaCapiCard storeId="s1" hasPixelId />);
    const field = await screen.findByLabelText('Access token');
    fireEvent.change(field, { target: { value: 'nope-nope-nope-nope-nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/does not look like a Meta access token/);
    expect((screen.getByLabelText('Access token') as HTMLInputElement).value).toBe('nope-nope-nope-nope-nope');
  });

  it('a load error offers Retry instead of an empty card', async () => {
    api.get.mockRejectedValueOnce(new Error('boom')).mockResolvedValue({ data: status() });
    render(<MetaCapiCard storeId="s1" hasPixelId />);
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Off')).toBeInTheDocument();
  });

  it('removing the token calls clear', async () => {
    api.get.mockResolvedValue({ data: status({ enabled: true, hasToken: true, tokenLast4: 'abcd' }) });
    api.clear.mockResolvedValue({ data: status() });
    render(<MetaCapiCard storeId="s1" hasPixelId />);
    fireEvent.click(await screen.findByRole('button', { name: 'Remove token' }));
    await waitFor(() => expect(api.clear).toHaveBeenCalledWith('s1'));
    expect(await screen.findByText('Token removed and switched off.')).toBeInTheDocument();
  });
});
