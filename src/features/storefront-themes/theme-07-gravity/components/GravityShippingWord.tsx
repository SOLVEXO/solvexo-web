import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { usePublicPages } from '../../core/hooks/usePublicLists';

/** The word "shipping" in the cart note: a link only when the store has published a shipping policy (like Shopify). */
export function GravityShippingWord({ onClick }: { onClick?: () => void }) {
  const { store } = useStorefront();
  const policy = usePublicPages(store.storeId).find(p => p.policyType === 'shipping_policy');
  const word = ts('cart.shipping', 'shipping');
  return policy ? <Link to={`/${policy.slug}`} onClick={onClick}>{word}</Link> : <>{word}</>;
}
