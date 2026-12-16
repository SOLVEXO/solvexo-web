import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { StorefrontHeader } from '@/api/services/storeTheme';
import { LogoToneFields } from './LogoToneFields';

vi.mock('@/components/comman/ui', () => ({
  ImageUpload: ({ onChange, value }: { onChange: (u: string[]) => void; value: string[] }) => <button type="button" onClick={() => onChange(['https://x/white.png'])}>upload:{value.length}</button>,
  Select: ({ children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p}>{children}</select>,
}));

const header = (over: Partial<StorefrontHeader> = {}) => ({ logoSource: 'store', customLogoUrl: null, blocks: [], navAlignment: 'left', ...over }) as unknown as StorefrontHeader;

describe('LogoToneFields', () => {
  it('normal header: colour choice is saved into the header', () => {
    const onChange = vi.fn();
    render(<LogoToneFields header={header()} onChange={onChange} storeId="s1" />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'dark' } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ logoTone: 'dark' }));
  });

  it('banner logo + colour only appear when the header is see-through', () => {
    const { rerender } = render(<LogoToneFields header={header()} onChange={() => {}} storeId="s1" />);
    expect(screen.queryByText(/Logo over the banner/)).toBeNull();
    const onChange = vi.fn();
    rerender(<LogoToneFields header={header({ transparentOnHome: true })} onChange={onChange} storeId="s1" />);
    expect(screen.getByText(/Logo over the banner/)).toBeTruthy();
    fireEvent.click(screen.getByText(/upload:0/));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ transparentLogoUrl: 'https://x/white.png' }));
    fireEvent.change(screen.getByLabelText('Logo colour over the banner'), { target: { value: 'light' } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ transparentLogoTone: 'light' }));
  });
});
