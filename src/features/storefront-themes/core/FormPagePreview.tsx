import type { CSSProperties, ReactNode } from 'react';
import { moneyText } from './money';
import { fieldMode, type CheckoutFieldKey } from './checkout/useCheckoutForm';
import type { CoreSectionPreviewContext } from '@/api/services/storefrontTypes';

type Palette = Record<string, string>;

const SAMPLE_ITEMS = [
  { name: 'Sample product', detail: 'Size: M', price: 2500, qty: 1 },
  { name: 'Another product', detail: '', price: 1800, qty: 2 },
];

/** Editor-only: what the real checkout / cart / sign-up / sign-in page looks like, drawn with the seller's current settings and the theme's colours. Not interactive. */
export function FormPagePreview({ part = 'page', ctx, colors, radius = 12 }: { part?: 'page' | 'items' | 'summary'; ctx: CoreSectionPreviewContext; colors: Palette; radius?: number }) {
  const fp = ctx.formPreview;
  if (!fp) return null;
  const ink = colors.ink ?? '#111', muted = colors.inkMuted ?? '#666', border = colors.border ?? '#ddd', bg = colors.bg ?? '#fff', alt = colors.bgAlt ?? '#f5f5f5', accent = colors.accent ?? ink;
  const s = fp.settings;
  const card: CSSProperties = { background: bg, border: `1px solid ${border}`, borderRadius: radius, padding: 20 };
  const wrap: CSSProperties = { maxWidth: 980, margin: '0 auto', padding: '24px 20px', color: ink, pointerEvents: 'none' };
  const Label = ({ children, required }: { children: ReactNode; required?: boolean }) => <span style={{ fontSize: 13, color: muted }}>{children}{required ? <b style={{ color: '#c0392b' }}> *</b> : null}</span>;
  const Box = ({ children }: { children?: ReactNode }) => <div style={{ height: 40, border: `1px solid ${border}`, borderRadius: Math.min(radius, 14), background: alt, display: 'flex', alignItems: 'center', padding: '0 12px', fontSize: 13, color: muted }}>{children}</div>;
  const Field = ({ label, required, value }: { label: ReactNode; required?: boolean; value?: string }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><Label required={required}>{label}</Label><Box>{value}</Box></div>;
  const Btn = ({ children }: { children: ReactNode }) => <div style={{ background: accent, color: bg, borderRadius: Math.min(radius * 2, 999), padding: '12px 20px', textAlign: 'center', fontWeight: 600, fontSize: 14 }}>{children}</div>;
  const Title = ({ children }: { children: ReactNode }) => <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 600 }}>{children}</h3>;
  const mode = (k: CheckoutFieldKey) => fieldMode(s.checkoutForm, k);
  const label = (k: 'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', d: string) => s.checkoutLabels?.[k]?.trim() || d;

  const subtotal = SAMPLE_ITEMS.reduce((n, i) => n + i.price * i.qty, 0);
  const free = Number(s.cartSettings?.freeShippingAbove) || 0;
  const cartMsg = (s.cartSettings?.message ?? '').trim();
  const bar = free > 0 && (
    <div style={{ marginBottom: 14 }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 500 }}>{subtotal >= free ? 'You have free shipping!' : `Add ${moneyText(free - subtotal, 'PKR')} more for free shipping`}</p>
      <div style={{ height: 8, borderRadius: 999, background: alt }}><div style={{ height: '100%', width: `${Math.min(100, Math.round((subtotal / free) * 100))}%`, borderRadius: 999, background: accent }} /></div>
    </div>
  );

  if (fp.pageKey === 'cart') {
    if (part === 'items') {
      return (
        <div style={wrap}><div style={card}>
          <Title>Your cart</Title>
          {SAMPLE_ITEMS.map(i => (
            <div key={i.name} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 0', borderTop: `1px solid ${border}` }}>
              <div style={{ width: 56, height: 56, background: alt, borderRadius: 10 }} />
              <div style={{ flex: 1 }}><div style={{ fontWeight: 500 }}>{i.name}</div>{i.detail && <div style={{ fontSize: 12, color: muted }}>{i.detail}</div>}</div>
              <div style={{ fontSize: 13, color: muted }}>x{i.qty}</div>
              <div style={{ fontWeight: 600 }}>{moneyText(i.price * i.qty, 'PKR')}</div>
            </div>
          ))}
        </div></div>
      );
    }
    return (
      <div style={wrap}><div style={{ ...card, background: alt }}>
        <Title>Order summary</Title>
        {bar}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 14 }}><span style={{ color: muted }}>Subtotal</span><b>{moneyText(subtotal, 'PKR')}</b></div>
        <Btn>Checkout</Btn>
        {cartMsg && <p style={{ margin: '12px 0 0', fontSize: 13, color: muted, textAlign: 'center' }}>{cartMsg}</p>}
      </div></div>
    );
  }

  if (fp.pageKey === 'checkout') {
    return (
      <div style={{ ...wrap, display: 'grid', gap: 16 }}>
        <div style={card}><Title>Contact</Title><Field label="Email" required value="you@example.com" /></div>
        <div style={card}>
          <Title>Delivery address</Title>
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label="Full name" required />
            {mode('phone') !== 'hidden' && <Field label={label('phone', 'Phone')} required={mode('phone') === 'required'} />}
            <Field label="Country" required value="Select a country" />
            <Field label="Address" required />
            {mode('addressLine2') !== 'hidden' && <Field label={label('addressLine2', 'Apartment, suite, etc. (optional)')} required={mode('addressLine2') === 'required'} />}
            {mode('city') !== 'hidden' && <Field label={label('city', 'City')} required={mode('city') === 'required'} />}
            {mode('state') !== 'hidden' && <Field label={label('state', 'State / province')} required={mode('state') === 'required'} />}
            {mode('zipCode') !== 'hidden' && <Field label={label('zipCode', 'Postal code')} required={mode('zipCode') === 'required'} />}
          </div>
        </div>
        {(mode('orderNote') !== 'hidden' || (s.checkoutFields ?? []).length > 0) && (
          <div style={card}>
            <div style={{ display: 'grid', gap: 12 }}>
              {mode('orderNote') !== 'hidden' && <Field label="Order note (optional)" />}
              {(s.checkoutFields ?? []).map(f => <Field key={f.id} label={f.label || 'Your question'} required={f.required} value={f.type === 'select' ? 'Choose...' : f.type === 'checkbox' ? '[ ]' : ''} />)}
            </div>
          </div>
        )}
        <div style={card}>
          <Title>Payment</Title>
          {mode('discountBox') !== 'hidden' && <div style={{ marginBottom: 12 }}><Field label="Discount code or gift card" /></div>}
          <div style={{ border: `1px solid ${border}`, borderRadius: Math.min(radius, 14), padding: 12, fontSize: 13, color: muted, marginBottom: 12 }}>Cash on delivery</div>
          {mode('marketingBox') !== 'hidden' && <p style={{ margin: '0 0 12px', fontSize: 13, color: muted }}>[ ] Email me with news and offers</p>}
          <Btn>Place order</Btn>
        </div>
        {(s.checkoutThankYou ?? '').trim() && <div style={{ ...card, background: alt }}><p style={{ margin: 0, fontSize: 12, color: muted }}>After the order, buyers see:</p><p style={{ margin: '6px 0 0', whiteSpace: 'pre-line' }}>{s.checkoutThankYou}</p></div>}
      </div>
    );
  }

  if (fp.pageKey === 'register') {
    return (
      <div style={{ ...wrap, maxWidth: 520 }}><div style={{ ...card, display: 'grid', gap: 12 }}>
        <Title>Create your account</Title>
        <Field label="Full name" required />
        <Field label="Email" required />
        {mode('registerPhone') !== 'hidden' && <Field label="Phone" required={mode('registerPhone') === 'required'} />}
        {mode('registerAddress') !== 'hidden' && <Field label="Address" required={mode('registerAddress') === 'required'} />}
        <Field label="Password" required />
        <Btn>Create account</Btn>
      </div></div>
    );
  }

  const narrow = (title: string, body: ReactNode) => <div style={{ ...wrap, maxWidth: 520 }}><div style={{ ...card, display: 'grid', gap: 12 }}><Title>{title}</Title>{body}</div></div>;
  const rows = (cols: string[], data: string[][]) => (
    <div style={wrap}><div style={card}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols.length}, 1fr)`, gap: 8, fontSize: 12, color: muted, paddingBottom: 8, borderBottom: `1px solid ${border}` }}>{cols.map(c => <span key={c}>{c}</span>)}</div>
      {data.map((r, i) => <div key={i} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols.length}, 1fr)`, gap: 8, fontSize: 14, padding: '12px 0', borderBottom: `1px solid ${border}` }}>{r.map((c, j) => <span key={j}>{c}</span>)}</div>)}
    </div></div>
  );
  switch (fp.pageKey) {
    case 'forgotPassword': return narrow('Forgot your password?', <><Field label="Email" required /><Btn>Send reset link</Btn></>);
    case 'resetPassword': return narrow('Set a new password', <><Field label="New password" required /><Field label="Confirm password" required /><Btn>Save password</Btn></>);
    case 'verifyOtp': return narrow('Enter the code we emailed you', <><div style={{ display: 'flex', gap: 8 }}>{[0, 1, 2, 3, 4, 5].map(n => <div key={n} style={{ flex: 1, height: 48, border: `1px solid ${border}`, borderRadius: 10, background: alt }} />)}</div><Btn>Verify</Btn></>);
    case 'account': return narrow('My account', <><Field label="Name" value="Your name" /><Field label="Email" value="you@example.com" /><Field label="Phone" /><Btn>Save changes</Btn></>);
    case 'orders': return rows(['Order', 'Date', 'Status', 'Total'], [['#1001', '12 Dec', 'Delivered', moneyText(4300, 'PKR')], ['#1002', '14 Dec', 'Shipped', moneyText(2500, 'PKR')]]);
    case 'orderDetail': return rows(['Item', 'Qty', 'Price'], [['Sample product', '1', moneyText(2500, 'PKR')], ['Another product', '2', moneyText(3600, 'PKR')]]);
    case 'addresses': return narrow('Saved addresses', <><div style={{ border: `1px solid ${border}`, borderRadius: 12, padding: 14, fontSize: 14 }}>Your name<br /><span style={{ color: muted }}>Street 1, City, Country</span></div><Btn>Add a new address</Btn></>);
    case 'wishlist': return <div style={{ ...wrap, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14 }}>{[1, 2, 3].map(n => <div key={n} style={card}><div style={{ height: 110, background: alt, borderRadius: 10, marginBottom: 10 }} /><div style={{ fontSize: 14 }}>Saved product {n}</div><div style={{ fontSize: 13, color: muted }}>{moneyText(1500 * n, 'PKR')}</div></div>)}</div>;
    default: break;
  }

  return (
    <div style={{ ...wrap, maxWidth: 520 }}><div style={{ ...card, display: 'grid', gap: 12 }}>
      <Title>Sign in</Title>
      <Field label="Email" required />
      <Field label="Password" required />
      <Btn>Sign in</Btn>
    </div></div>
  );
}
