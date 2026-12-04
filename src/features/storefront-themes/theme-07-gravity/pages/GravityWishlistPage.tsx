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
import { gravityTheme as t } from '../theme.config';
import { EmptyState, SkeletonBlock } from '../ui/gravityForm';
import { WithPageSections } from '../ui/gravityPageSections';
import { GravityBox } from '../ui/gravityUiPort';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import '../gravity-content.css';

/** `/wishlist` - Gravity wishlist: a 4-column grid of product cards. */
export function GravityWishlistPage() {
  return <WithPageSections pageKey="wishlist"><GravityWishlistPageContent /></WithPageSections>;
}

function GravityWishlistPageContent() {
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

  useGravityPageTitle(ts('wishlist.myWishlist', 'My Wishlist'));
  const signInBtn = { background: '#252525', color: '#fff', borderRadius: 0 } as const;

  return (
    <div className="gxl-wrap" style={{ fontFamily: t.fonts.body, color: t.colors.ink }}>
      <GravityBox>
      <h1 className="sr-only">{ts('wishlist.myWishlist', 'My Wishlist')}</h1>
      {guest ? null : !signedIn ? (
        <EmptyState icon={<Heart size={24} aria-hidden />} title={ts('pg.sign_in_to_use_your_wishlist', 'Sign in to use your wishlist')} text={ts('pg.save_products_you_love_and_find_them_her', 'Save products you love and find them here on any device.')}
          action={<Link to="/login?redirect=%2Fwishlist" className="gxl-btn" style={{ height: 44, padding: '0 28px' }}>{ts('auth.signInLink', 'Sign in')}</Link>} />
      ) : loading ? (
        <div role="status" aria-label={ts('pg.loading_wishlist', 'Loading wishlist')}><SkeletonBlock h={170} rows={3} /></div>
      ) : count === 0 ? (
        <EmptyState icon={<Heart size={24} aria-hidden />} title={ts('pg.nothing_saved_yet', 'Nothing saved yet')} text={ts('pg.tap_the_heart_on_any_product_to_keep_it_', 'Tap the heart on any product to keep it here for later.')}
          action={<Link to="/search" className="gxl-btn" style={{ height: 44, padding: '0 28px' }}>{ts('pg.start_browsing', 'Start browsing')}</Link>} />
      ) : (
        <ul className="gxw-grid">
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
              <li key={product._id} className="gxw-card">
                <Link to={`/product/${handleOf(product)}`} className="gxw-img">
                  {image ? <img src={image} alt={product.name} loading="lazy" /> : <span aria-hidden><Heart size={22} /></span>}
                </Link>
                <div className="gxw-info">
                  <Link to={`/product/${handleOf(product)}`} className="gxw-name">{product.name}</Link>
                  <p className="gxw-price">
                    {compare != null && <s>{money(compare, variant.currency)}</s>}
                    <span>{money(variant.price, variant.currency)}</span>
                    {(product.averageRating ?? 0) > 0 && <em><Star size={13} fill={t.colors.star} stroke={t.colors.star} aria-hidden /> {(product.averageRating ?? 0).toFixed(1)}</em>}
                  </p>
                  <button type="button" onClick={() => void add(product._id, variant._id, isPhysical)} disabled={soldOut} className="gxl-btn" style={signInBtn}>
                    {soldOut ? ts('product.soldOut', 'Sold out') : isAdding ? ts('pg.adding', 'Adding…') : addedId === variant._id ? ts('pg.added', 'Added') : ts('product.addToCart', 'Add to cart')}
                  </button>
                  <button type="button" onClick={() => void removeFromWishlist(product._id, variant._id)} disabled={busy} className="gxw-remove">{ts('checkout.remove', 'Remove')}</button>
                  <span className="sr-only" role="status">{addedId === variant._id ? ts('pg.name_added_to_your_cart', '{{name}} added to your cart', { name: product.name }) : ''}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </GravityBox>
    </div>
  );
}
