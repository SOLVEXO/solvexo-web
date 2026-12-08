import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { InlineEditProvider } from '../inlineEdit';
import { StorefrontProvider, type StorefrontContextValue } from '@/features/storefront/StorefrontContext';
import { HeaderEditBar } from './HeaderEditBar';

const withHeader = (header: object) => ({ theme: { header } }) as unknown as StorefrontContextValue;
const bar = (header: object, onEdit = vi.fn()) => {
  render(<StorefrontProvider value={withHeader(header)}><InlineEditProvider sectionId="header" onEdit={onEdit}><HeaderEditBar /></InlineEditProvider></StorefrontProvider>);
  return onEdit;
};

describe('HeaderEditBar', () => {
  afterEach(cleanup);

  it('renders nothing on the live store (no inline-edit provider)', () => {
    render(<StorefrontProvider value={withHeader({})}><HeaderEditBar /></StorefrontProvider>);
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('switches header items on and off', () => {
    const onEdit = bar({ showSearch: true, showCart: false });
    fireEvent.click(screen.getByText(/Search/));
    expect(onEdit).toHaveBeenCalledWith('header', null, 'showSearch', 'false');
    fireEvent.click(screen.getByText(/Cart/));
    expect(onEdit).toHaveBeenCalledWith('header', null, 'showCart', 'true');
  });

  it('adds or removes the header button', () => {
    const on = bar({ ctaLabel: 'Book now' });
    fireEvent.click(screen.getByText(/Button/));
    expect(on).toHaveBeenCalledWith('header', null, 'cta', 'off');
    cleanup();
    const off = bar({});
    fireEvent.click(screen.getByText(/Button/));
    expect(off).toHaveBeenCalledWith('header', null, 'cta', 'on');
  });

  it('removes a menu link by its position among the enabled links', () => {
    const onEdit = bar({ blocks: [{ type: 'nav_link', settings: { label: 'Home' } }, { type: 'nav_link', enabled: false, settings: { label: 'Hidden' } }, { type: 'nav_link', settings: { label: 'Tours' } }] });
    expect(screen.queryByText('Hidden')).toBeNull();
    fireEvent.click(screen.getByLabelText('Remove Tours'));
    expect(onEdit).toHaveBeenCalledWith('header', 'nav-1', 'removeNav', '1');
  });

  it('adds a link from the typed name', () => {
    const onEdit = bar({ blocks: [{ type: 'nav_link', settings: { label: 'Home' } }] });
    fireEvent.change(screen.getByLabelText('New link name'), { target: { value: '  Pricing ' } });
    fireEvent.click(screen.getByText('+ Add link'));
    expect(onEdit).toHaveBeenCalledWith('header', null, 'addNav', 'Pricing');
  });

  it('does not offer link editing for a shared Navigation menu', () => {
    bar({ menuId: 'm1', blocks: [] });
    expect(screen.queryByLabelText('New link name')).toBeNull();
  });
});
