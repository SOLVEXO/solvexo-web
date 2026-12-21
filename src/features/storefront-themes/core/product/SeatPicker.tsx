import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { TokenStorage } from '@/api/services/auth';
import { useCartContext } from '@/contexts/CartContext';
import { ts } from '../../../../utils/tStatic';

interface Section { id: string; name: string; rows: number; seatsPerRow: number; price?: number | null }
interface MapData { sections: Section[]; taken: string[]; mine: string[]; maxPerOrder: number }

/** Plain, theme-neutral seat chooser for an event with a seat map. Renders nothing for any other product.
 *  The buyer picks seats, they are held for a few minutes, and the cart gets one ticket per seat. The server checks it all again at checkout. */
export function SeatPicker({ product, variantId, storeId }: { product: any; variantId?: string; storeId: string }) {
  const sections: Section[] = product?.type === 'digital' && product?.digital?.ticket?.enabled ? product.digital.ticket.seatSections ?? [] : [];
  const { addToCart } = useCartContext();
  const [map, setMap] = useState<MapData | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const productId: string | undefined = product?._id;
  const signedIn = !!TokenStorage.getToken();
  const has = sections.length > 0 && !!productId;

  const load = useCallback(async () => {
    if (!has) return;
    try {
      const m = (await client.get(`/api/public/tickets/${storeId}/${productId}/seats`)) as MapData;
      setMap(m);
      setPicked((p) => p.filter((id) => !m.taken.includes(id)));
    } catch { setMap(null); }
  }, [has, storeId, productId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- plain fetch on mount
  useEffect(() => { void load(); }, [load]);

  if (!has) return null;

  const max = map?.maxPerOrder ?? 20;
  const toggle = (id: string) => {
    setDone(false); setMsg(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= max ? p : [...p, id]));
  };

  async function addSeats() {
    if (!picked.length || !variantId) return;
    setBusy(true); setMsg(null);
    try {
      await client.put(`/api/tickets/me/seats/${productId}`, { seats: picked }, { params: { storeId } });
      const ok = await addToCart(String(productId), variantId, 'digital', picked.length);
      if (ok) setDone(true);
    } catch (e) {
      setMsg(errorMessage(e, ts('product.seatsFailed', 'Could not hold those seats. Pick again.')));
      void load();
    } finally { setBusy(false); }
  }

  return (
    <div className="my-3 flex flex-col gap-3" aria-label={ts('product.seatMap', 'Choose your seats')}>
      <p className="m-0 text-sm font-medium">{ts('product.seatMap', 'Choose your seats')}</p>
      {sections.map((s) => (
        <div key={s.id} className="flex flex-col gap-1">
          <p className="m-0 text-xs opacity-70">{s.name}{s.price ? ` · ${formatPrice(s.price, product?.currency ?? product?.variants?.[0]?.currency)}` : ''}</p>
          <div className="overflow-x-auto">
            <div className="inline-flex flex-col gap-1">
              {Array.from({ length: s.rows }, (_, r) => (
                <div key={r} className="flex items-center gap-1">
                  <span className="w-6 text-[11px] opacity-60" aria-hidden>{r + 1}</span>
                  {Array.from({ length: s.seatsPerRow }, (_, c) => {
                    const id = `${s.id}:${r + 1}:${c + 1}`;
                    const taken = !!map?.taken.includes(id);
                    const on = picked.includes(id);
                    return (
                      <button
                        key={id} type="button" disabled={taken || !map} aria-pressed={on}
                        aria-label={`${s.name}, ${ts('product.seatRow', 'row')} ${r + 1}, ${ts('product.seatNo', 'seat')} ${c + 1}${taken ? `, ${ts('product.seatTaken', 'taken')}` : ''}`}
                        onClick={() => toggle(id)}
                        className="size-6 shrink-0 rounded border border-current/40 text-[10px] disabled:cursor-not-allowed disabled:opacity-25"
                        style={on ? { background: 'currentColor' } : undefined}
                      >
                        <span className={on ? 'invert mix-blend-difference' : ''}>{c + 1}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
      {!signedIn
        ? <Link to="/login" className="text-sm font-medium underline">{ts('product.seatsSignIn', 'Sign in to choose seats')}</Link>
        : (
          <button type="button" disabled={busy || !picked.length || !variantId} onClick={() => void addSeats()} className="h-11 rounded-lg border border-current px-4 text-sm font-medium disabled:opacity-50">
            {picked.length ? ts('product.seatsAdd', 'Add {{n}} seat(s) to cart', { n: picked.length }) : ts('product.seatsPick', 'Pick your seats')}
          </button>
        )}
      {done && <p role="status" className="m-0 text-xs">{ts('product.seatsAdded', 'Added to your cart. Your seats are held for a few minutes.')}</p>}
      {msg && <p role="alert" className="m-0 text-xs">{msg}</p>}
    </div>
  );
}

function formatPrice(n: number, currency?: string): string {
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 2 }).format(n); } catch { return String(n); }
}
