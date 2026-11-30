import { describe, it, expect } from 'vitest';
import type { EntitlementsSummary } from '@/api/services/platformPlans';
import { entitlementForPath } from '@/components/layouts/StoreLayout';
import { hasNavEntitlement, visibleNavForUser } from '@/components/layouts/navConfig';
import { planGateFor } from '@/components/layouts/planGate';
import { activePosTab, visiblePosTabs } from './posTabs';
import { money, statusLabel } from './posFormat';

const ent = (over: Record<string, unknown>) => ({ currentPlanName: 'Basic', ...over }) as unknown as EntitlementsSummary;
const BASIC = ent({ posAllowed: { allowed: false, requiredPlan: 'Grow' } });
const GROW = ent({ posAllowed: { allowed: true, requiredPlan: null } });
const ids = (nav: ReturnType<typeof visibleNavForUser>) => nav.flatMap((g) => g.items.map((i) => i.id));

describe('POS is part of the plan: Basic sees nothing', () => {
  it('the sidebar item is hidden on Basic and shown from Grow up', () => {
    expect(ids(visibleNavForUser({ role: 'seller' }, BASIC))).not.toContain('pos');
    expect(ids(visibleNavForUser({ role: 'seller' }, GROW))).toContain('pos');
  });

  it('the URL is blocked on Basic with the plan that unlocks it, and open on Grow', () => {
    expect(entitlementForPath('pos')).toBe('posAllowed');
    expect(planGateFor(BASIC, 'posAllowed')).toEqual({ blocked: true, requiredPlan: 'Grow' });
    expect(planGateFor(GROW, 'posAllowed').blocked).toBe(false);
  });

  it('while the plan is still loading nothing is hidden and nothing flashes an upgrade page', () => {
    expect(hasNavEntitlement(null, 'posAllowed')).toBe(true);
    expect(planGateFor(null, 'posAllowed').blocked).toBe(false);
  });

  it('a staff member sees POS only with pos.view, and still not on Basic', () => {
    expect(ids(visibleNavForUser({ role: 'staff', permissions: ['orders.view'] }, GROW))).not.toContain('pos');
    expect(ids(visibleNavForUser({ role: 'staff', permissions: ['pos.view'] }, GROW))).toContain('pos');
    expect(ids(visibleNavForUser({ role: 'staff', permissions: ['pos.view'] }, BASIC))).not.toContain('pos');
  });
});

describe('POS tabs follow the role', () => {
  const only = (...granted: string[]) => (p: string) => granted.includes(p);
  it('the owner sees every tab', () => {
    expect(visiblePosTabs(() => true).map((t) => t.id)).toEqual(['overview', 'sales', 'shifts', 'cash', 'customers', 'people', 'attendance', 'catalog', 'reports', 'settings']);
  });
  it('a staff member with only pos.view has no reports and no settings', () => {
    expect(visiblePosTabs(only('pos.view')).map((t) => t.id)).toEqual(['overview', 'sales', 'shifts', 'customers', 'people']);
  });
  it('a role with no POS permission gets no tabs', () => {
    expect(visiblePosTabs(only('orders.view'))).toEqual([]);
  });
  it('a tab that disappears falls back to the first visible one', () => {
    const v = visiblePosTabs(only('pos.view'));
    expect(activePosTab('reports', v)).toBe('overview');
    expect(activePosTab('sales', v)).toBe('sales');
  });
});

describe('POS formatting', () => {
  it('shows money in the store currency with the right number of decimals', () => {
    expect(money(1250, 'USD', 2)).toMatch(/1,250\.00/);
    expect(money(1250, 'JPY', 0)).not.toMatch(/\./);
  });
  it('does not crash on an unknown currency code', () => {
    expect(money(5, 'ZZZZ', 2)).toContain('5.00');
  });
  it('words statuses for people', () => {
    expect(statusLabel('partially_refunded')).toBe('Partly refunded');
    expect(statusLabel('some_new_status')).toBe('some new status');
  });
});
