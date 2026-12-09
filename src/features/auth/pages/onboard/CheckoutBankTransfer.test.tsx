import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { BankPayment, BankTransferOverview } from '@/api/services/planBankTransfer';
import type { PlatformPlan } from '@/api/services/platformPlans';

const api = { overview: vi.fn(), request: vi.fn(), cancel: vi.fn(), retry: vi.fn(), submitReceipt: vi.fn() };
vi.mock('@/api/services/planBankTransfer', async (orig) => ({ ...(await orig<object>()), planBankTransferApi: () => api }));
vi.mock('@/api/services/platformPlans', async (orig) => ({
  ...(await orig<object>()),
  apiCreateOnboardingSetupIntent: vi.fn(() => new Promise(() => {})),
  apiConfirmOnboardingPaymentMethod: vi.fn(),
}));
// No Stripe key in tests: the card side shows "card setup isn't available", which is enough here.
vi.mock('./StripeCardSetup', () => ({ isStripeConfigured: () => false, StripeCardSetup: () => null }));
vi.mock('@/components/comman/PlatformTaxNote', () => ({ PlatformTaxNote: () => null }));

import { OnboardingCheckoutPage } from './OnboardingCheckout';

const plan = {
  _id: 'basic', name: 'Basic', sortOrder: 1, isFree: false, isCustomPricing: false, monthlyPriceUSD: 6, yearlyPriceUSD: 60, trialDays: 7,
  featureBullets: [], limits: { customDomainAllowed: false }, status: 'active', isPubliclyVisible: true, createdAt: '', updatedAt: '',
  introOfferEnabled: false, introPriceUSD: null, introDurationCycles: null, gracePeriodDays: 3,
} as unknown as PlatformPlan;

const account = { accountTitle: 'SOLVEXO', bankName: 'Faysal Bank', iban: 'PK06FAYS0000000000000000', accountNumber: '', qrImageUrl: null };
const payment = (o: Partial<BankPayment> = {}): BankPayment => ({
  _id: 'p1', platformPlanId: 'basic', planName: 'Basic', amountPKR: 1660, reference: 'SVX-4821', status: 'awaiting_receipt', problems: [],
  provisionalUntil: null, paidUpTo: null, rejectReason: null, submittedAt: null, createdAt: '2026-12-07T09:00:00Z', ...o,
});
const overview = (o: Partial<Extract<BankTransferOverview, { available: true }>> = {}): BankTransferOverview => ({
  available: true, account, plans: [{ platformPlanId: 'basic', name: 'Basic', monthlyPKR: 1660 }], provisionalDays: 3, open: null, history: [], ...o,
});

const mount = (bankTransfer: Parameters<typeof OnboardingCheckoutPage>[0]['bankTransfer']) => render(
  <OnboardingCheckoutPage
    plans={[plan]} selectedPlanId="basic" billing="monthly" paidPlanId={null} trialDurationDays={7}
    onSubscribe={async () => {}} onContinue={() => {}} onViewPlans={() => {}} bankTransfer={bankTransfer}
  />,
);

afterEach(cleanup);
beforeEach(() => { Object.values(api).forEach(f => f.mockReset()); });

describe('Checkout: pay by bank transfer', () => {
  it('has no bank option when the store cannot pay by bank transfer', async () => {
    api.overview.mockResolvedValue({ available: false });
    mount({ storeId: 's1', onPaid: () => {} });
    await waitFor(() => expect(api.overview).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /Bank transfer/ })).toBeNull();
  });

  it('shows the PKR price, gets the payment details and opens the plan once the receipt is accepted', async () => {
    api.overview.mockResolvedValueOnce(overview()).mockResolvedValue(overview({ open: payment() }));
    api.request.mockResolvedValue(payment());
    api.submitReceipt.mockResolvedValue({ ...payment({ status: 'provisional' }), accepted: true });
    const onPaid = vi.fn();
    mount({ storeId: 's1', onPaid });

    fireEvent.click(await screen.findByRole('button', { name: /Bank transfer/ }));
    expect(screen.getByText('Rs 1,660 for one month of Basic')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Get payment details' }));
    await waitFor(() => expect(api.request).toHaveBeenCalledWith('basic'));

    expect(await screen.findByText('SVX-4821')).toBeTruthy();
    expect(screen.getByText('PK06FAYS0000000000000000')).toBeTruthy();
    const file = new File(['x'], 'receipt.png', { type: 'image/png' });
    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit receipt' }));
    await waitFor(() => expect(onPaid).toHaveBeenCalledWith('basic', 's1'));
  });

  it('asks for the intro price while the plan\'s intro offer applies, and says what comes after', async () => {
    const intro = { amountPKR: 280, month: 1, of: 3 };
    api.overview.mockResolvedValueOnce(overview({ plans: [{ platformPlanId: 'basic', name: 'Basic', monthlyPKR: 1660, intro }] }))
      .mockResolvedValue(overview({ open: payment({ amountPKR: 280, intro: { month: 1, of: 3, fullPKR: 1660 } }) }));
    api.request.mockResolvedValue(payment({ amountPKR: 280, intro: { month: 1, of: 3, fullPKR: 1660 } }));
    mount({ storeId: 's1', onPaid: () => {} });

    fireEvent.click(await screen.findByRole('button', { name: /Bank transfer/ }));
    expect(screen.getByText('Rs 280')).toBeTruthy();
    expect(screen.getByText('Intro offer: Rs 280 a month for 3 months of Basic, then Rs 1,660 a month. You pay one month at a time.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Get payment details' }));
    expect(await screen.findByText('Intro offer, month 1 of 3. Then Rs 1,660 a month.')).toBeTruthy();
  });

  it('creates the onboarding store first, then gets the payment details', async () => {
    api.request.mockResolvedValue(payment());
    const ensureStore = vi.fn(async () => 'new-store');
    mount({ storeId: null, ensureStore, onPaid: () => {} });

    fireEvent.click(screen.getByRole('button', { name: /Bank transfer/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Get payment details' }));
    await waitFor(() => expect(api.request).toHaveBeenCalledWith('basic'));
    expect(ensureStore).toHaveBeenCalledWith('basic');
  });

  it('opens on a transfer already under way', async () => {
    api.overview.mockResolvedValue(overview({ open: payment() }));
    mount({ storeId: 's1', onPaid: () => {} });
    expect(await screen.findByText('SVX-4821')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Bank transfer/ }).getAttribute('aria-pressed')).toBe('true');
  });
});
