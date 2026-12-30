import { useState } from 'react';
import { Modal } from '@/components/comman/ui/Modal';
import { Button, Input } from '@/components/comman/ui';
import type { DraftOrderItem } from '@/api/services/draftOrders';

/** Shopify "Add custom item": something that is not in the catalog (a fee, a service, a one-off product). */
export function CustomItemModal({ currencySymbol, onAdd, onClose }: { currencySymbol: string; onAdd: (item: DraftOrderItem) => void; onClose: () => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [ships, setShips] = useState(true);
  const [taxable, setTaxable] = useState(true);
  const amount = Number(price);
  const qty = Math.floor(Number(quantity));
  const valid = !!name.trim() && price.trim() !== '' && amount >= 0 && qty >= 1;

  const add = () => {
    if (!valid) return;
    onAdd({ productId: '', variantId: '', custom: true, taxable, type: ships ? 'physical' : 'digital', name: name.trim(), image: null, sku: null, options: [], quantity: qty, unitPrice: amount });
  };

  return (
    <Modal title="Add custom item" onClose={onClose}
      footer={<><Button variant="outline" type="button" onClick={onClose}>Cancel</Button><Button type="button" onClick={add} disabled={!valid}>Add item</Button></>}>
      <form onSubmit={e => { e.preventDefault(); add(); }}>
          <div className="flex flex-col gap-3">
            <Input label="Name" value={name} maxLength={255} onChange={e => setName(e.target.value)} autoFocus />
            <div className="grid grid-cols-2 gap-3">
              <Input label={`Price (${currencySymbol})`} type="number" min={0} step="any" value={price} onChange={e => setPrice(e.target.value)} />
              <Input label="Quantity" type="number" min={1} step={1} value={quantity} onChange={e => setQuantity(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-[13px] text-charcoal cursor-pointer"><input type="checkbox" checked={ships} onChange={e => setShips(e.target.checked)} />This item requires shipping</label>
            <label className="flex items-center gap-2 text-[13px] text-charcoal cursor-pointer"><input type="checkbox" checked={taxable} onChange={e => setTaxable(e.target.checked)} />Charge tax on this item</label>
          </div>
        {/* Enter in a field adds the item. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
