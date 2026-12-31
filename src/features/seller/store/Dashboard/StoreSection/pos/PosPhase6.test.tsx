import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/contexts/ToastContext';

const own = {
  storeId: 's1', status: 'draft', businessType: 'sole_proprietor', legalBusinessName: 'Sara Store', businessAddress: 'Lahore', contact: { name: 'Sara', designation: null, email: 's@x.pk', phone: '0300' },
  bankName: 'HBL', documents: [], requirements: { requiredDocuments: ['owner_cnic'], optionalDocuments: [], missingDocuments: ['owner_cnic'] },
  submittedAt: null, rejectionReason: null, digitalPaymentsEnabled: false, cnicMasked: '•••••••••4567', ntnMasked: null, ibanMasked: null, accountTitleSet: false,
};
const m = vi.hoisted(() => ({ kybApi: { mine: vi.fn(), save: vi.fn(), submit: vi.fn(), upload: vi.fn(), removeDocument: vi.fn() } }));
vi.mock('@/api/services/kyb', () => ({ kybApi: m.kybApi }));

import { PosKyb } from './PosKyb';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('business verification form', () => {
  it('sends the private numbers only when they are typed again', async () => {
    m.kybApi.mine.mockResolvedValue(own);
    m.kybApi.save.mockResolvedValue(own);
    render(<ToastProvider><PosKyb storeId="s1" /></ToastProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => expect(m.kybApi.save).toHaveBeenCalled());
    const draft = m.kybApi.save.mock.calls[0][1];
    expect(draft).not.toHaveProperty('cnic');
    expect(draft).not.toHaveProperty('iban');
    expect(draft.legalBusinessName).toBe('Sara Store');
  });

  it('cannot be edited once verified', async () => {
    m.kybApi.mine.mockResolvedValue({ ...own, status: 'verified' });
    render(<ToastProvider><PosKyb storeId="s1" /></ToastProvider>);
    await screen.findByText('Verified');
    expect(screen.queryByRole('button', { name: 'Send for review' })).toBeNull();
  });
});
