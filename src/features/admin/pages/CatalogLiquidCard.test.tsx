import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { CatalogLiquidCard, CompatibilityReport } from './CatalogLiquidCard';
import type { ThemeDefinition } from '@/api/services/themeCatalog';

// A plain function (not vi.fn) so a rejected upload is only ever seen by the component's own catch.
let impl: (...args: unknown[]) => Promise<unknown> = async () => ({});
const calls: unknown[][] = [];
vi.mock('@/api/services/themeCatalog', async () => {
  const actual = await vi.importActual<typeof import('@/api/services/themeCatalog')>('@/api/services/themeCatalog');
  return { ...actual, apiAdminUploadCatalogLiquid: (...args: unknown[]) => { calls.push(args); return impl(...args); } };
});

const preset = { _id: 't1', name: 'Dawn', kind: 'preset', liquid: null } as unknown as ThemeDefinition;
const liquid = { ...preset, kind: 'liquid', liquid: { packageVersion: 2, fileCount: 120, compatibility: null } } as unknown as ThemeDefinition;
const zip = (name = 'dawn.zip', size = 1000) => new File([new Uint8Array(size)], name, { type: 'application/zip' });

describe('CatalogLiquidCard', () => {
  beforeEach(() => { calls.length = 0; impl = async () => ({}); });
  afterEach(() => cleanup());

  it('offers the first upload for a preset and the current version for a Liquid entry', () => {
    const { rerender } = render(<CatalogLiquidCard theme={preset} onUploaded={() => undefined} />);
    expect(screen.getByRole('button', { name: /upload theme zip/i })).toBeTruthy();
    expect(screen.getByText(/entry is a preset today/i)).toBeTruthy();
    rerender(<CatalogLiquidCard theme={liquid} onUploaded={() => undefined} />);
    expect(screen.getByRole('button', { name: /upload new version/i })).toBeTruthy();
    expect(screen.getByText(/version 2, 120 files/i)).toBeTruthy();
  });

  it('uploads the chosen ZIP, shows the compatibility report and tells the page to reload', async () => {
    impl = async () => ({ data: { packageVersion: 1, fileCount: 80, compatibility: { checkedAt: '', ok: false, pages: [{ label: 'Home page', path: '/', ok: true }, { label: 'Cart', path: '/cart', ok: false, message: 'Liquid error' }], notes: ['Checkout always uses the Solvexo checkout.'] } } });
    const onUploaded = vi.fn();
    render(<CatalogLiquidCard theme={preset} onUploaded={onUploaded} />);
    fireEvent.change(screen.getByLabelText('Theme ZIP file'), { target: { files: [zip()] } });
    await waitFor(() => expect(onUploaded).toHaveBeenCalledTimes(1));
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe('t1');
    expect(calls[0][1]).toBeInstanceOf(File);
    expect(screen.getByText(/1 of 2 checked pages did not draw/i)).toBeTruthy();
    expect(screen.getByText(/Cart: Liquid error/)).toBeTruthy();
    expect(screen.getByText(/Checkout always uses/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /upload new version/i })).toBeTruthy();
  });

  it('refuses a file that is not a ZIP or is too big, without calling the server', async () => {
    render(<CatalogLiquidCard theme={preset} onUploaded={() => undefined} />);
    const input = screen.getByLabelText('Theme ZIP file');
    fireEvent.change(input, { target: { files: [new File(['x'], 'theme.txt', { type: 'text/plain' })] } });
    expect((await screen.findByRole('alert')).textContent).toMatch(/\.zip/);
    fireEvent.change(input, { target: { files: [zip('big.zip', 21 * 1024 * 1024)] } });
    expect((await screen.findByRole('alert')).textContent).toMatch(/larger than 20 MB/);
    expect(calls).toHaveLength(0);
  });

  it('shows the server message when the upload fails', async () => {
    impl = () => Promise.reject(new Error('layout/theme.liquid is missing'));
    render(<CatalogLiquidCard theme={preset} onUploaded={() => undefined} />);
    fireEvent.change(screen.getByLabelText('Theme ZIP file'), { target: { files: [zip()] } });
    expect((await screen.findByRole('alert')).textContent).toMatch(/layout\/theme\.liquid is missing/);
  });
});

describe('CompatibilityReport', () => {
  it('says everything draws when every page is fine', () => {
    render(<CompatibilityReport report={{ checkedAt: '', ok: true, pages: [{ label: 'Home page', path: '/', ok: true }], notes: [] }} />);
    expect(screen.getByText(/All 1 checked pages draw correctly/)).toBeTruthy();
  });
});
