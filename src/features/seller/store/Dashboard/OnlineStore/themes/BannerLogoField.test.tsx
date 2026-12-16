import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { StorefrontHeader } from '@/api/services/storeTheme';
import { BannerLogoField } from './BannerLogoField';

vi.mock('@/components/comman/ui', () => ({
  ImageUpload: ({ onChange, value }: { onChange: (u: string[]) => void; value: string[] }) => <button type="button" onClick={() => onChange(['https://x/white.png'])}>upload:{value.length}</button>,
}));

const header = (over: Partial<StorefrontHeader> = {}) => ({ logoSource: 'store', customLogoUrl: null, blocks: [], navAlignment: 'left', ...over }) as unknown as StorefrontHeader;

describe('BannerLogoField', () => {
  it('is hidden while the header is solid', () => {
    const { container } = render(<BannerLogoField header={header()} onChange={() => {}} storeId="s1" />);
    expect(container.innerHTML).toBe('');
  });

  it('see-through header: the seller uploads a separate logo', () => {
    const onChange = vi.fn();
    render(<BannerLogoField header={header({ transparentOnHome: true })} onChange={onChange} storeId="s1" />);
    fireEvent.click(screen.getByText(/upload:0/));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ transparentLogoUrl: 'https://x/white.png' }));
  });
});
