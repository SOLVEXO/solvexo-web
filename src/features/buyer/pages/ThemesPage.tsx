import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import { Reveal } from '@/components/comman/motion/Reveal';
import { Footer } from '@/components/comman/ui/Footer';

// Live previews of real stores running on Solvexo (the actual sites, not screenshots).
const INK = '#1c1d1b';
const MUTED = '#6f6e69';
const LINE = '#e9e6dc';

interface Showcase { name: string; kind: string; url: string }

const STORES: Showcase[] = [
  { name: 'Amara Wears', kind: 'Fashion & Apparel', url: 'https://amarawears.com/' },
  { name: 'M. Publishers', kind: 'Books & Education', url: 'https://www.mpublishers.com/' },
  { name: 'Elvoris Watches', kind: 'Watches & Accessories', url: 'https://elvoris-watches.solvexo.store/' },
  { name: 'Book Nest', kind: 'Books', url: 'https://book-nest.solvexo.store/' },
  { name: 'KKS Foods', kind: 'Food & Grocery', url: 'https://kks-foods.solvexo.store/' },
  { name: 'United King Bakery', kind: 'Bakery & Food', url: 'https://united-king-bakery.solvexo.store/' },
  { name: 'AR Fabrics', kind: 'Fabrics & Clothing', url: 'https://ar-fabrics.solvexo.store/' },
  { name: 'H. Hemani', kind: 'Health & Wellness', url: 'https://hhemani.solvexo.store/' },
  { name: 'Saeed Anwar Oud', kind: 'Fragrance', url: 'https://saeedanwaroud.solvexo.store/' },
  { name: 'Vitanox', kind: 'Health & Supplements', url: 'https://www.vitanoxpk.com/' },
  { name: 'Pawsy', kind: 'Pet Supplies', url: 'https://pawsy.solvexo.store/' },
];

const FRAME_W = 1440;
const FRAME_H = 1900;

function LivePreview({ url, title }: { url: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / FRAME_W));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShow(true); io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-2xl bg-[#f4f2ea]" style={{ aspectRatio: `${FRAME_W} / ${FRAME_H}` }}>
      {show && (
        <iframe
          src={url}
          title={title}
          loading="lazy"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 border-0 bg-white"
          style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        />
      )}
    </div>
  );
}

export function ThemesPage() {
  usePageTitle('Themes');
  return (
    <div style={{ background: '#fbfaf6', color: INK }}>
      <section className="mx-auto max-w-[1100px] px-5 pb-10 pt-16 text-center sm:pt-24">
        <span className="inline-block rounded-full border px-4 py-1.5 text-sm" style={{ borderColor: LINE, background: '#fff' }}>
          Store themes
        </span>
        <h1 className="mt-6 text-[34px] font-medium leading-[1.1] tracking-tight sm:text-[56px]">
          Beautiful storefronts.<br />Built for speed, sales &amp; simplicity.
        </h1>
        <p className="mx-auto mt-5 max-w-[640px] text-base sm:text-lg" style={{ color: MUTED }}>
          Real stores running on Solvexo today. These are the live websites, not screenshots.
        </p>
      </section>

      <section className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {STORES.map((s, i) => (
          <Reveal key={s.url} delay={(i % 3) * 0.06}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="group block">
              <div className="overflow-hidden rounded-[22px] border bg-white p-2 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_48px_-20px_rgba(28,29,27,.28)]" style={{ borderColor: LINE }}>
                <div className="flex items-center gap-1.5 px-3 pb-2 pt-1.5">
                  <span className="size-2 rounded-full bg-[#e9e6dc]" /><span className="size-2 rounded-full bg-[#e9e6dc]" /><span className="size-2 rounded-full bg-[#e9e6dc]" />
                  <span className="ml-2 truncate rounded-full bg-[#f4f2ea] px-3 py-0.5 text-[11px]" style={{ color: MUTED }}>{new URL(s.url).host}</span>
                </div>
                <LivePreview url={s.url} title={`${s.name} live store`} />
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
