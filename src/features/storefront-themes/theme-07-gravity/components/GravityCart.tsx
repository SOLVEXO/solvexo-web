import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ts, tsNodes } from '@/utils/tStatic';
import { useCartContext } from '@/contexts/CartContext';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { CartDrawerContext } from '../../cartDrawerContext';
import { GravityDrawer } from '../ui/GravityDrawer';
import { gravityCfg } from '../gravitySettings';
import { GravityShippingWord } from './GravityShippingWord';
import { GravityCartEmpty, GravityCartLine, GravityRecommended, useGravityMoney } from './GravityCartParts';
import '../gravity-cart.css';

/** Provides the shared cart-drawer context (product cards and sections call `useCartDrawer`) and draws Gravity's "My Cart" drawer. */
export function GravityCartProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  // Open state is tied to the path it was opened on, so navigating anywhere dismisses it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === location.pathname;
  const navigate = useNavigate();
  const { theme: storeTheme } = useStorefront();
  const cartPage = (storeTheme?.theme as { cartType?: string } | undefined)?.cartType === 'page';
  const openDrawer = useCallback(() => { if (cartPage) navigate('/cart'); else setOpenPath(location.pathname); }, [cartPage, navigate, location.pathname]);
  const closeDrawer = useCallback(() => setOpenPath(null), []);
  const value = useMemo(() => ({ open, openDrawer, closeDrawer, mounted: true }), [open, openDrawer, closeDrawer]);
  return (
    <CartDrawerContext.Provider value={value}>
      {children}
      <CartDrawer open={open} onClose={closeDrawer} />
    </CartDrawerContext.Provider>
  );
}

function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { cart, loading, error } = useCartContext();
  const { total, discount } = useGravityMoney();
  const items = cart?.items ?? [];
  const disc = discount(cart, items);
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const go = (to: string) => { onClose(); navigate(to); };
  const cfg = gravityCfg.cart;
  const title = (
    <>
      <span>{ts('cart.myCart', 'My Cart')}</span>
      <span className="gxk-count">{count === 1 ? ts('cart.oneItem', '1 item') : ts('cart.nItemsShort', '{{count}} items', { count })}</span>
    </>
  );

  const footer = items.length > 0 && (
    <div className="gxk-foot">
      {(cfg.note || cfg.discount) && (
        <div className="gxk-links">
          {cfg.note ? <Link to="/checkout" onClick={onClose}>{ts('cart.orderInstructions', 'Order instructions')}</Link> : <span />}
          {cfg.discount && <Link to="/checkout" onClick={onClose}>{ts('cart.applyDiscount', 'Apply discount code')}</Link>}
        </div>
      )}
      {disc && <div className="gxk-est"><span>{ts('checkout.automaticDiscount', 'Automatic discount')}:</span><b>-{disc.text}</b></div>}
      <div className="gxk-est"><span>{ts('cart.estimatedTotal', 'Estimated total:')}</span><b>{disc ? disc.total : total(items)}</b></div>
      {cfg.tax && <p className="gxk-tax">{tsNodes('cart.taxNote', 'Taxes, discounts and {{shipping}} calculated at checkout.', { shipping: <GravityShippingWord onClick={onClose} /> })}</p>}
      <div className="gxk-btns">
        <button type="button" className="gxk-btn is-dark" onClick={() => go('/cart')}>{ts('cart.viewCart', 'View cart')}</button>
        <button type="button" className="gxk-btn is-light" disabled={items.some(i => i.unavailable)} onClick={() => go('/checkout')}>{ts('cart.checkoutBtn', 'Checkout')}</button>
      </div>
    </div>
  );

  return (
    <GravityDrawer open={open} onClose={onClose} title={title} label={ts('cart.myCart', 'My Cart')} footer={footer || undefined}>
      {error && <p role="alert" style={{ color: '#E10600', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}
      {loading && !cart && <p style={{ fontSize: 14 }}>{ts('pg.loading', 'Loading')}…</p>}
      {!loading && items.length === 0 && <GravityCartEmpty inDrawer onContinue={() => go('/search')} />}
      {items.length > 0 && (
        <>
          <ul className="gxk-lines">{items.map(i => <GravityCartLine key={`${i.productId}:${i.productVariantId}`} item={i} onNavigate={onClose} />)}</ul>
          <GravityRecommended inCart={items.map(i => i.productId)} />
        </>
      )}
    </GravityDrawer>
  );
}
