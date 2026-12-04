import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { StoreData } from '@/api/services/store';

const api = vi.hoisted(() => ({
  progress: vi.fn(), plan: vi.fn(), stripe: vi.fn(), integrations: vi.fn(), zones: vi.fn(), personalization: vi.fn(), courses: vi.fn(), plans: vi.fn(),
}));
vi.mock('@/api/services/store', () => ({ apiGetSellerPersonalization: api.personalization }));
vi.mock('@/api/services/courses', () => ({ apiCountStoreCourses: api.courses }));
vi.mock('@/api/services/memberships', () => ({ apiCountStorePlans: api.plans }));
vi.mock('@/api/services/platformPlans', () => ({ apiGetOnboardingProgress: api.progress, apiGetStorePlatformPlan: api.plan }));
vi.mock('@/api/services/stripeConnect', () => ({ apiGetStripeConnectStatus: api.stripe }));
vi.mock('@/api/services/integrations', () => ({ apiListStoreIntegrations: api.integrations }));
vi.mock('@/api/services/shipping', () => ({ apiListStoreShippingZones: api.zones }));

import { SetupGuideCard } from './SetupGuideCard';

const setup = (integrations: unknown, store: Partial<StoreData> = {}, personalization?: unknown, courseCount?: number, planCount?: number) => {
  if (planCount !== undefined) api.plans.mockResolvedValue(planCount);
  else api.plans.mockRejectedValue(new Error('forbidden'));
  // Without personalization the guide falls back to the classic single "Add your first product" task.
  if (personalization) api.personalization.mockResolvedValue({ data: personalization });
  else api.personalization.mockRejectedValue(new Error('unavailable'));
  if (courseCount !== undefined) api.courses.mockResolvedValue(courseCount);
  else api.courses.mockRejectedValue(new Error('forbidden'));
  api.progress.mockResolvedValue({ data: { hasPlatformPaymentMethod: false } });
  api.plan.mockResolvedValue({ data: { status: 'trialing', trialEndsAt: '2099-01-01' } });
  api.stripe.mockResolvedValue({ data: { chargesEnabled: false } });
  api.zones.mockResolvedValue({ data: [] });
  api.integrations.mockResolvedValue({ data: integrations });
  render(
    <MemoryRouter initialEntries={['/store/s1/dashboard']}>
      <Routes>
        <Route path="/store/s1/dashboard" element={<SetupGuideCard storeId="s1" totalProducts={0} store={{ customDomain: null, ...store } as unknown as StoreData} />} />
        <Route path="/store/s1/settings/domains" element={<p>domains tab</p>} />
        <Route path="/store/s1/settings/verification" element={<p>verification tab</p>} />
      </Routes>
    </MemoryRouter>,
  );
};

afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); });

