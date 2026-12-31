import { ts } from '@/utils/tStatic';

/** A variant sold by weight: its price is the price of one kilogram. */
export function PerKg({ variant }: { variant: { soldByWeight?: boolean } | null | undefined }) {
  return variant?.soldByWeight ? <span className="text-sm opacity-70">{ts('product.perKg', 'per kg')}</span> : null;
}
