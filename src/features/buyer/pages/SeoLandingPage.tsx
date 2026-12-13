import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Lightbulb } from 'lucide-react';
import { Footer } from '@/components/comman/ui/Footer';
import { useSellEntry } from '@/hooks/auth/useSellEntry';
import { normalizePath } from '@/seo/publicPages';
import { COMPARE_PAGES, getSeoPage, type SeoPage } from '@/features/buyer/data/seoPages';
import { getPlatformProduct } from '@/features/buyer/data/platformProducts';
import { getSolution } from '@/features/buyer/data/solutions';
import type { BlogBlock } from '@/features/buyer/data/blogPosts';
import { formatBlogDate } from './blog/blogFormat';

/** The same block styles as a blog article, so a landing page reads like the rest of the site. */
function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'h2': return <h2 className="mt-10 mb-3 text-[22px] sm:text-[24px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#1c1d1b]">{block.text}</h2>;
    case 'h3': return <h3 className="mt-7 mb-2 text-[18px] font-semibold text-[#1c1d1b]">{block.text}</h3>;
    case 'ul': return <ul className="my-4 pl-5 list-disc space-y-2 marker:text-brand-orange">{block.items.map(i => <li key={i}>{i}</li>)}</ul>;
    case 'ol': return <ol className="my-4 pl-5 list-decimal space-y-2 marker:text-brand-orange marker:font-semibold">{block.items.map(i => <li key={i}>{i}</li>)}</ol>;
    case 'tip': return (
      <aside className="my-6 flex gap-3 rounded-xl border border-brand-orange/25 bg-[#fdf3ee] px-4 py-3.5 text-[15px]">
        <Lightbulb size={18} className="text-brand-orange shrink-0 mt-0.5" aria-hidden />
        <p><strong className="font-semibold text-[#1c1d1b]">Tip: </strong>{block.text}</p>
      </aside>
    );
    default: return <p className="my-4">{block.text}</p>;
  }
}

/** A link's label for the "Also see" list: a sibling SEO page, a product, a solution or a fixed page. */
function relatedLabel(path: string): string {
  const seo = getSeoPage(path);
  if (seo) return seo.shortName;
  const product = getPlatformProduct(path.split('/').pop() ?? '');
  if (path.startsWith('/products/') && product) return product.name;
  const solution = getSolution(path.split('/').pop() ?? '');
  if (path.startsWith('/solutions/') && solution) return solution.name;
  return { '/pricing': 'Pricing', '/blog': 'Blog', '/online-store-pakistan': 'Online store in Pakistan' }[path] ?? path;
}

/**
 * www.solvexo.store/shopify-alternative-pakistan, /pos-software-pakistan, /compare/solvexo-vs-shopify and the other
 * pages in src/features/buyer/data/seoPages. Title, description, canonical and the FAQPage and breadcrumb structured
 * data come from src/seo (also pre-built at build time).
 */
export function SeoLandingPage() {
  const { pathname } = useLocation();
  const page = getSeoPage(normalizePath(pathname));
  const sellEntry = useSellEntry();
  if (!page) return <Navigate to="/" replace />;
  return <SeoPageBody page={page} start={sellEntry.go} loading={sellEntry.loading} />;
}