describe('SetupGuideCard', () => {
  it('counts a non-Stripe gateway switched on at checkout as payments set up', async () => {
    setup({ payment: [{ provider: 'safepay', status: 'connected', isEnabledForCheckout: true }], manualMethods: [] });
    expect(await screen.findByText('1 of 7 done')).toBeInTheDocument();
  });

  it('counts an active transfer method, but not a connected gateway left off at checkout', async () => {
    setup({ payment: [{ provider: 'safepay', status: 'connected', isEnabledForCheckout: false }], manualMethods: [{ id: 'm', isActive: true }] });
    expect(await screen.findByText('1 of 7 done')).toBeInTheDocument();
  });

  it('leaves payments open with nothing connected, and opens the Domains tab', async () => {
    setup({ payment: [], manualMethods: [] });
    expect(await screen.findByText('0 of 7 done')).toBeInTheDocument();
    expect(screen.getByText(/Cash on Delivery is already on/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Set up domain/ }));
    expect(await screen.findByText('domains tab')).toBeInTheDocument();
  });

  it('adds a "Verify your business" task that opens the verification tab', async () => {
    setup({ payment: [], manualMethods: [] });
    expect(await screen.findByText('Verify your business')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Verify now/ }));
    expect(await screen.findByText('verification tab')).toBeInTheDocument();
  });

  it('counts the verification task as done only once the store is verified', async () => {
    setup({ payment: [], manualMethods: [] }, { verificationStatus: 'verified' });
    expect(await screen.findByText('1 of 7 done')).toBeInTheDocument();
  });

  it('shows the review state while verification is pending', async () => {
    setup({ payment: [], manualMethods: [] }, { verificationStatus: 'pending' });
    expect(await screen.findByText('0 of 7 done')).toBeInTheDocument();
    expect(screen.getByText(/Solvexo is reviewing/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /View status/ })).toBeInTheDocument();
  });

  const caps = [{ id: 'pos', status: 'separate_app' }];
  const none = { payment: [], manualMethods: [] };

  it('creator: replaces the generic task with a first DIGITAL product task, and puts it first after billing', async () => {
    setup(none, {}, { focusTasks: [{ id: 'first_product_digital', done: false }], recommendedApps: [], capabilities: caps });
    expect(await screen.findByText('0 of 7 done')).toBeInTheDocument();
    expect(screen.getByText('Add your first digital product')).toBeInTheDocument();
    expect(screen.queryByText('Add your first product')).not.toBeInTheDocument();
    const labels = screen.getAllByRole('paragraph').map(p => p.textContent);
    expect(labels.indexOf('Add your first digital product')).toBeLessThan(labels.indexOf('Choose your store design'));
  });

  it('software and key sellers: license-key and key-stock tasks come from real product counts', async () => {
    const p = { focusTasks: [{ id: 'first_product_digital', done: true }, { id: 'enable_license_keys', done: true }, { id: 'load_key_stock', done: false }], recommendedApps: [], capabilities: caps };
    setup(none, {}, p);
    expect(await screen.findByText('Give buyers a license key')).toBeInTheDocument();
    expect(screen.getByText('Load your keys or voucher codes')).toBeInTheDocument();
    expect(screen.getByText('2 of 9 done')).toBeInTheDocument();
  });

  it('membership sellers: the plan task is done from the real plan count and skipped when the count is unavailable', async () => {
    const p = { focusTasks: [{ id: 'first_membership_plan', done: null }], recommendedApps: [], capabilities: caps };
    setup(none, {}, p, undefined, 1);
    expect(await screen.findByText('Create your first membership plan')).toBeInTheDocument();
    expect(screen.getByText('1 of 7 done')).toBeInTheDocument();
    cleanup();
    setup(none, {}, p); // plans API rejected (e.g. staff without members.manage)
    expect(await screen.findByText('0 of 7 done')).toBeInTheDocument();
    expect(screen.queryByText('Create your first membership plan')).not.toBeInTheDocument();
  });

  it('educator: the course task is done from the real course count, and is skipped when the count is unavailable', async () => {
    const p = { focusTasks: [{ id: 'first_course', done: null }, { id: 'first_product_digital', done: false }], recommendedApps: [], capabilities: caps };
    setup(none, {}, p, 2);
    expect(await screen.findByText('1 of 8 done')).toBeInTheDocument();
    expect(screen.getByText('Create your first course')).toBeInTheDocument();
    cleanup();
    setup(none, {}, p); // course API rejected (e.g. staff without courses.manage)
    expect(await screen.findByText('0 of 7 done')).toBeInTheDocument();
    expect(screen.queryByText('Create your first course')).not.toBeInTheDocument();
  });

  it('brand: suggests the separate POS app without counting it as a task', async () => {
    setup(none, {}, { focusTasks: [{ id: 'first_product_physical', done: false }], recommendedApps: [{ id: 'pos', reason: 'seller_type' }], capabilities: caps });
    expect(await screen.findByText('Selling in person?')).toBeInTheDocument();
    expect(screen.getByText(/separate Android app/)).toBeInTheDocument();
    expect(screen.getByText('0 of 7 done')).toBeInTheDocument();
  });
});
