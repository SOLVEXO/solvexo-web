import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ImageAltFields, altsFromList, altsPayload } from './ImageAltFields';

afterEach(cleanup);

describe('alt text helpers', () => {
  it('sends only photos that still exist and have text, trimmed', () => {
    expect(altsPayload(['a', 'b'], { a: '  Red shoe ', b: '   ', gone: 'x' })).toEqual([{ url: 'a', alt: 'Red shoe' }]);
  });
  it('turns the saved list back into a map and ignores empty entries', () => {
    expect(altsFromList([{ url: 'a', alt: 'One' }, { url: 'b', alt: '' }])).toEqual({ a: 'One' });
    expect(altsFromList(undefined)).toEqual({});
  });
});

describe('ImageAltFields', () => {
  it('shows nothing without photos', () => {
    const { container } = render(<ImageAltFields images={[]} alts={{}} onChange={() => {}} />);
    expect(container.firstChild).toBeNull();
  });
  it('is closed at first, shows how many are written, opens on click and reports typing per photo', () => {
    const onChange = vi.fn();
    render(<ImageAltFields images={['a.jpg', 'b.jpg']} alts={{ a: 'x' } as Record<string, string>} onChange={onChange} productName="Shoe" />);
    expect(screen.getByText(/0 of 2 written/)).toBeTruthy();
    expect(screen.queryByLabelText('Description of image 1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Image descriptions/ }));
    fireEvent.change(screen.getByLabelText('Description of image 2'), { target: { value: 'Blue shoe' } });
    expect(onChange).toHaveBeenCalledWith({ a: 'x', 'b.jpg': 'Blue shoe' });
  });
});
