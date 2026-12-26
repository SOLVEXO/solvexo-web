import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FashionPreview } from '../../theme-03-fashion/components/product/previewSkin';
import { TechPreview } from '../../theme-04-tech/components/product/previewSkin';
import { LedupPreview } from '../../theme-05-ledup/components/product/previewSkin';
import { FreshcartPreview } from '../../theme-06-freshcart/components/product/previewSkin';
import { GravityPreview } from '../../theme-07-gravity/components/product/previewSkin';
import { SvcPreview } from '../../theme-08-service/components/product/previewSkin';
import { resolveProductMainLayout } from '../../productPageLayout';

const get = vi.fn();
vi.mock('../../../../api/services/marketplace', () => ({ apiGetProductPreview: (id: string) => get(id) }));

afterEach(() => { cleanup(); get.mockReset(); });

const product = { _id: 'p1', digital: { previewAvailable: true } };
const pdf = { data: { type: 'pdf', pages: ['https://x/1.jpg', 'https://x/2.jpg'], expiresAt: 0 } };
const pictures = () => document.querySelectorAll('img[src^="https://x/"]');

describe('digital preview', () => {
  it.each([['maison', FashionPreview], ['tech', TechPreview], ['ledup', LedupPreview], ['freshcart', FreshcartPreview], ['gravity', GravityPreview], ['service', SvcPreview]] as const)(
    '%s: opens with the seller button text and shows the pages', async (_name, Preview) => {
      get.mockResolvedValue(pdf);
      render(<Preview product={product} settings={{ label: 'Look inside', heading: 'Sample pages' }} />);
      expect(get).not.toHaveBeenCalled();
      expect(screen.getByText('Sample pages')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Look inside' }));
      await waitFor(() => expect(pictures()).toHaveLength(2));
    });

  it('shows nothing when the seller did not switch preview on', () => {
    const { container } = render(<TechPreview product={{ _id: 'p1', digital: { previewAvailable: false } }} />);
    expect(container.innerHTML).toBe('');
  });

  it('drops pages that do not exist and says so when none load', async () => {
    get.mockResolvedValue(pdf);
    render(<TechPreview product={product} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(pictures()).toHaveLength(2));
    fireEvent.error(pictures()[1]);
    expect(pictures()).toHaveLength(1);
    fireEvent.error(pictures()[0]);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('"show open" loads once without a button', async () => {
    get.mockResolvedValue(pdf);
    render(<TechPreview product={product} settings={{ open: true }} />);
    await waitFor(() => expect(pictures()).toHaveLength(2));
    expect(get).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /preview before/i })).toBeNull();
  });

  it('a block in the template (even switched off) takes over from the default spot', () => {
    expect(resolveProductMainLayout({ blocks: [] }).hasPreviewBlock).toBe(false);
    const off = resolveProductMainLayout({ blocks: [{ type: 'product_preview', enabled: false }] });
    expect(off.hasPreviewBlock).toBe(true);
    expect(off.infoItems.some((i) => i.type === 'product_preview')).toBe(false);
  });
});
