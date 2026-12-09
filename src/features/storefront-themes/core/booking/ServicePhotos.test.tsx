import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ServicePhotos } from './ServicePhotos';

describe('ServicePhotos', () => {
  afterEach(cleanup);

  it('shows nothing when the service has no photos', () => {
    const { container } = render(<ServicePhotos images={[]} name="Hunza tour" />);
    expect(container.firstChild).toBeNull();
    const none = render(<ServicePhotos images={undefined} name="Hunza tour" />);
    expect(none.container.firstChild).toBeNull();
  });

  it('shows one big photo and no thumbnails for a single photo', () => {
    render(<ServicePhotos images={['https://img.test/a.jpg']} name="Hunza tour" />);
    expect(screen.getByAltText('Hunza tour')).toHaveProperty('src', 'https://img.test/a.jpg');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('lets the visitor switch between photos', () => {
    render(<ServicePhotos images={['https://img.test/a.jpg', 'https://img.test/b.jpg']} name="Hunza tour" />);
    expect(screen.getByAltText('Hunza tour')).toHaveProperty('src', 'https://img.test/a.jpg');
    fireEvent.click(screen.getByRole('button', { name: 'Hunza tour 2' }));
    expect(screen.getByAltText('Hunza tour')).toHaveProperty('src', 'https://img.test/b.jpg');
  });

  it('ignores blank entries and caps the list at 8 photos', () => {
    const many = Array.from({ length: 12 }, (_, n) => `https://img.test/${n}.jpg`);
    render(<ServicePhotos images={['', '  ', ...many]} name="Tour" />);
    expect(screen.getAllByRole('button')).toHaveLength(8);
  });
});

describe('ServiceCover', () => {
  afterEach(cleanup);
  it('draws the first usable photo and nothing when there is none', async () => {
    const { ServiceCover } = await import('./ServicePhotos');
    const none = render(<ServiceCover images={['', '  ']} />);
    expect(none.container.firstChild).toBeNull();
    cleanup();
    const { container } = render(<ServiceCover images={['', 'https://img.test/first.jpg', 'https://img.test/second.jpg']} />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://img.test/first.jpg');
  });
});
