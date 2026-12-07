import { fashionTheme as t } from '../theme.config';
import { DEMO_PRODUCTS } from './fashionDemoData';
import { FashionProductCard } from '../components/FashionProductCard';
import { PageBox } from '../pages/pageParts';

const IMG = '/theme-demo/maison';

export function DemoCollectionPage() {
  const products = DEMO_PRODUCTS.map(p => ({
    _id: p._id,
    slug: p.slug,
    name: p.name,
    images: [p.image],
    defaultVariantPrice: parseFloat(p.price.replace('$', '')),
    compareAtPrice: p.comparePrice ? parseFloat(p.comparePrice.replace('$', '')) : null,
    inStock: !p.soldOut,
    tags: [p.tag],
    variants: p.variants.map(v => ({ _id: v._id, options: [{ name: 'Size', value: v.name }], images: [p.image] })),
    averageRating: p.rating,
  }));

  return (
    <PageBox padY={false}>
      <header className="relative mt-3 grid overflow-hidden" style={{ borderRadius: 28, background: t.colors.bgAlt, minHeight: 'clamp(220px, 34vh, 340px)' }}>
        <img src={`${IMG}/cat-apparel.jpg`} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,.55), rgba(0,0,0,.1) 70%)' }} />
        <div className="fx-on-image relative z-10 self-end p-6 md:p-10" style={{ color: '#fff' }}>
          <h1 className="m-0 text-[clamp(30px,4.6vw,56px)] font-medium leading-[1.05] tracking-tight">All products</h1>
          <div className="mt-3 max-w-[620px] text-base leading-relaxed opacity-90">Browse the full collection.</div>
        </div>
      </header>
      <div className="mt-6">
        <div className="grid grid-cols-2 fx-grid-gap lg:grid-cols-4">
          {products.map((p) => (
            <FashionProductCard key={p._id} product={p as any} currency="USD" />
          ))}
        </div>
      </div>
    </PageBox>
  );
}

export function DemoProductPage() {
  const p = DEMO_PRODUCTS[0];
  return (
    <PageBox padY={false}>
      <div className="grid gap-8 lg:grid-cols-2" style={{ padding: '24px 0' }}>
        <div>
          <img src={p.image} alt={p.name} style={{ width: '100%', borderRadius: 16, aspectRatio: '3/4', objectFit: 'cover' }} />
          <div className="mt-3 grid grid-cols-4 gap-2">
            {p.variants.map((v, i) => (
              <img key={v._id} src={p.image} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8, border: i === 0 ? `2px solid ${t.colors.accent}` : `1px solid ${t.colors.border}` }} />
            ))}
          </div>
        </div>
        <div>
          <p style={{ color: t.colors.inkMuted, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>{p.tag}</p>
          <h1 style={{ fontSize: 32, fontWeight: 600, marginBottom: 8, fontFamily: t.fonts.display }}>{p.name}</h1>
          <p style={{ fontSize: 24, fontWeight: 600, marginBottom: 16 }}>{p.price}</p>
          <p style={{ color: t.colors.inkMuted, fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>A considered piece in honest fabrics, made to be worn on repeat. Available in multiple sizes.</p>
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
            {p.variants.map(v => (
              <button key={v._id} style={{ padding: '8px 16px', border: `1px solid ${t.colors.border}`, borderRadius: t.buttonRadiusPx, background: t.colors.bg, color: t.colors.ink, fontSize: 13, cursor: 'pointer', fontFamily: t.fonts.body }}>{v.name}</button>
            ))}
          </div>
          <button style={{ width: '100%', padding: '14px 24px', background: t.colors.accent, color: t.colors.accentInk, border: 'none', borderRadius: t.buttonRadiusPx, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: t.fonts.body }}>Add to cart</button>
        </div>
      </div>
    </PageBox>
  );
}

export function DemoCartPage() {
  const cartItems = DEMO_PRODUCTS.slice(0, 3);
  const subtotal = cartItems.reduce((sum, p) => sum + parseFloat(p.price.replace('$', '')), 0);
  return (
    <PageBox>
      <h1 className="m-0 mb-8 text-[clamp(28px,4vw,48px)] font-medium leading-[1.1] tracking-tight">Your cart</h1>
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {cartItems.map(p => (
              <li key={p._id} className="flex gap-4 p-4 md:gap-6 md:p-5" style={{ border: `1px solid ${t.colors.border}`, borderRadius: 20 }}>
                <div className="size-24 shrink-0 overflow-hidden md:size-28" style={{ background: t.colors.bgAlt, borderRadius: 14 }}>
                  <img src={p.image} alt={p.name} className="size-full object-cover" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div>
                    <p className="m-0 font-semibold" style={{ color: t.colors.ink }}>{p.name}</p>
                    <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}>{p.tag}</p>
                  </div>
                  <p className="m-0 font-semibold" style={{ color: t.colors.ink }}>{p.price}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="grid size-8 place-items-center rounded-lg" style={{ border: `1px solid ${t.colors.border}`, background: t.colors.bg, cursor: 'pointer' }}>−</button>
                  <span className="font-semibold">1</span>
                  <button className="grid size-8 place-items-center rounded-lg" style={{ border: `1px solid ${t.colors.border}`, background: t.colors.bg, cursor: 'pointer' }}>+</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-4">
          <div style={{ background: t.colors.bgAlt, borderRadius: 16, padding: 24, alignSelf: 'start' }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Order summary</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14 }}>
              <span>Subtotal</span><span>${subtotal}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: 14 }}>
              <span>Shipping</span><span style={{ color: t.colors.inkMuted }}>Calculated at checkout</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 16, borderTop: `1px solid ${t.colors.border}`, paddingTop: 16, marginBottom: 16 }}>
              <span>Total</span><span>${subtotal}</span>
            </div>
            <button style={{ width: '100%', padding: '14px 24px', background: t.colors.accent, color: t.colors.accentInk, border: 'none', borderRadius: t.buttonRadiusPx, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: t.fonts.body }}>Checkout</button>
          </div>
        </div>
      </div>
    </PageBox>
  );
}

