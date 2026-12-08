import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { InlineEditProvider } from '../inlineEdit';
import { useHeaderDrag } from './HeaderDragZones';

function Probe({ below = true, menuIds = ['nav-0', 'nav-1', 'nav-2'], reorderable = true }: { below?: boolean; menuIds?: string[]; reorderable?: boolean }) {
  const hd = useHeaderDrag({ below });
  return (
    <div>
      {hd.zones}
      <a href="/" data-testid="logo" {...hd.logoProps}>logo</a>
      <nav>{hd.menuHandle}{menuIds.map(id => <span key={id} data-testid={id} {...hd.navItemProps(id, reorderable)}>{id}</span>)}</nav>
    </div>
  );
}

const drag = (el: Element) => { const dt = { setData: vi.fn(), effectAllowed: '' }; fireEvent.dragStart(el, { dataTransfer: dt }); return dt; };

describe('useHeaderDrag', () => {
  afterEach(cleanup);
  it('does nothing on the live store (no inline-edit provider)', () => {
    render(<Probe />);
    expect(screen.getByTestId('logo').getAttribute('draggable')).toBeNull();
    expect(screen.queryByTitle('Drag to move the menu')).toBeNull();
    expect(screen.getByTestId('nav-0').getAttribute('draggable')).toBeNull();
  });

  it('drops the logo on a zone and sets the logo position', () => {
    const onEdit = vi.fn();
    render(<InlineEditProvider sectionId="header" onEdit={onEdit}><Probe /></InlineEditProvider>);
    drag(screen.getByTestId('logo'));
    fireEvent.drop(screen.getByText('Logo center'));
    expect(onEdit).toHaveBeenCalledWith('header', null, 'logoPosition', 'center');
    expect(screen.queryByText('Logo center')).toBeNull();
  });

  it('drops the menu on beside/below zones with an alignment', () => {
    const onEdit = vi.fn();
    render(<InlineEditProvider sectionId="header" onEdit={onEdit}><Probe /></InlineEditProvider>);
    drag(screen.getByTitle('Drag to move the menu'));
    fireEvent.drop(screen.getByText('Below logo, right'));
    expect(onEdit).toHaveBeenCalledWith('header', null, 'menuPosition', 'below');
    expect(onEdit).toHaveBeenCalledWith('header', null, 'navAlignment', 'right');
  });

  it('one-row themes only offer alignment for the menu', () => {
    const onEdit = vi.fn();
    render(<InlineEditProvider sectionId="header" onEdit={onEdit}><Probe below={false} /></InlineEditProvider>);
    drag(screen.getByTitle('Drag to move the menu'));
    expect(screen.queryByText(/Below logo/)).toBeNull();
    fireEvent.drop(screen.getByText('Menu center'));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith('header', null, 'navAlignment', 'center');
  });

  it('reorders a menu link by dropping it on another', () => {
    const onEdit = vi.fn();
    render(<InlineEditProvider sectionId="header" onEdit={onEdit}><Probe /></InlineEditProvider>);
    drag(screen.getByTestId('nav-0'));
    fireEvent.drop(screen.getByTestId('nav-2'));
    expect(onEdit).toHaveBeenCalledWith('header', 'nav-0', 'moveTo', '2');
  });

  it('links from a shared Navigation menu are not draggable', () => {
    render(<InlineEditProvider sectionId="header" onEdit={vi.fn()}><Probe reorderable={false} /></InlineEditProvider>);
    expect(screen.getByTestId('nav-0').getAttribute('draggable')).toBeNull();
  });
});
