import { describe, it, expect } from 'vitest';
import { afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { SocialGlyph } from './SocialGlyph';
import { ChromeIcon } from './ChromeIcon';
import { isSafeIconPath, socialLabel } from './iconPath';

const PATH = 'M12.206.793c.99 0 4.347.276 5.93 3.821z';
const Fallback = <span data-testid="builtin">built-in</span>;

afterEach(cleanup);

describe('isSafeIconPath', () => {
  it('accepts plain path data only', () => {
    expect(isSafeIconPath(PATH)).toBe(true);
    expect(isSafeIconPath('')).toBe(false);
    expect(isSafeIconPath(undefined)).toBe(false);
    expect(isSafeIconPath('M0 0"/><script>alert(1)</script>')).toBe(false);
    expect(isSafeIconPath('M0 0'.repeat(2001))).toBe(false);
  });
});

describe('SocialGlyph', () => {
  it('draws a custom link\'s picked brand icon from its saved path', () => {
    const { container, queryByTestId } = render(<SocialGlyph settings={{ platform: 'custom', iconPath: PATH }} size={18}>{Fallback}</SocialGlyph>);
    expect(container.querySelector('svg path')?.getAttribute('d')).toBe(PATH);
    expect(queryByTestId('builtin')).toBeNull();
  });
  it('draws an uploaded image when there is one', () => {
    const { container } = render(<SocialGlyph settings={{ platform: 'custom', iconUrl: 'https://x.com/a.png' }} size={18}>{Fallback}</SocialGlyph>);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://x.com/a.png');
  });
  it('keeps the built-in glyph for a known platform even if a stale custom icon is still saved on the block', () => {
    const { queryByTestId, container } = render(<SocialGlyph settings={{ platform: 'instagram', iconPath: PATH, iconUrl: 'https://x.com/a.png' }} size={18}>{Fallback}</SocialGlyph>);
    expect(queryByTestId('builtin')).not.toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('path')).toBeNull();
  });
  it('falls back to the built-in glyph for a custom link with no usable icon, and never draws unsafe path data', () => {
    const empty = render(<SocialGlyph settings={{ platform: 'custom' }} size={18}>{Fallback}</SocialGlyph>);
    expect(empty.queryByTestId('builtin')).not.toBeNull();
    empty.unmount();
    const evil = render(<SocialGlyph settings={{ platform: 'custom', iconPath: '"/><script>x</script>' }} size={18}>{Fallback}</SocialGlyph>);
    expect(evil.container.querySelector('script')).toBeNull();
    expect(evil.queryByTestId('builtin')).not.toBeNull();
  });
});

describe('socialLabel', () => {
  it('names a custom link by its label, then icon name; a known platform by its platform', () => {
    expect(socialLabel({ platform: 'custom', label: 'My blog', icon: 'wordpress' })).toBe('My blog');
    expect(socialLabel({ platform: 'custom', icon: 'snapchat' })).toBe('snapchat');
    expect(socialLabel({ platform: 'instagram', label: 'ignored' })).toBe('instagram');
    expect(socialLabel(undefined)).toBe('link');
  });
});

describe('ChromeIcon with a picked brand icon', () => {
  it('draws the saved path; an uploaded image still wins; built-ins are unchanged', () => {
    const picked = render(<ChromeIcon icon="snapchat" iconPath={PATH} />);
    expect(picked.container.querySelector('svg path')?.getAttribute('d')).toBe(PATH);
    const both = render(<ChromeIcon icon="link" iconUrl="https://x.com/a.png" iconPath={PATH} />);
    expect(both.container.querySelector('img')).not.toBeNull();
    const builtin = render(<ChromeIcon icon="phone" />);
    expect(builtin.container.querySelector('svg')).not.toBeNull();
    const unsafe = render(<ChromeIcon icon="phone" iconPath={'<script>'} />);
    expect(unsafe.container.querySelector('script')).toBeNull();
  });
});