export function DemoAboutPage() {
  return (
    <PageBox>
      <h1 className="m-0 mb-6 text-[clamp(30px,4.6vw,56px)] font-medium leading-[1.05] tracking-tight">About us</h1>
      <p style={{ color: t.colors.inkMuted, fontSize: 16, lineHeight: 1.7, maxWidth: 640 }}>We work with small mills and keep our runs short, so every piece is cut with care and sold at an honest price. Our collection is designed to be worn on repeat — considered pieces in honest fabrics that last.</p>
    </PageBox>
  );
}

export function DemoBlogPage() {
  return (
    <PageBox>
      <h1 className="m-0 mb-6 text-[clamp(30px,4.6vw,56px)] font-medium leading-[1.05] tracking-tight">Journal</h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {['Soft layers for slow weekends', 'How we source our fabrics', 'Behind the scenes: making the trench'].map((title, i) => (
          <div key={i} style={{ borderRadius: 16, overflow: 'hidden', border: `1px solid ${t.colors.border}` }}>
            <img src={`${IMG}/story.jpg`} alt="" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />
            <div style={{ padding: 16 }}>
              <p style={{ fontWeight: 600, marginBottom: 4 }}>{title}</p>
              <p style={{ color: t.colors.inkMuted, fontSize: 13 }}>A short excerpt of the article goes here to give the reader a preview of what to expect.</p>
            </div>
          </div>
        ))}
      </div>
    </PageBox>
  );
}

export function DemoContactPage() {
  return (
    <PageBox>
      <h1 className="m-0 mb-6 text-[clamp(30px,4.6vw,56px)] font-medium leading-[1.05] tracking-tight">Contact us</h1>
      <div style={{ display: 'grid', gap: 16, maxWidth: 480 }}>
        <input placeholder="Name" style={{ padding: '12px 16px', border: `1px solid ${t.colors.border}`, borderRadius: t.buttonRadiusPx, fontSize: 14, fontFamily: t.fonts.body }} />
        <input placeholder="Email" style={{ padding: '12px 16px', border: `1px solid ${t.colors.border}`, borderRadius: t.buttonRadiusPx, fontSize: 14, fontFamily: t.fonts.body }} />
        <textarea placeholder="Message" rows={4} style={{ padding: '12px 16px', border: `1px solid ${t.colors.border}`, borderRadius: t.buttonRadiusPx, fontSize: 14, fontFamily: t.fonts.body, resize: 'vertical' }} />
        <button style={{ padding: '14px 24px', background: t.colors.accent, color: t.colors.accentInk, border: 'none', borderRadius: t.buttonRadiusPx, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: t.fonts.body, justifySelf: 'start' }}>Send message</button>
      </div>
    </PageBox>
  );
}

export function DemoFaqPage() {
  return (
    <PageBox>
      <h1 className="m-0 mb-6 text-[clamp(30px,4.6vw,56px)] font-medium leading-[1.05] tracking-tight">Frequently asked questions</h1>
      <div style={{ maxWidth: 720 }}>
        {[['How long does shipping take?', 'Standard shipping takes 3-5 business days. Express shipping is available at checkout.'], ['What is your return policy?', 'We offer 30-day returns on all unworn items with original tags.'], ['Do you ship internationally?', 'Yes, we ship to over 40 countries worldwide.']].map(([q, a], i) => (
          <div key={i} style={{ padding: '20px 0', borderBottom: `1px solid ${t.colors.border}` }}>
            <p style={{ fontWeight: 600, marginBottom: 8 }}>{q}</p>
            <p style={{ color: t.colors.inkMuted, fontSize: 14, lineHeight: 1.6 }}>{a}</p>
          </div>
        ))}
      </div>
    </PageBox>
  );
}