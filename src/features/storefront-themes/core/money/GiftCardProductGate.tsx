import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { apiGetGiftCardPublicSettings } from '../../../../api/services/giftCards';
import { useStorefront } from '../../../storefront/StorefrontContext';
import { useLoad } from '../pageHooks';

/** A store that sells gift cards as a product has no separate purchase page (Shopify): `/gift-cards` goes to that product.
 *  It sits OUTSIDE the sign-in wall, so a visitor who is not signed in gets there too. */
export function GiftCardProductGate({ children }: { children: ReactNode }) {
  const { store } = useStorefront();
  const { data, loading } = useLoad(() => apiGetGiftCardPublicSettings(store.storeId), [store.storeId]);
  if (loading) return null;
  const slug = data?.data?.productSlug;
  return slug ? <Navigate to={`/product/${slug}`} replace /> : <>{children}</>;
}
