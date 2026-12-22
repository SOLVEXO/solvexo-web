import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const bulk = vi.fn();
vi.mock('@/hooks/seller/seo/useSeoProducts', () => ({
  useSeoProducts: () => ({ data: { items: [], pagination: { page: 1, limit: 20, total: 0, pages: 1 } }, loading: false, error: '', refetch: vi.fn() }),
  useSeoProduct: () => ({ data: null, loading: false }),
  useUpdateSeoProduct: () => ({ updateProduct: vi.fn(), submitting: false, error: '' }),
  useSeoProductBulkActions: () => ({ bulkApplyTemplate: (...a: unknown[]) => bulk(...a), exportCsv: vi.fn(), submitting: false, error: '' }),
}));

import { ProductsTab } from './ProductsTab';

const preview = { dryRun: true, updated: 0, willChange: 2, skipped: 1, total: 3, overwrite: false, sample: [{ _id: '1', name: 'Mug', titleBefore: '', titleAfter: 'Mug | Acme', descriptionBefore: '', descriptionAfter: '' }] };

beforeEach(() => { bulk.mockReset(); });
afterEach(cleanup);

describe('bulk SEO template dialog', () => {
  it('previews first, then applies only after the seller sees the result', async () => {
    bulk.mockResolvedValueOnce(preview).mockResolvedValueOnce({ ...preview, dryRun: false, updated: 2 });
    render(<ProductsTab storeId="s1" storeSlug="acme" />);
    fireEvent.click(screen.getByText('Bulk Apply Template'));
    const apply = screen.getByRole('button', { name: 'Apply' }) as HTMLButtonElement;
    expect(apply.disabled).toBe(true);

    fireEvent.click(screen.getByText('Preview changes'));
    await waitFor(() => expect(screen.getByText(/2 products would change/)).toBeTruthy());
    expect(bulk).toHaveBeenLastCalledWith('s1', expect.objectContaining({ dryRun: true, overwrite: false }));
    expect(screen.getByText('Mug | Acme')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Apply to 2 products' }));
    await waitFor(() => expect(bulk).toHaveBeenCalledTimes(2));
    expect(bulk.mock.calls[1][1]).not.toHaveProperty('dryRun');
  });

  it('asks for a new preview after any change, and sends overwrite only when ticked', async () => {
    bulk.mockResolvedValue(preview);
    render(<ProductsTab storeId="s1" storeSlug="acme" />);
    fireEvent.click(screen.getByText('Bulk Apply Template'));
    fireEvent.click(screen.getByText('Preview changes'));
    await waitFor(() => expect(screen.getByText(/2 products would change/)).toBeTruthy());
    fireEvent.click(screen.getByLabelText('Also replace titles and descriptions I already wrote'));
    expect(screen.queryByText(/2 products would change/)).toBeNull();
    fireEvent.click(screen.getByText('Preview changes'));
    await waitFor(() => expect(bulk).toHaveBeenCalledTimes(2));
    expect(bulk).toHaveBeenLastCalledWith('s1', expect.objectContaining({ overwrite: true, dryRun: true }));
  });
});