function SeoPageBody({ page, start, loading }: { page: SeoPage; start: () => void; loading: boolean }) {
  const startButton = (
    <button type="button" onClick={start} disabled={loading}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-orange px-6 py-4 text-[16px] font-semibold text-white border-0 cursor-pointer hover:opacity-90 disabled:opacity-60">
      Start free for 7 days <ArrowRight size={18} aria-hidden />
    </button>
  );
  const table = page.table;

  return (
    <div className="bg-[#faf9f5] min-h-full text-[#1c1d1b]">
      <article className="px-4 md:px-8 pt-10 md:pt-14 pb-16 max-w-[760px] mx-auto">
        <nav aria-label="Breadcrumb" className="text-[12.5px] text-[#8b8985]">
          <Link to="/" className="hover:text-brand-orange">Solvexo</Link>
          {page.kind === 'compare' && <><span className="mx-2">/</span><Link to="/compare" className="hover:text-brand-orange">Compare</Link></>}
          <span className="mx-2">/</span>{page.shortName}
        </nav>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#eaf6ec] px-3 py-1 text-[12.5px] font-semibold text-[#2f7d3c]">
          <Check size={14} aria-hidden /> 7 days free, no card needed
        </p>
        <h1 className="mt-4 text-[30px] sm:text-[40px] font-semibold leading-[1.15] tracking-[-0.03em]">{page.heading}</h1>
        <p className="mt-4 text-[16px] sm:text-[17px] leading-[1.65] text-[#5f5d58]">{page.intro}</p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          {startButton}
          <Link to="/pricing" className="inline-flex items-center justify-center rounded-xl border border-[#d9d5ca] bg-white px-6 py-4 text-[16px] font-semibold hover:border-brand-orange/50">See plans and prices</Link>
        </div>

        {table && (
          <section className="mt-10">
            <h2 className="text-[22px] sm:text-[24px] font-semibold leading-[1.3] tracking-[-0.015em]">Solvexo and {table.other} side by side</h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e9e6dc] bg-white">
              <table className="w-full min-w-[560px] text-[14px] leading-[1.55]">
                <thead>
                  <tr className="text-left text-[12px] font-bold uppercase tracking-[0.12em] text-[#8b8985]">
                    <th scope="col" className="px-4 py-3 border-b border-[#e9e6dc]">&nbsp;</th>
                    <th scope="col" className="px-4 py-3 border-b border-[#e9e6dc] text-brand-orange">Solvexo</th>
                    <th scope="col" className="px-4 py-3 border-b border-[#e9e6dc]">{table.other}</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map(r => (
                    <tr key={r.label} className="align-top odd:bg-[#faf9f5]">
                      <th scope="row" className="px-4 py-3 font-semibold text-[#1c1d1b] text-left w-[30%]">{r.label}</th>
                      <td className="px-4 py-3 text-[#3d3c39]">{r.solvexo}</td>
                      <td className="px-4 py-3 text-[#5f5d58]">{r.other}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[12.5px] text-[#8b8985]">{table.other} details from {table.source}, checked {formatBlogDate(table.checked)}. Check both sites before you decide.</p>
          </section>
        )}

        <div className="mt-4 text-[16px] leading-[1.85] text-[#3d3c39]">
          {page.body.map((block, i) => <Block key={i} block={block} />)}
        </div>

        <section className="mt-10">
          <h2 className="text-[22px] sm:text-[24px] font-semibold leading-[1.3] tracking-[-0.015em]">Questions</h2>
          <div className="mt-4 divide-y divide-[#e9e6dc] border-y border-[#e9e6dc]">
            {page.faq.map(f => (
              <details key={f.q} className="py-3">
                <summary className="cursor-pointer font-semibold text-[15px]">{f.q}</summary>
                <p className="mt-2 text-[14px] leading-[1.7] text-[#5f5d58]">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-12 rounded-2xl bg-[#1c1d1b] text-white p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-orange">Start with Solvexo</p>
          <p className="mt-3 text-[22px] font-semibold leading-[1.3]">Your store, your POS and your orders in one place.</p>
          <p className="mt-2 text-[14px] text-[#b0aea8]">Create your store and add your first products today. 7 days free, no card needed.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={start} disabled={loading} className="inline-flex items-center gap-2 px-5 py-3 rounded-[7px] bg-brand-orange text-white text-[13px] font-semibold cursor-pointer border-0 disabled:opacity-60">
              Start selling <ArrowRight size={14} aria-hidden />
            </button>
            <Link to="/book-demo" className="inline-flex items-center px-5 py-3 rounded-[7px] border border-white/25 text-[13px] font-semibold hover:bg-white/5">Book a demo</Link>
          </div>
        </div>

        {page.related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-[18px] font-semibold">Also see</h2>
            <ul className="mt-4 space-y-3">
              {page.related.map(p => (
                <li key={p}><Link to={p} className="text-[15px] font-medium text-brand-orange hover:underline">{relatedLabel(p)}</Link></li>
              ))}
            </ul>
          </section>
        )}
      </article>
      <Footer />
    </div>
  );
}

/** www.solvexo.store/compare: the list of comparison pages. */
export function CompareIndexPage() {
  return (
    <div className="bg-[#faf9f5] min-h-full text-[#1c1d1b]">
      <section className="px-4 md:px-8 pt-10 md:pt-14 pb-16 max-w-[760px] mx-auto">
        <h1 className="text-[30px] sm:text-[40px] font-semibold leading-[1.15] tracking-[-0.03em]">Compare Solvexo with other platforms</h1>
        <p className="mt-4 text-[16px] sm:text-[17px] leading-[1.65] text-[#5f5d58]">Honest, side-by-side comparisons for sellers in Pakistan: prices, cash on delivery, POS, importers and who each platform suits. Each page shows the date the other platform's details were checked.</p>
        <ul className="mt-8 grid sm:grid-cols-2 gap-4">
          {COMPARE_PAGES.map(p => (
            <li key={p.path}>
              <Link to={p.path} className="block h-full rounded-2xl border border-[#e9e6dc] bg-white p-5 hover:border-brand-orange/40 transition-colors">
                <p className="text-[17px] font-semibold">{p.shortName}</p>
                <p className="mt-2 text-[13.5px] leading-[1.7] text-[#5f5d58]">{p.intro}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-orange">Read the comparison <ArrowRight size={14} aria-hidden /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </div>
  );
}
