import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CustomItemModal } from './CustomItemModal';

afterEach(cleanup);

describe('CustomItemModal', () => {
  it('adds a custom line only once it has a name and a price', () => {
    const onAdd = vi.fn();
    render(<CustomItemModal currencySymbol="Rs" onAdd={onAdd} onClose={() => {}} />);
    const add = screen.getByRole('button', { name: 'Add item' }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: ' Gift wrap ' } });
    fireEvent.change(screen.getByLabelText('Price (Rs)'), { target: { value: '150' } });
    fireEvent.click(screen.getByLabelText('This item requires shipping'));
    fireEvent.click(add);
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ custom: true, name: 'Gift wrap', unitPrice: 150, quantity: 1, type: 'digital', taxable: true }));
  });
});
