import { Link, useNavigate } from 'react-router-dom';
import { CartExtras } from '../../core/cart/CartExtras';
import { ts, tsNodes } from '@/utils/tStatic';
import { useCartContext } from '@/contexts/CartContext';
import { GravitySkeleton } from '../ui/gravityUi';
import { GravityCartEmpty, GravityCartLine, GravityQty, GravityRecommended, useGravityMoney } from '../components/GravityCartParts';
import { GravityShippingEstimate } from '../components/GravityShippingEstimate';
import { gravityCfg } from '../gravitySettings';
import { GravityShippingWord } from '../components/GravityShippingWord';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import '../gravity-cart.css';

/** Cart page: a banner (from the layout), a dark-headed product table and the dark "Order Summary" card. */
export function GravityCartPage() {
  const navigate = useNavigate();
  const { cart, loading, error, clearCart } = useCartContext();
  const { fmt, unit, total, discount } = useGravityMoney();
  const items = cart?.items ?? [];
  const disc = discount(cart, items);
  const cfg = gravityCfg.cart;
  const hasUnavailable = items.some(i => i.unavailable);
  useGravityPageTitle(ts('cart.title', 'Cart'));

  if (loading && !cart) return <div style={{ padding: '40px 0' }}><GravitySkeleton h={200} rows={4} /></div>;
  if (items.length === 0) return <GravityCartEmpty onContinue={() => navigate('/search')} />;

  return (
    <>
      <div className="gxk-page">
        <div>
          <h1>{items.length === 1 ? ts('cart.titleOne', 'Cart - 1 item') : ts('cart.titleMany', 'Cart - {{count}} items', { count: items.length })}</h1>
          {error && <p role="alert" style={{ color: '#E10600', fontSize: 14 }}>{error}</p>}
          <div className="gxk-head" aria-hidden>
            <span>{ts('cart.product', 'Products')}</span><span>{ts('cart.price', 'Price')}</span><span>{ts('cart.qty', 'Quantity')}</span><span>{ts('cart.totalCol', 'Total')}</span>
          </div>
          <ul className="gxk-rows">
            {items.map(i => (
              <li key={`${i.productId}:${i.productVariantId}`} className="gxk-row">
                <ul className="gxk-lines"><GravityCartLine item={i} page /></ul>
                <div className="gxk-cell">{fmt(i, unit(i))}</div>
                <div className="gxk-cell gxk-cell-qty"><GravityQty item={i} /></div>
                <div className="gxk-cell">{fmt(i, unit(i) * i.quantity)}</div>
              </li>
            ))}
          </ul>
          <p style={{ margin: '14px 0 0' }}><button type="button" onClick={() => clearCart()} style={{ background: 'none', border: 0, padding: 0, font: 'inherit', fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{ts('cart.clear', 'Clear cart')}</button></p>
          <GravityShippingEstimate items={items} />
        </div>

        <aside className="gxk-side" aria-label={ts('cart.orderSummary', 'Order Summary')}>
          <h2>{ts('cart.orderSummary', 'Order Summary')}</h2>
          {disc && <div className="gxk-est"><span>{ts('checkout.automaticDiscount', 'Automatic discount')}:</span><b>-{disc.text}</b></div>}
          <div className="gxk-est"><span>{ts('cart.estimatedTotal', 'Estimated total:')}</span><b>{disc ? disc.total : total(items)}</b></div>
          {cfg.tax && <p className="gxk-tax" style={{ marginTop: 8 }}>{tsNodes('cart.taxNote', 'Taxes, discounts and {{shipping}} calculated at checkout.', { shipping: <GravityShippingWord /> })}</p>}
          {(cfg.note || cfg.discount) && (
            <div className="gxk-links">
              {cfg.note ? <Link to="/checkout">{ts('cart.orderInstructions', 'Order instructions')}</Link> : <span />}
              {cfg.discount && <Link to="/checkout">{ts('cart.applyDiscount', 'Apply discount code')}</Link>}
            </div>
          )}
          <CartExtras items={items} />
          {hasUnavailable
            ? <p role="alert" style={{ color: '#FCA5A5', fontSize: 13 }}>{ts('cart.removeUnavailable', 'Remove the unavailable items to continue.')}</p>
            : <button type="button" className="gxk-btn is-light" onClick={() => navigate('/checkout')}>{ts('cart.checkoutBtn', 'Checkout')}</button>}
          <button type="button" className="gxk-btn is-ghost" onClick={() => navigate('/search')}>{ts('cart.continueShopping', 'Continue shopping')}</button>
        </aside>
      </div>
      <GravityRecommended inCart={items.map(i => i.productId)} />
    </>
  );
}
