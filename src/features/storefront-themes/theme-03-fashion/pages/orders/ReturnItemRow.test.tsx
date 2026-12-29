import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { apiRequestReturn, type OrderLineItem } from '@/api/services/orders';
import { ReturnItemRow } from './ReturnItemRow';

vi.mock('@/api/services/orders', () => ({ apiRequestReturn: vi.fn(() => Promise.resolve({})) }));
afterEach(cleanup);

const item = { itemId: 'i1', name: 'Mug', image: null, type: 'physical', quantity: 3, returnStatus: 'none' } as unknown as OrderLineItem;

describe('buyer return of some units', () => {
  it('sends the chosen quantity and says how many are going back', async () => {
    render(<MemoryRouter><ul><ReturnItemRow orderId="o1" item={item} /></ul></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Request return' }));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Chipped' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    await waitFor(() => expect(apiRequestReturn).toHaveBeenCalledWith('o1', { reason: 'Chipped', itemIds: ['i1'], quantities: { i1: 2 } }));
    expect(await screen.findByText(/Returning 2 of 3/)).toBeTruthy();
  });
});
