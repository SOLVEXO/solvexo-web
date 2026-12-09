import { describe, expect, it } from 'vitest';
import { cloudinaryUrl, logoSrc } from './cloudinaryImage';

const PNG = 'https://res.cloudinary.com/demo/image/upload/v1/uploads/logo.png';

describe('logoSrc', () => {
  it('serves a Cloudinary logo resized, in a modern format', () => {
    expect(logoSrc(PNG)).toBe('https://res.cloudinary.com/demo/image/upload/w_800,c_limit,q_auto,f_auto/v1/uploads/logo.png');
  });
  it('uses the width it is given', () => {
    expect(logoSrc(PNG, 1200)).toContain('w_1200,');
  });
  it('leaves other hosts and empty values alone', () => {
    expect(logoSrc('https://example.com/logo.png')).toBe('https://example.com/logo.png');
    expect(logoSrc(null)).toBeNull();
    expect(logoSrc(undefined)).toBeUndefined();
    expect(logoSrc('')).toBe('');
  });
});

describe('size transforms do not stack', () => {
  it('a size asked for replaces the standard one the storefront already added', () => {
    const sized = logoSrc(PNG, 2000);
    expect(cloudinaryUrl(sized, 480)).toBe('https://res.cloudinary.com/demo/image/upload/w_480,c_limit,q_auto,f_auto/v1/uploads/logo.png');
  });
  it('still adds the transform to a plain URL', () => {
    expect(cloudinaryUrl(PNG, 480)).toContain('/upload/w_480,c_limit,q_auto,f_auto/v1/');
  });
});
