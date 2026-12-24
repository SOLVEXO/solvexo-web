import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { savePendingSeoConnect, readPendingSeoConnect } from '@/utils/seoConnectPending';

const storeConnect = vi.fn();
const adminConnect = vi.fn();
const storeOptions = vi.fn();
vi.mock('@/api/services/seo/seller/integrations.service', () => ({
  apiConnectSeoIntegration: (...a: unknown[]) => storeConnect(...a),
  apiGetSeoIntegrationOptions: (...a: unknown[]) => storeOptions(...a),
}));
vi.mock('@/api/services/seo/admin/integrations.service', () => ({ apiConnectSeoIntegration: (...a: unknown[]) => adminConnect(...a) }));

import { SeoIntegrationCallbackPage } from './SeoIntegrationCallbackPage';

const REDIRECT = 'https://seller.solvexo.store/seo/integrations/callback';
const open = (search: string) => render(
  <MemoryRouter initialEntries={[`/seo/integrations/callback${search}`]}>
    <Routes>
      <Route path="/seo/integrations/callback" element={<SeoIntegrationCallbackPage />} />
      <Route path="*" element={<div>other page</div>} />
    </Routes>
  </MemoryRouter>,
);

describe('SeoIntegrationCallbackPage', () => {
  beforeEach(() => {
    localStorage.clear(); storeConnect.mockReset(); adminConnect.mockReset(); storeOptions.mockReset();
    storeOptions.mockResolvedValue({ data: { handle: 'h1', options: [] } }); // no list from Google: the typed field is used
  });
  afterEach(() => cleanup());

  it('says the link expired when nothing was saved before leaving for Google', () => {
    open('?code=abc&state=s1');
    expect(screen.getByText('This connection link has expired')).toBeTruthy();
  });

  it('says nothing was connected when the person pressed Cancel on Google', () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'gsc', redirectUri: REDIRECT });
    open('?error=access_denied&state=s1');
    expect(screen.getByText('Connection cancelled')).toBeTruthy();
    expect(storeConnect).not.toHaveBeenCalled();
  });

  it('connects the store with the code, the saved address and the site the person typed', async () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'gsc', redirectUri: REDIRECT, defaultSite: 'https://shop.solvexo.store/' });
    storeConnect.mockResolvedValue({ data: { success: true } });
    open('?code=the-code&state=s1');
    expect(((await screen.findByLabelText('Your site in Search Console')) as HTMLInputElement).value).toBe('https://shop.solvexo.store/');
    expect(storeOptions).toHaveBeenCalledWith('s1', 'gsc', { code: 'the-code', redirectUri: REDIRECT });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    // the one-time Google code was already used for the list, so connect sends the handle instead
    await waitFor(() => expect(storeConnect).toHaveBeenCalledWith('s1', 'gsc', { handle: 'h1', redirectUri: REDIRECT, siteIdentifier: 'https://shop.solvexo.store/' }));
    expect(await screen.findByText('Google Search Console is connected')).toBeTruthy();
    expect(readPendingSeoConnect()).toBeNull(); // the one-time note is removed
  });

  it('shows the server message when this Google account has no access to the site, and lets the person fix it', async () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'ga4', redirectUri: REDIRECT });
    storeConnect.mockRejectedValue(new Error('This account does not have verified access to "properties/1" on ga4.'));
    open('?code=c&state=s1');
    fireEvent.change(await screen.findByLabelText('GA4 property'), { target: { value: 'properties/1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/does not have verified access/);
    expect(readPendingSeoConnect()).not.toBeNull(); // still there, so it can be tried again
  });

  it('lets the person pick a GA4 property from the list Google returned', async () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'ga4', redirectUri: REDIRECT });
    storeOptions.mockResolvedValue({ data: { handle: 'h9', options: [
      { id: 'properties/111', label: 'My Shop', hint: 'Acme account' },
      { id: 'properties/222', label: 'Other site' },
    ] } });
    storeConnect.mockResolvedValue({ data: { success: true } });
    open('?code=c&state=s1');
    const select = (await screen.findByLabelText('GA4 property')) as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(screen.getByRole('option', { name: 'My Shop (Acme account)' })).toBeTruthy();
    fireEvent.change(select, { target: { value: 'properties/222' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(storeConnect).toHaveBeenCalledWith('s1', 'ga4', { handle: 'h9', redirectUri: REDIRECT, siteIdentifier: 'properties/222' }));
  });

  it('asks Google for the list only once even if the page renders twice', async () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'gsc', redirectUri: REDIRECT });
    open('?code=c&state=s1');
    await screen.findByLabelText('Your site in Search Console');
    expect(storeOptions).toHaveBeenCalledTimes(1);
  });

  it('refuses an empty site before calling the server', () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'merchant_center', redirectUri: REDIRECT });
    open('?code=c&state=s1');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Enter merchant center id/i);
    expect(storeConnect).not.toHaveBeenCalled();
  });

  it('Bing needs no Google code: it asks for the API key and the site', async () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'bing', redirectUri: REDIRECT });
    storeConnect.mockResolvedValue({ data: { success: true } });
    open('');
    fireEvent.change(screen.getByLabelText('Bing API key'), { target: { value: 'KEY123' } });
    fireEvent.change(screen.getByLabelText('Your site in Bing Webmaster Tools'), { target: { value: 'https://s.example/' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(storeConnect).toHaveBeenCalledWith('s1', 'bing', { code: 'KEY123', redirectUri: REDIRECT, siteIdentifier: 'https://s.example/' }));
  });

  it('the admin connection goes to the admin API', async () => {
    savePendingSeoConnect({ scope: 'admin', provider: 'gsc', redirectUri: REDIRECT });
    adminConnect.mockResolvedValue({ data: { success: true } });
    open('?code=ac');
    fireEvent.change(screen.getByLabelText('Your site in Search Console'), { target: { value: 'sc-domain:solvexo.store' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(adminConnect).toHaveBeenCalledWith('gsc', { code: 'ac', redirectUri: REDIRECT, siteIdentifier: 'sc-domain:solvexo.store' }));
    expect(storeConnect).not.toHaveBeenCalled();
  });
});

describe('pending connect note', () => {
  beforeEach(() => localStorage.clear());
  it('expires after 30 minutes and ignores broken data', () => {
    savePendingSeoConnect({ scope: 'store', storeId: 's1', provider: 'gsc', redirectUri: REDIRECT });
    expect(readPendingSeoConnect()?.storeId).toBe('s1');
    expect(readPendingSeoConnect(Date.now() + 31 * 60 * 1000)).toBeNull();
    localStorage.setItem('sx:seo-connect-pending', '{oops');
    expect(readPendingSeoConnect()).toBeNull();
    localStorage.setItem('sx:seo-connect-pending', JSON.stringify({ scope: 'store', provider: 'gsc', redirectUri: REDIRECT, at: Date.now() }));
    expect(readPendingSeoConnect()).toBeNull(); // a store connection without a store id
  });
});
