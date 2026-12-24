import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

const ws = vi.hoisted(() => ({ store: { name: 'Zam Zam', slug: 'zam-zam', customDomain: null as string | null, customDomainStatus: 'none' } as Record<string, unknown> | null }));
vi.mock('@/components/layouts/StoreLayout', () => ({ useStoreWorkspace: () => ({ store: ws.store }) }));
vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,AAA') } }));

import { ShareStoreCard, taggedLink, whatsappShareUrl, SHARE_PLACES } from './ShareStoreCard';

describe('taggedLink', () => {
  it('adds the source and medium', () => {
    expect(taggedLink('https://shop.solvexo.store', 'whatsapp')).toBe('https://shop.solvexo.store/?utm_source=whatsapp&utm_medium=social');
  });
  it('the QR code is offline, not social', () => {
    expect(taggedLink('https://shop.solvexo.store', 'qr')).toContain('utm_medium=offline');
  });
  it('keeps a query the address already has and replaces old tags', () => {
    const u = new URL(taggedLink('https://shop.example.com/?ref=a&utm_source=old', 'facebook'));
    expect(u.searchParams.get('ref')).toBe('a');
    expect(u.searchParams.get('utm_source')).toBe('facebook');
  });
  it('an empty address stays empty', () => { expect(taggedLink('', 'tiktok')).toBe(''); });
});

describe('whatsappShareUrl', () => {
  it('puts the store name and the link in the message, encoded', () => {
    const u = whatsappShareUrl('https://a.b/?x=1&y=2', 'Zam Zam');
    expect(u.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(u.split('text=')[1])).toBe('Zam Zam: https://a.b/?x=1&y=2');
  });
});

describe('ShareStoreCard', () => {
  afterEach(() => { cleanup(); ws.store = { name: 'Zam Zam', slug: 'zam-zam', customDomain: null, customDomainStatus: 'none' }; });

  it('shows one tagged link per place, a WhatsApp send button and the QR code', async () => {
    render(<ShareStoreCard />);
    for (const p of SHARE_PLACES) expect(screen.getByText(new RegExp(`utm_source=${p.id}`))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', expect.stringContaining('https://wa.me/?text='));
    await waitFor(() => expect(screen.getByAltText(/QR code that opens Zam Zam/)).toBeInTheDocument());
    expect(screen.getByRole('link', { name: /Download QR/ })).toHaveAttribute('download', 'zam-zam-qr.png');
  });

  it('uses the verified custom domain when the store has one', () => {
    ws.store = { name: 'Zam Zam', slug: 'zam-zam', customDomain: 'zamzampublishers.com.pk', customDomainStatus: 'verified' };
    render(<ShareStoreCard />);
    expect(screen.getByText(/https:\/\/zamzampublishers\.com\.pk\/\?utm_source=whatsapp/)).toBeInTheDocument();
  });

  it('renders nothing until the store is known', () => {
    ws.store = null;
    const { container } = render(<ShareStoreCard />);
    expect(container).toBeEmptyDOMElement();
  });
});
