import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import { Reveal } from '@/components/comman/motion/Reveal';
import { Footer } from '@/components/comman/ui/Footer';

// Live previews of real stores running on Solvexo (full-page screenshots; refresh with scripts/refresh-themes-screenshots.cjs).
const INK = '#1c1d1b';
const MUTED = '#6f6e69';
const LINE = '#e9e6dc';

interface Showcase { name: string; kind: string; url: string; image: string }

const STORES: Showcase[] = [
  { name: 'Amara Wears', kind: 'Fashion & Apparel', url: 'https://amarawears.com/', image: '/themes-showcase/amarawears.jpg' },
  { name: 'M. Publishers', kind: 'Books & Education', url: 'https://www.mpublishers.com/', image: '/themes-showcase/mpublishers.jpg' },
  { name: 'Elvoris Watches', kind: 'Watches & Accessories', url: 'https://elvoris-watches.solvexo.store/', image: '/themes-showcase/elvoris.jpg' },
  { name: 'Book Nest', kind: 'Books', url: 'https://book-nest.solvexo.store/', image: '/themes-showcase/booknest.jpg' },
  { name: 'KKS Foods', kind: 'Food & Grocery', url: 'https://kks-foods.solvexo.store/', image: '/themes-showcase/kksfoods.jpg' },
  { name: 'United King Bakery', kind: 'Bakery & Food', url: 'https://united-king-bakery.solvexo.store/', image: '/themes-showcase/unitedking.jpg' },
  { name: 'AR Fabrics', kind: 'Fabrics & Clothing', url: 'https://ar-fabrics.solvexo.store/', image: '/themes-showcase/arfabrics.jpg' },
  { name: 'H. Hemani', kind: 'Health & Wellness', url: 'https://hhemani.solvexo.store/', image: '/themes-showcase/hhemani.jpg' },
  { name: 'Saeed Anwar Oud', kind: 'Fragrance', url: 'https://saeedanwaroud.solvexo.store/', image: '/themes-showcase/saeedanwaroud.jpg' },
  { name: 'Vitanox', kind: 'Health & Supplements', url: 'https://www.vitanoxpk.com/', image: '/themes-showcase/vitanox.jpg' },
  { name: 'Pawsy', kind: 'Pet Supplies', url: 'https://pawsy.solvexo.store/', image: '/themes-showcase/pawsy.jpg' },
];

export function ThemesPage() {
  usePageTitle('Themes');
  return (
    <div style={{ background: '#fbfaf6', color: INK }}>
      <section className="mx-auto max-w-[1100px] px-5 pb-10 pt-16 text-center sm:pt-24">
        <h1 className=" text-[34px] font-medium leading-[1.1] tracking-tight sm:text-[56px]">
          Beautiful storefronts.<br />Built for speed, sales &amp; simplicity.
        </h1>
        <p className="mx-auto mt-5 max-w-[640px] text-base sm:text-lg" style={{ color: MUTED }}>
          Real stores running on Solvexo today. Hover a store to scroll through its full page.
        </p>
      </section>

      <section className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {STORES.map((s, i) => (
          <Reveal key={s.url} delay={(i % 3) * 0.06}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="group block">
              <div className="overflow-hidden rounded-[22px] border bg-white p-2 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_10px_24px_-14px_rgba(28,29,27,.18)]" style={{ borderColor: LINE }}>
                <div className="flex items-center gap-1.5 px-3 pb-2 pt-1.5">
                  <span className="size-2 rounded-full bg-[#e9e6dc]" /><span className="size-2 rounded-full bg-[#e9e6dc]" /><span className="size-2 rounded-full bg-[#e9e6dc]" />
                  <span className="ml-auto truncate rounded-full bg-[#f4f2ea] px-3 py-0.5 text-[11px]" style={{ color: MUTED }}>{new URL(s.url).host}</span>
                </div>
                <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-[#f4f2ea] [container-type:size]">
                  <img src={s.image} alt={`${s.name} storefront`} loading="lazy" className="block w-full transition-transform duration-[8000ms] ease-linear group-hover:[transform:translateY(min(0px,calc(100cqh-100%)))]" />
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between px-2">
                <div>
                  <div className="text-lg font-medium">{s.name}</div>
                  <div className="mt-0.5 text-sm" style={{ color: MUTED }}>{s.kind}</div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors group-hover:bg-[#1c1d1b] group-hover:text-white" style={{ borderColor: LINE }}>
                  Visit store <ArrowUpRight size={15} />
                </span>
              </div>
            </a>
          </Reveal>
        ))}
      </section>

      <section className="px-5 pb-24 text-center">
        <h2 className="text-2xl font-medium sm:text-4xl">Start selling online with Solvexo</h2>
        <p className="mx-auto mt-3 max-w-[520px]" style={{ color: MUTED }}>Pick a theme, add your products and launch in minutes.</p>
        <Link to="/pricing" className="mt-7 inline-block rounded-full px-8 py-3.5 text-base font-medium text-white" style={{ background: INK }}>
          Start your free store
        </Link>
      </section>
      <Footer />
    </div>
  );
}
