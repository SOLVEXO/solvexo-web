import { useState } from 'react';
import { ts } from '@/utils/tStatic';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import { TokenStorage } from '@/api/services/auth';
import { useRequireRealAccount } from '@/hooks/auth/useRequireRealAccount';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { useCartContext } from '@/contexts/CartContext';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useMoney } from '../../core/hooks/useMoney';
import { variantCanBuy } from '../../variantAvailability';
import { handleOf } from '@/utils/activeStoreText';
import { freshcartTheme as t } from '../theme.config';
import { EmptyState, SkeletonBlock } from '../ui/freshcartForm';
import { AccountLayout } from '../ui/freshcartAccount';
import { WithPageSections } from '../ui/freshcartPageSections';

export function FreshcartWishlistPage() {
  return <WithPageSections pageKey="wishlist"><FreshcartWishlistPageContent /></WithPageSections>;
}

function FreshcartWishlistPageContent() {
  const guest = useRequireRealAccount();
  useStorefrontSeo({ title: ts('nav.wishlist', 'Wishlist'), noindex: true });
  const { wishlistItems, loading, removeFromWishlist, wishlisting } = useWishlistContext();
  const { addToCart, adding } = useCartContext();
  const { money } = useMoney();
  const signedIn = TokenStorage.isLoggedIn();
  const count = wishlistItems.length;
  const [addedId, setAddedId] = useState<string | null>(null);

  const add = async (productId: string, variantId: string, physical: boolean) => {
    const ok = await addToCart(productId, variantId, physical ? 'physical' : 'digital', 1);
    if (ok) { setAddedId(variantId); window.setTimeout(() => setAddedId(null), 2000); }
  };

  return (
    <AccountLayout title={ts('wishlist.myWishlist', 'My Wishlist')}>
      {guest ? null : !signedIn ? (
        <EmptyState icon={<Heart size={24} aria-hidden />} title={ts('pg.sign_in_to_use_your_wishlist', 'Sign in to use your wishlist')} text={ts('pg.save_products_you_love_and_find_them_her', 'Save products you love and find them here on any device.')}
          action={<Link to="/login?redirect=%2Fwishlist" className="lb-btn" style={{ background: t.colors.accent, color: t.colors.accentInk, borderRadius: t.buttonRadiusPx }}>{ts('auth.signInLink', 'Sign in')}</Link>} />
      ) : loading ? (
        <div role="status" aria-label={ts('pg.loading_wishlist', 'Loading wishlist')}><SkeletonBlock h={170} rows={3} /></div>
      ) : count === 0 ? (
        <EmptyState icon={<Heart size={24} aria-hidden />} title={ts('pg.nothing_saved_yet', 'Nothing saved yet')} text={ts('pg.tap_the_heart_on_any_product_to_keep_it_', 'Tap the heart on any product to keep it here for later.')}
          action={<Link to="/search" className="lb-btn" style={{ background: t.colors.accent, color: t.colors.accentInk, borderRadius: t.buttonRadiusPx }}>{ts('pg.start_browsing', 'Start browsing')}</Link>} />
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {wishlistItems.map(item => {
            const { product, variants } = item;
            const variant = variants[0];
            if (!variant) return null;
            const isPhysical = product.productType === 'physical' || product.type === 'physical';
            const soldOut = !variantCanBuy(variant as never, !isPhysical);
            const image = variant.images?.[0] || product.images?.[0];
            const compare = variant.compareAtPrice != null && variant.compareAtPrice > variant.price ? variant.compareAtPrice : null;
            const busy = wishlisting === variant._id;
            const isAdding = adding === variant._id;
            return (
              <div key={product._id} className="col-span-12 mb-4 lg:col-span-6 xl:col-span-5 2xl:col-span-4">
                <div className="card h-full">
                  <div className="card-body p-6">
                    <Link to={`/product/${handleOf(product)}`} className="mb-4 block no-underline">
                      {image ? <img src={image} alt={product.name} loading="lazy" className="h-40 w-full object-cover" /> : <div className="flex h-40 w-full items-center justify-center bg-gray-50 text-gray-300"><Heart size={22} aria-hidden /></div>}
                    </Link>
                    <p className="mb-1 font-semibold text-gray-900">{product.name}</p>
                    <div className="mb-3 flex items-center justify-between">
                      <h5 className="m-0">
                        {compare != null && <span className="me-2 text-red-600 line-through">{money(compare, variant.currency)}</span>}
                        <span className="text-gray-900">{money(variant.price, variant.currency)}</span>
                      </h5>
                      {(product.averageRating ?? 0) > 0 && (
                        <div className="flex items-center justify-center">
                          <Star size={16} fill={t.colors.star} stroke={t.colors.star} aria-hidden />
                          <span className="ms-2 text-gray-600">{(product.averageRating ?? 0).toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={() => void add(product._id, variant._id, isPhysical)} disabled={soldOut}
                      className="lb-btn lb-btn-block bg-green-600 text-white" style={{ borderColor: '#16a34a' }}>
                      {soldOut ? ts('product.soldOut', 'Sold out') : isAdding ? ts('pg.adding', 'Adding…') : addedId === variant._id ? ts('pg.added', 'Added') : ts('product.addToCart', 'Add to cart')}
                    </button>
                    <button type="button" onClick={() => void removeFromWishlist(product._id, variant._id)} disabled={busy}
                      className="lb-btn lb-btn-sm mt-3 bg-transparent text-red-600" style={{ borderColor: '#fca5a5' }}>
                      {ts('checkout.remove', 'Remove')}
                    </button>
                    <span className="sr-only" role="status">{addedId === variant._id ? ts('pg.name_added_to_your_cart', '{{name}} added to your cart', { name: product.name }) : ''}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AccountLayout>
  );
}