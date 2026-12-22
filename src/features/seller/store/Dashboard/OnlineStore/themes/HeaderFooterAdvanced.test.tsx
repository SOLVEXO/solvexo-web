import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { HeaderSettingsPanel, FooterSettingsPanel } from './HeaderFooterSettingsPanels';
import type { StorefrontHeader, StorefrontFooter } from '@/api/services/storeTheme';

const header = {} as StorefrontHeader;
const footer = {} as StorefrontFooter;
const ALL_HEADER = ['logoPosition', 'menuStyle', 'menuOverflow', 'topBar', 'dropdown', 'colours', 'button'] as never[];

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('header and footer panels: advanced options', () => {
  it('header: advanced groups are hidden until the seller asks, basic groups are always there', () => {
    render(<HeaderSettingsPanel header={header} onChange={() => {}} supports={ALL_HEADER} />);
    expect(screen.getByText('Logo')).toBeTruthy();
    expect(screen.getByText('Layout')).toBeTruthy();
    expect(screen.getByText('Icons')).toBeTruthy();
    for (const g of ['Menu style', 'Menu overflow', 'Top info strip', 'Dropdown menu', 'Automatic menu items']) {
      expect(screen.queryByText(g, { selector: 'summary' })).toBeNull();
    }
    fireEvent.click(screen.getByRole('switch', { name: 'Show advanced options' }));
    expect(screen.getByText('Menu style', { selector: 'summary' })).toBeTruthy();
    expect(screen.getByText('Automatic menu items', { selector: 'summary' })).toBeTruthy();
  });

  it('the choice is remembered and shared with the footer panel', () => {
    render(<HeaderSettingsPanel header={header} onChange={() => {}} supports={ALL_HEADER} />);
    fireEvent.click(screen.getByRole('switch', { name: 'Show advanced options' }));
    cleanup();
    render(<FooterSettingsPanel footer={footer} onChange={() => {}} storeId="S1" pageOptions={[]} />);
    expect(screen.getByRole('switch', { name: 'Show advanced options' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('Default Shop and Account columns', { selector: 'summary' })).toBeTruthy();
  });

  it('footer: the advanced groups start hidden', () => {
    render(<FooterSettingsPanel footer={footer} onChange={() => {}} storeId="S1" pageOptions={[]} />);
    expect(screen.queryByText('Default Shop and Account columns', { selector: 'summary' })).toBeNull();
    expect(screen.queryByText('Big logo at the bottom', { selector: 'summary' })).toBeNull();
    expect(screen.queryByText('Bottom bar', { selector: 'summary' })).toBeNull();
  });
});
