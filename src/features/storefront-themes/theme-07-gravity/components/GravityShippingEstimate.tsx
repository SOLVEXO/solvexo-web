import { useMemo, useState, type FormEvent } from 'react';
import { ts } from '@/utils/tStatic';
import { apiEstimateShipping, type ShippingEstimate } from '@/api/services/shippingEstimate';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { CartItem } from '@/api/services/cart';
import { displayMoney } from '../../core/money';
import { localizedCountryOptions } from '../../core/countryOptions';
import { useGravityMoney } from './GravityCartParts';

/** Cart page "Estimated shipping": country + ZIP, priced by the store's own shipping zones. The final rate is set at checkout. */
export function GravityShippingEstimate({ items }: { items: CartItem[] }) {
  const { store } = useStorefront();
  const { conv } = useGravityMoney();
  const countries = useMemo(() => localizedCountryOptions(), []);
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  // tied to the cart it was asked for, so a changed quantity never keeps showing an old price
  const [answer, setAnswer] = useState<{ key: string; data: ShippingEstimate } | null>(null);
  const lines = items.filter(i => i.type !== 'digital' && !i.unavailable).map(i => ({ variantId: i.productVariantId, quantity: i.quantity }));
  const key = `${country}|${city}|${zip}|${lines.map(l => `${l.variantId}x${l.quantity}`).join(',')}`;
  if (lines.length === 0) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!country) { setFailed(ts('gv.chooseCountry', 'Choose a country first.')); return; }
    setBusy(true); setFailed(null);
    try {
      const res = await apiEstimateShipping({ storeId: store.storeId, country, city: city.trim() || undefined, zip: zip.trim() || undefined, lines });
      setAnswer({ key, data: res.data });
    } catch {
      setFailed(ts('gv.estimateFailed', "We couldn't calculate shipping. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const shown = answer && answer.key === key ? answer.data : null;

  return (
    <form className="gxk-ship" onSubmit={e => void submit(e)} noValidate>
      <h2>{ts('gv.estimatedShipping', 'Estimated shipping')}</h2>
      <select aria-label={ts('gv.country', 'Country')} value={country} onChange={e => setCountry(e.target.value)}>
        <option value="">---</option>
        {countries.map(c => <option key={c.code} value={c.name}>{c.label}</option>)}
      </select>
      <input aria-label={ts('gv.city', 'City')} placeholder={ts('gv.city', 'City')} value={city} maxLength={80} autoComplete="address-level2" onChange={e => setCity(e.target.value)} />
      <input aria-label={ts('gv.zip', 'Pincode / ZIP')} placeholder={ts('gv.enterZip', 'Enter pincode / ZIP')} value={zip} maxLength={20} autoComplete="postal-code" onChange={e => setZip(e.target.value)} />
      <button type="submit" disabled={busy}>{busy ? ts('pg.loading', 'Loading') + '…' : ts('gv.calculateShipping', 'Calculate Shipping')}</button>
      <div role="status" className="gxk-ship-out">
        {failed && <p className="is-err">{failed}</p>}
        {shown && (shown.rates.length === 0
          ? <p>{ts('gv.noRates', 'No delivery option for this address. Other options may appear at checkout.')}</p>
          : <ul>{shown.rates.map((r, i) => <li key={`${r.name}-${i}`}><span>{r.name}</span><b>{r.price === 0 ? ts('checkout.free', 'Free') : displayMoney(conv, r.price, shown.currency)}</b></li>)}</ul>)}
      </div>
    </form>
  );
}
