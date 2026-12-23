import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ThemeCatalogSection } from './ThemeCatalogSection';
import type { ThemeDefinition } from '@/api/services/themeCatalog';
import type { StoreThemeData } from '@/api/services/storeTheme';

const toast = { success: vi.fn(), error: vi.fn() };
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));

const list = vi.fn();
const apply = vi.fn();
const install = vi.fn();
const update = vi.fn();
vi.mock('@/api/services/themeCatalog', async (orig) => ({
  ...(await orig<typeof import('@/api/services/themeCatalog')>()),
  apiListThemeCatalog: (...a: unknown[]) => list(...a),
  apiApplyThemeDefinition: (...a: unknown[]) => apply(...a),
  apiInstallCatalogLiquid: (...a: unknown[]) => install(...a),
  apiUpdateCatalogLiquid: (...a: unknown[]) => update(...a),
}));

const def = (over: Partial<ThemeDefinition>): ThemeDefinition => ({
  _id: 'd1', slug: 's', name: 'Preset One', description: 'd', category: 'general', tags: [], version: 2,
  thumbnail: null, screenshots: [], status: 'published', featured: false, tier: 'free', kind: 'preset', liquid: null,
  badge: null, viewCount: 0, applyCount: 0,
  theme: {} as never, header: {} as never, footer: {} as never, identityBanner: {} as never,
  ...over,
} as ThemeDefinition);
const row = (over: Partial<StoreThemeData>): StoreThemeData => ({ _id: 'r1', status: 'inactive', ...over } as StoreThemeData);

function mount(extra: Partial<Parameters<typeof ThemeCatalogSection>[0]> = {}) {
  const props = {
    storeId: 's1', installed: [] as StoreThemeData[], activeRow: row({ _id: 'active', status: 'active' }),
    onChanged: vi.fn(), onOpenPackage: vi.fn(), onActivate: vi.fn(), ...extra,
  };
  render(<ThemeCatalogSection {...props} />);
  return props;
}

beforeEach(() => { toast.success.mockReset(); toast.error.mockReset(); apply.mockReset(); install.mockReset(); });
afterEach(cleanup);

describe('ThemeCatalogSection', () => {
  it('shows nothing when the store has no published themes', async () => {
    list.mockResolvedValue({ data: [] });
    const { container } = render(<ThemeCatalogSection storeId="s1" installed={[]} activeRow={null} onChanged={() => {}} onOpenPackage={() => {}} onActivate={() => {}} />);
    await waitFor(() => expect(list).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('applies a preset to the active theme draft after a confirm', async () => {
    list.mockResolvedValue({ data: [def({})] });
    apply.mockResolvedValue({ data: {} });
    const p = mount();
    fireEvent.click(await screen.findByText('Use this design'));
    fireEvent.click(await screen.findByText('Use design'));
    await waitFor(() => expect(apply).toHaveBeenCalledWith('s1', 'd1', 'active'));
    await waitFor(() => expect(p.onChanged).toHaveBeenCalled());
  });

  it('installs a Liquid entry and opens its preview', async () => {
    list.mockResolvedValue({ data: [def({ _id: 'L1', name: 'Dawn', kind: 'liquid' })] });
    install.mockResolvedValue({ data: { _id: 'new-row' } });
    const p = mount();
    fireEvent.click(await screen.findByText('Install'));
    await waitFor(() => expect(install).toHaveBeenCalledWith('s1', 'L1'));
    await waitFor(() => expect(p.onOpenPackage).toHaveBeenCalledWith('new-row'));
  });

  it('shows Make live for an installed Liquid entry and flags a newer version', async () => {
    list.mockResolvedValue({ data: [def({ _id: 'L1', name: 'Dawn', kind: 'liquid', version: 3, liquid: { packageVersion: 3, fileCount: 10, uploadedAt: '2026-01-01' } as never })] });
    const installedRow = row({ _id: 'r9', catalogDefinitionId: 'L1', catalogVersion: 2 });
    const p = mount({ installed: [installedRow] });
    expect(await screen.findByText('Update to the newest version')).toBeTruthy();
    fireEvent.click(screen.getByText('Make live'));
    expect(p.onActivate).toHaveBeenCalledWith(installedRow);
  });

  it('updates an installed Liquid theme as a new revision and opens it for preview; no update button when up to date', async () => {
    update.mockResolvedValue({ data: { updated: true, catalogVersion: 3, keptEdited: ['config/settings_data.json'] } });
    list.mockResolvedValue({ data: [def({ _id: 'L1', name: 'Dawn', kind: 'liquid', version: 9, liquid: { packageVersion: 3, fileCount: 10, uploadedAt: '2026-01-01' } as never })] });
    const p = mount({ installed: [row({ _id: 'r9', catalogDefinitionId: 'L1', catalogVersion: 2 })] });
    fireEvent.click(await screen.findByText('Update to the newest version'));
    await waitFor(() => expect(update).toHaveBeenCalledWith('s1', 'r9'));
    await waitFor(() => expect(p.onOpenPackage).toHaveBeenCalledWith('r9'));
    expect(toast.success).toHaveBeenCalled();
    cleanup();
    mount({ installed: [row({ _id: 'r9', catalogDefinitionId: 'L1', catalogVersion: 3 })] });
    await screen.findByText('Make live');
    expect(screen.queryByText('Update to the newest version')).toBeNull();
  });

  it('shows an error with a retry when the store cannot load', async () => {
    list.mockRejectedValueOnce(new Error('boom'));
    mount();
    expect(await screen.findByText('boom')).toBeTruthy();
    list.mockResolvedValue({ data: [def({})] });
    fireEvent.click(screen.getByText('Try again'));
    expect(await screen.findByText('Preset One')).toBeTruthy();
  });
});
