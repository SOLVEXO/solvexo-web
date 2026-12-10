import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QuantityOfferCards, offerRows, pickTier, type QuantityTier } from './quantityOffers';

const tiers: QuantityTier[] = [
  { qty: 1, label: 'SINGLE', type: 'percent', value: 0 },
  { qty: 2, label: '2 PCS', type: 'percent', value: 5 },
];

describe('quantity offers', () => {
  it('computes tier totals and savings like the server', () => {
    const rows = offerRows(tiers, 464);
    expect(rows[0]).toMatchObject({ total: 464, savePct: 0 });
    expect(rows[1]).toMatchObject({ total: 881.6, original: 928, savePct: 5 });
    expect(pickTier(tiers, 3)?.label).toBe('2 PCS');
  });

  it('renders cards, marks the active one and sets the quantity on click', () => {
    const onQty = vi.fn();
    render(<QuantityOfferCards tiers={tiers} price={464} qty={1} onQty={onQty} show={(n) => `Rs.${n}`} />);
    expect(screen.getByRole('radio', { name: /SINGLE/ })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: /2 PCS/ }));
    expect(onQty).toHaveBeenCalledWith(2);
  });

  it('renders nothing without tiers', () => {
    const { container } = render(<QuantityOfferCards tiers={[]} price={464} qty={1} onQty={() => {}} show={String} />);
    expect(container).toBeEmptyDOMElement();
  });
});
