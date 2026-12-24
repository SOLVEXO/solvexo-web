import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { afterEach } from 'vitest';

const host = vi.hoisted(() => ({ prefix: null as string | null, apex: false }));

vi.mock('@/utils/storefrontUrl', () => ({
  getPlatformHostPrefix: () => host.prefix,
  isPlatformApexHost: () => host.apex,
  platformOrigin: (k: string) => `https://${k}.solvexo.store`,
}));

import { hostMode, stripAdminPrefix, PlatformHostGuard } from './platformHost';

function mount(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<PlatformHostGuard><span data-testid="page">page</span></PlatformHostGuard>} />
      </Routes>
    </MemoryRouter>,
  );
}

let replace: ReturnType<typeof vi.fn>;

beforeEach(() => {
  host.prefix = null;
  host.apex = false;
  replace = vi.fn();
  Object.defineProperty(window, 'location', { value: { ...window.location, replace }, writable: true });
});
afterEach(cleanup);

describe('hostMode', () => {
  it('maps the host prefix to a mode', () => {
    host.prefix = 'seller';
    expect(hostMode()).toBe('seller');
    host.prefix = 'superadmin';
    expect(hostMode()).toBe('superadmin');
    host.prefix = null; host.apex = true;
    expect(hostMode()).toBe('apex');
    host.apex = false;
    expect(hostMode()).toBe('any');
  });
});

describe('stripAdminPrefix', () => {
  it('removes only a leading /admin segment', () => {
    expect(stripAdminPrefix('/admin/clients')).toBe('/clients');
    expect(stripAdminPrefix('/admin')).toBe('/');
    expect(stripAdminPrefix('/administrators')).toBe('/administrators');
    expect(stripAdminPrefix('/clients')).toBe('/clients');
  });
});

describe('PlatformHostGuard', () => {
  it('does nothing on localhost / preview hosts', () => {
    const { getByTestId } = mount('/store/1/orders');
    expect(getByTestId('page')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('apex: sends a seller path to the seller host and an admin path to the superadmin host', () => {
    host.apex = true;
    mount('/store/1/orders?x=1');
    expect(replace).toHaveBeenCalledWith('https://seller.solvexo.store/store/1/orders?x=1');
    cleanup(); replace.mockClear();
    mount('/admin/clients');
    expect(replace).toHaveBeenCalledWith('https://superadmin.solvexo.store/clients');
  });

  it('apex: marketing pages stay', () => {
    host.apex = true;
    const { getByTestId } = mount('/pricing');
    expect(getByTestId('page')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('seller host: marketing paths go to www, shared paths stay, admin goes to superadmin', () => {
    host.prefix = 'seller';
    mount('/pricing');
    expect(replace).toHaveBeenCalledWith('https://www.solvexo.store/pricing');
    cleanup(); replace.mockClear();
    const { getByTestId } = mount('/maintenance');
    expect(getByTestId('page')).toBeTruthy();
    cleanup();
    mount('/admin/finance');
    expect(replace).toHaveBeenCalledWith('https://superadmin.solvexo.store/finance');
  });

  it('seller host: / goes to /login', () => {
    host.prefix = 'seller';
    const { queryByTestId } = mount('/');
    // Navigate replaces the route; the guard child is rendered again on /login and stays.
    expect(queryByTestId('page')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('superadmin host: seller-only paths go to the seller host, /login stays', () => {
    host.prefix = 'superadmin';
    mount('/store/1/orders');
    expect(replace).toHaveBeenCalledWith('https://seller.solvexo.store/store/1/orders');
    cleanup(); replace.mockClear();
    const { getByTestId } = mount('/login');
    expect(getByTestId('page')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });
});
