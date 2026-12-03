import type { ReactNode } from 'react';
import { Search, ShoppingCart, Heart, User, Mail } from 'lucide-react';
import type { Section } from '@/api/services/storefrontTypes';
import { FreshcartSectionRenderer } from '../sections';
import { freshcartTheme as t, applyMerchantThemeOverrides } from '../theme.config';
import { FRESHCART_DEMO_STORE } from './freshcartDemoData';

const DEMO_PRODUCTS = [
  { name: 'Fresh Bananas', ref: '1 kg', price: '$1.20' },
  { name: 'Organic Avocados', ref: 'pack of 4', price: '$3.50' },
  { name: 'Whole Milk', ref: '1 L', price: '$0.95' },
  { name: 'Sourdough Bread', ref: '400 g', price: '$2.40' },
];

function DemoProducts({ heading }: { heading: string }) {
  return (
    <section className="py-12" style={{ padding: `${t.layout.sectionPadY} ${t.layout.containerPadX}`, fontFamily: t.fonts.body }}>
      <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth }}>
        <h2 className="m-0 mb-6 text-2xl font-bold tracking-tight text-gray-900">{heading}</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
          {DEMO_PRODUCTS.map(p => (
            <article key={p.ref} className="fc-product-card p-4 bg-white flex flex-col justify-between">
              <div className="mb-3 flex aspect-square w-full items-center justify-center rounded-2xl bg-gray-50 p-3">
                <span className="text-[10px] font-semibold text-stone-400">IMAGE</span>
              </div>
              <div>
                <h3 className="m-0 text-sm font-semibold leading-snug text-gray-900">{p.name}</h3>
                <p className="mt-1 text-[11px] text-stone-400">{p.ref}</p>
                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span className="text-sm font-bold text-gray-900">{p.price}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-white">
                    <ShoppingCart size={13} />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FreshcartDemoRenderer({ sections }: { sections: Section[] }) {
  return (
    <>
      {sections.map(s =>
        s._id === 'demo-products' ? (
          <DemoProducts key={s._id} heading={String(s.settings?.heading ?? 'Featured products')} />
        ) : (
          <FreshcartSectionRenderer key={s._id} sections={[s]} />
        ),
      )}
    </>
  );
}

export function FreshcartDemoChrome({ children }: { children: ReactNode }) {
  applyMerchantThemeOverrides(null);
  return (
    <div className="fc-root flex min-h-screen flex-col bg-white">
      {/* FreshCart-style white navbar */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-screen-xl flex-wrap items-center gap-5 p-4">
          <span className="shrink-0 text-2xl font-extrabold tracking-tight text-green-600">{FRESHCART_DEMO_STORE.name}</span>
          <nav className="hidden items-center gap-5 text-gray-900 md:flex">
            <span className="hover:text-green-700">Home</span>
            <span className="hover:text-green-700">Products</span>
            <span className="hover:text-green-700">Categories</span>
            <span className="hover:text-green-700">Brands</span>
          </nav>
          <div className="ms-auto flex items-center gap-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full text-gray-700"><Search size={18} /></span>
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full text-red-400">
              <Heart size={18} />
              <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-400 px-1 text-[9px] font-bold text-white">2</span>
            </span>
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full text-green-600">
              <ShoppingCart size={18} />
              <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-400 px-1 text-[9px] font-bold text-white">3</span>
            </span>
            <span className="flex items-center gap-1 text-sm font-medium text-gray-900"><User size={16} /> Login</span>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      {/* FreshCart-style footer */}
      <footer className="mt-12 bg-white p-5 text-gray-700">
        <div className="mx-auto flex max-w-screen-xl flex-col items-center gap-3 text-center">
          <h2 className="text-xl font-bold text-gray-900">Get the FreshCart app</h2>
          <p className="text-sm text-gray-500">Fresh groceries delivered to your door.</p>
          <div className="flex w-full max-w-md items-center gap-2">
            <span className="flex h-11 flex-1 items-center gap-2 rounded-lg border border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">
              <Mail size={16} /> Enter your email
            </span>
            <span className="flex h-11 items-center rounded-lg bg-green-900 px-5 text-sm font-semibold text-white">Subscribe</span>
          </div>
          <p className="mt-2 text-xs text-gray-400">FRESHCART · All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}