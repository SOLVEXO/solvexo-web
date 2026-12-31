import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/contexts/ToastContext';

const m = vi.hoisted(() => {
  const settings = {
    receipt: { showLogo: true, showStoreAddress: true, showTaxId: true, showTaxBreakdown: true, showQr: true, showCashierName: true, showCustomerName: true, showLoyaltyBalance: true, showBarcode: false, defaultPaperWidth: 80, promoText: null, header: null, footer: null, logoUrl: null },
    alerts: { lowStock: true, expiringLots: true, largeRefund: true, cashVariance: true, attendanceAnomalies: true, unsyncedSales: true, sealFailure: true, priceDifferences: true },
    security: { autoLockMinutes: 5, lockOnBackground: false, requirePinForReprint: false, hideCostsFromManagers: false, blockSalesAtZeroStock: false },
    connectors: { emailReceipts: false, smsReceipts: false, cardExternalTerminal: false, cardGateway: false, fiscal: false, raastDisabled: false },
    priceDifference: { percent: 5, fixedMinor: 10000, currency: 'PKR', currencyExponent: 2 },
    receiptLinks: { days: 30, custom: null, minDays: 30, since: null },
    timeZone: 'Asia/Karachi', canEdit: true,
  };
  return {
    posStore: {
      settings: vi.fn(async () => settings),
      updateSettings: vi.fn(async () => settings),
      setTimeZone: vi.fn(async () => ({ timeZone: 'Asia/Karachi' })),
      connectors: vi.fn(async () => ({ cardGateway: { provider: null, testMode: false, configured: false }, fiscal: { provider: null, testMode: false, configured: false }, raast: null })),
      fleet: vi.fn(async () => ({ newestVersion: '1.0.5', summary: { total: 1, online: 1, outdated: 1, queued: 3 }, devices: [{ id: 'd1', name: 'Counter tablet', status: 'active', appVersion: '1.0.4', appBuild: null, osVersion: null, lastSeenAt: null, online: true, queueSize: 3, lastEmployeeName: 'Ali', location: null, outdated: true, logoutPending: false }] })),
      remoteSignOut: vi.fn(async () => ({})),
    },
    posWeb: {
      devices: vi.fn(async () => [{ _id: 'd1', name: 'Counter tablet', platform: 'android', registerId: 'r1', status: 'active', lastSeenAt: null, lastIp: null }]),
      registers: vi.fn(async () => []),
    },
  };
});
vi.mock('@/api/services/posStore', () => ({ posStore: m.posStore }));
vi.mock('@/api/services/posWeb', async (orig) => ({ ...(await orig<typeof import('@/api/services/posWeb')>()), posWeb: m.posWeb }));

import { PosSecurity } from './PosSecurity';
import { PosDevices } from './PosDevices';
import { changedKeys, toMinor } from './posSettingsDiff';

const wrap = (ui: ReactNode) => render(<ToastProvider>{ui}</ToastProvider>, { wrapper: MemoryRouter });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('POS settings changes', () => {
  it('sends only what changed', () => {
    expect(changedKeys({ a: true, b: 1 }, { a: true, b: 2 })).toEqual({ b: 2 });
    expect(changedKeys({ a: true }, { a: true })).toBeUndefined();
    expect(toMinor('12.5', 2)).toBe(1250);
    expect(toMinor('', 2)).toBeNull();
    expect(toMinor('-1', 2)).toBeNull();
  });

  it('asks before saving, then patches just the switched setting', async () => {
    wrap(<PosSecurity storeId="s1" connectors />);
    fireEvent.click(await screen.findByRole('switch', { name: 'Hide costs from managers' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(m.posStore.updateSettings).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    await waitFor(() => expect(m.posStore.updateSettings).toHaveBeenCalledWith('s1', { security: { hideCostsFromManagers: true } }));
    expect(m.posStore.setTimeZone).not.toHaveBeenCalled();
  });
});

describe('POS devices for the owner', () => {
  it('shows the fleet facts and signs out only after confirming', async () => {
    wrap(<PosDevices storeId="s1" fleet />);
    expect((await screen.findAllByText('Outdated'))[0]).toBeTruthy();
    expect(screen.getByText(/3 sales waiting to sync/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Remote sign-out' })[0]);
    expect(m.posStore.remoteSignOut).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(m.posStore.remoteSignOut).toHaveBeenCalledWith('s1', 'd1'));
  });

  it('without the fleet capability it never calls the fleet route', async () => {
    wrap(<PosDevices storeId="s1" fleet={false} />);
    expect((await screen.findAllByText('Counter tablet'))[0]).toBeTruthy();
    expect(m.posStore.fleet).not.toHaveBeenCalled();
  });
});
