import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const list = vi.fn();
const setPrice = vi.fn();
const removePrice = vi.fn();
const searchProducts = vi.fn();
const getProduct = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock('@/api/services/marketsSeller', () => ({
  apiListMarketPrices: (...a: unknown[]) => list(...a),
  apiSetMarketPrice: (...a: unknown[]) => setPrice(...a),
  apiRemoveMarketPrice: (...a: unknown[]) => removePrice(...a),
}));
vi.mock('@/api/services/store', () => ({ apiGetPublicStoreProducts: (...a: unknown[]) => searchProducts(...a) }));
vi.mock('@/api/services/product', () => ({ apiGetMyProductById: (...a: unknown[]) => getProduct(...a) }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ success: toastSuccess, error: toastError, info: vi.fn() }) }));

import { MarketProductPrices } from './MarketProductPrices';

const row = { id: 'r1', productId: 'p1', variantId: null, productName: 'Blue Shirt', image: null, variantLabel: null, fixedPrice: 25, compareAtPrice: 30, currency: 'EUR' };
const mount = () => render(<MarketProductPrices storeId="s1" marketId="m1" currency="EUR" />);

beforeEach(() => { vi.clearAllMocks(); });
afterEach(cleanup);

describe('MarketProductPrices', () => {
  it('lists the fixed prices of the market', async () => {
    list.mockResolvedValueOnce({ data: [row] });
    mount();
    expect(await screen.findByText('Blue Shirt')).toBeTruthy();
    expect(screen.getByText('All variants')).toBeTruthy();
  });

  it('says so when there are none', async () => {
    list.mockResolvedValueOnce({ data: [] });
    mount();
    expect(await screen.findByText(/no fixed prices yet/i)).toBeTruthy();
  });

  it('shows an error with a retry button when loading fails, and retry loads again', async () => {
    list.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce({ data: [row] });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Blue Shirt')).toBeTruthy();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('removes a price', async () => {
    list.mockResolvedValue({ data: [row] });
    removePrice.mockResolvedValueOnce({ success: true });
    mount();
    fireEvent.click(await screen.findByRole('button', { name: /remove price of blue shirt/i }));
    await waitFor(() => expect(removePrice).toHaveBeenCalledWith('s1', 'm1', 'r1'));
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('adds a price: search, pick, enter the price, save', async () => {
    list.mockResolvedValue({ data: [] });
    searchProducts.mockResolvedValue({ data: { products: [{ _id: 'p9', name: 'Red Cap' }] } });
    getProduct.mockResolvedValue({ data: { variants: [] } });
    setPrice.mockResolvedValueOnce({ success: true });
    mount();
    await screen.findByText(/no fixed prices yet/i);

    fireEvent.change(screen.getByLabelText('Product'), { target: { value: 'red' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Red Cap' }, { timeout: 3000 }));
    fireEvent.change(screen.getByLabelText(/price in eur/i), { target: { value: '19.5' } });
    fireEvent.click(screen.getByRole('button', { name: /save price/i }));

    await waitFor(() => expect(setPrice).toHaveBeenCalledWith('s1', 'm1', { productId: 'p9', variantId: null, fixedPrice: 19.5, compareAtPrice: null }));
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('refuses an empty price and a compare-at that is not higher', async () => {
    list.mockResolvedValue({ data: [] });
    searchProducts.mockResolvedValue({ data: { products: [{ _id: 'p9', name: 'Red Cap' }] } });
    getProduct.mockResolvedValue({ data: { variants: [] } });
    mount();
    await screen.findByText(/no fixed prices yet/i);
    fireEvent.change(screen.getByLabelText('Product'), { target: { value: 'red' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Red Cap' }, { timeout: 3000 }));

    fireEvent.click(screen.getByRole('button', { name: /save price/i }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/enter the price/i);

    fireEvent.change(screen.getByLabelText(/price in eur/i), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText(/compare-at/i), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: /save price/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/higher than the price/i));
    expect(setPrice).not.toHaveBeenCalled();
  });
});
