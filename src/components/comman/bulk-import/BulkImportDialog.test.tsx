import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const api = vi.hoisted(() => ({ apiGetImportTemplate: vi.fn(), apiRunBulkImport: vi.fn(), apiPreviewBulkImport: vi.fn(), apiGetBulkImportJob: vi.fn() }));
vi.mock('@/api/services/bulkImport', () => api);

import { BulkImportDialog } from './BulkImportDialog';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('BulkImportDialog', () => {
  it('sends the consent box and shows the import notes on the result screen', async () => {
    api.apiGetImportTemplate.mockResolvedValue({ success: true, data: { filename: 'customers-import-template.csv', csv: 'First Name\n', columns: [] } });
    api.apiRunBulkImport.mockResolvedValue({
      success: true, message: '2 added',
      data: {
        total: 2, created: 2, updated: 0, skipped: 0, failedCount: 0, failed: [], skippedRows: [], columns: ['First Name'],
        notices: ['1 customer without an email was added to your shop (POS) customers.', 'Tax Exempt is not used yet.'],
      },
    });
    const onImported = vi.fn();
    render(<BulkImportDialog title="Import customers" entityLabel="customers" basePath="/api/store/s1/customers" onClose={() => {}} onImported={onImported}
      consent={{ label: 'These customers agreed to receive marketing.', optional: true }} />);

    const file = new File(['First Name,Email\nJohn,john@x.com'], 'customers.csv', { type: 'text/csv' });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /^Import/ }));

    expect(await screen.findByText('1 customer without an email was added to your shop (POS) customers.')).toBeInTheDocument();
    expect(screen.getByText('Tax Exempt is not used yet.')).toBeInTheDocument();
    expect(api.apiRunBulkImport).toHaveBeenCalledWith('/api/store/s1/customers', file, { consentConfirmed: 'true' }, undefined);
    expect(onImported).toHaveBeenCalled();
  });

  const pick = (file: File) => fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
  const tpl = () => api.apiGetImportTemplate.mockResolvedValue({ success: true, data: { filename: 'products-import-template.csv', csv: 'Title\n', columns: [] } });

  it('refuses a file above the limit before uploading it', async () => {
    tpl();
    render(<BulkImportDialog title="Import products" entityLabel="products" basePath="/api/p" maxMb={1} onClose={() => {}} />);
    pick(new File([new Uint8Array(1.5 * 1024 * 1024)], 'big.csv', { type: 'text/csv' }));
    expect(await screen.findByText(/the limit is 1 MB/)).toBeInTheDocument();
    expect(api.apiRunBulkImport).not.toHaveBeenCalled();
  });

  it('a big preview says the import runs in the background and offers the rows with errors', async () => {
    tpl();
    api.apiPreviewBulkImport.mockResolvedValue({ success: true, message: '', data: {
      total: 3000, created: 2990, updated: 0, skipped: 0, failedCount: 10, skippedRows: [], columns: ['Title'],
      failed: [{ row: 5, error: 'Category not found', values: { Title: 'x' } }],
    } });
    render(<BulkImportDialog title="Import products" entityLabel="products" basePath="/api/p" backgroundFromRows={500} onClose={() => {}} />);
    pick(new File(['Title\nx'], 'p.csv', { type: 'text/csv' }));
    fireEvent.click(screen.getByRole('button', { name: /Preview/ }));
    expect(await screen.findByText(/imported in the background/)).toBeInTheDocument();
    expect(screen.getByText(/only the first 1 are listed/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download the rows with errors/ })).toBeInTheDocument();
  });

  it('a queued import is followed until the server is done, then the normal result shows', async () => {
    tpl();
    api.apiRunBulkImport.mockResolvedValue({ success: true, message: '', data: { queued: true, jobId: 'J1', total: 600, created: 0, updated: 0, skipped: 0, failedCount: 0, failed: [], skippedRows: [], columns: [] } });
    api.apiGetBulkImportJob.mockResolvedValue({ success: true, data: { jobId: 'J1', status: 'done', total: 600, created: 590, updated: 0, skipped: 0, failedCount: 10, failedRows: [{ row: 3, error: 'Bad price', values: { Title: 'y' } }], warnings: null, error: null } });
    const onImported = vi.fn();
    render(<BulkImportDialog title="Import products" entityLabel="products" basePath="/api/p" onClose={() => {}} onImported={onImported} />);
    pick(new File(['Title\nx'], 'p.csv', { type: 'text/csv' }));
    fireEvent.click(screen.getByRole('button', { name: /^Import/ }));
    expect(await screen.findByText(/Bad price/, undefined, { timeout: 6000 })).toBeInTheDocument();
    expect(api.apiGetBulkImportJob).toHaveBeenCalledWith('/api/p', 'J1');
    expect(onImported).toHaveBeenCalled();
  }, 10000);
});
