import type { ReactNode } from 'react';
import { Search, ShoppingBag, User } from 'lucide-react';
import type { Section } from '@/api/services/storefrontTypes';
import { GravitySectionRenderer } from '../sections';
import { applyMerchantThemeOverrides } from '../theme.config';
import { GRAVITY_DEMO_PRODUCTS, GRAVITY_DEMO_STORE } from './gravityDemoData';

/** Glass product cards like the real storefront: tall photo with a frosted name + price panel. */
function DemoProducts({ heading }: { heading: string }) {
  return (
    <section style={{ padding: '56px 50px', fontFamily: 'Figtree, system-ui, sans-serif' }}>
      <h2 style={{ margin: '0 0 24px', fontSize: 34, fontWeight: 400, color: '#252525' }}>{heading}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 17 }}>
        {GRAVITY_DEMO_PRODUCTS.map(p => (
          <article key={p.name} style={{ position: 'relative', aspectRatio: '7 / 10', overflow: 'hidden', background: '#e6e6e6' }}>
            <img src={p.img} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', left: 10, right: 10, bottom: 10, padding: '12px 14px', color: '#fff', background: 'color-mix(in srgb, #252525 58%, transparent)', backdropFilter: 'blur(10px)' }}>
              <div style={{ fontSize: 15 }}>{p.name}</div>
              <div style={{ fontSize: 15, marginTop: 4 }}>{p.price}</div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GravityDemoRenderer({ sections }: { sections: Section[] }) {
  return (
    <>
      {sections.map(s =>
        s._id === 'demo-products' ? (
          <DemoProducts key={s._id} heading={String(s.settings?.heading ?? 'TRENDING // NOW')} />
        ) : (
          <GravitySectionRenderer key={s._id} sections={[s]} />
        ),
      )}
    </>
  );
}

/** A floating dark header pill under a dark announcement pill, a white page and the charcoal footer with a white card. */
export function GravityDemoChrome({ children }: { children: ReactNode }) {
  applyMerchantThemeOverrides(null);
  const nav = ['MEN', 'WOMEN', 'PRESETS', 'PAGES', 'FEATURES'];
  return (
    <div className="gv-root flex min-h-screen flex-col" style={{ background: '#fff', fontFamily: 'Figtree, system-ui, sans-serif' }}>
      <div style={{ padding: '7px 0 0' }}>
        <div style={{ maxWidth: 940, margin: '0 auto', height: 39, background: '#252525', color: '#fff', fontSize: 12, display: 'grid', placeItems: 'center' }}>Fast Delivery, Secure Payments, Easy Returns Guaranteed</div>
      </div>
      <div style={{ maxWidth: 1020, margin: '7px auto 0', width: '100%', height: 60, background: '#252525', color: '#fff', display: 'flex', alignItems: 'center', gap: 28, padding: '0 22px' }}>
        <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: '.18em' }}>{GRAVITY_DEMO_STORE.name}</span>
        <nav style={{ display: 'flex', gap: 22, fontSize: 13, fontWeight: 700 }}>{nav.map(n => <span key={n}>{n}</span>)}</nav>
        <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 16 }}><Search size={18} /><User size={18} /><ShoppingBag size={18} /></span>
      </div>
      <main className="flex-1">{children}</main>
      <footer style={{ background: '#282828', color: '#fff', padding: '40px 50px 0', marginTop: 40 }}>
        <div style={{ background: '#fff', color: '#252525', padding: '36px 40px', textAlign: 'center' }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '.18em' }}>{GRAVITY_DEMO_STORE.name}</div>
          <p style={{ margin: '10px 0 0', fontSize: 13 }}>{GRAVITY_DEMO_STORE.tagline}</p>
        </div>
        <p style={{ margin: 0, padding: '18px 0', fontSize: 12, opacity: .7, textAlign: 'center' }}>© GRAVITY. All rights reserved.</p>
      </footer>
    </div>
  );
}
