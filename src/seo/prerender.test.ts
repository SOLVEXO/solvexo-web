// @vitest-environment node
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { buildNotFoundHtml, buildPrerenderedHtml, NOT_FOUND_FILE, prerenderAll, prerenderedFile, stripCountryPrefix } from './prerender';
import { seoForPath, SITEMAP_PAGES } from './publicPages';

const template = readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8');

describe('pre-built public pages', () => {
  it('writes one file per sitemap page, plus the not-found page', () => {
    const files = prerenderAll(template);
    expect(files).toHaveLength(SITEMAP_PAGES.length + 1);
    expect(new Set(files.map(([f]) => f)).size).toBe(files.length);
    expect(prerenderedFile('/products/pos/')).toBe('/_pages/products__pos.html');
    expect(prerenderedFile('/login')).toBeNull();
    expect(stripCountryPrefix('/pk/pricing')).toBe('/pricing');
    expect(stripCountryPrefix('/pk')).toBe('/');
    expect(stripCountryPrefix('/pricing')).toBe('/pricing');
  });

  it("puts the page's own head tags and plain-HTML content in place, once", () => {
    const html = buildPrerenderedHtml(template, seoForPath('/products/pos')!);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<title>POS System Synced With Your Online Store | Solvexo</title>');
    expect(html.match(/<meta name="description"/g)).toHaveLength(1);
    expect(html).toContain('<link rel="canonical" href="https://www.solvexo.store/products/pos" />');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('<h1 style="font-size:30px;margin:0">POS System Synced With Your Online Store</h1>');
    expect(html).toContain('<a href="/pricing">Pricing</a>');
    expect(html).not.toContain('How Solvexo uses Google sign-in');
    // The app still boots from the same file.
    expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
    expect(html).toContain('<div id="root"><!--solvexo-platform-body-->');
  });

  it('keeps the Google sign-in explanation and the plain "Solvexo" heading on the home page', () => {
    const html = buildPrerenderedHtml(template, seoForPath('/')!);
    expect(html).toContain('How Solvexo uses Google sign-in');
    expect(html).toContain('>Solvexo</h1>');
    expect(html).toContain('<a href="/products/store-builder">Store Builder</a>');
  });
});

describe('fonts on pre-built pages', () => {
  it('serves Poppins/Lora from this domain and loads the Google Fonts stylesheet only after the page has loaded', () => {
    const html = buildPrerenderedHtml(template, seoForPath('/pricing')!);
    expect(html).toContain('<link rel="preload" href="/fonts/poppins-400-latin.woff2"');
    expect(html).toMatch(/@font-face\{font-family:'Poppins'/);
    expect(html).not.toMatch(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com/);
    expect(html).not.toContain('<link rel="preconnect" href="https://fonts.gstatic.com"');
    expect(html).toContain("addEventListener('load'");
    expect(html).toContain('family=Inter:wght@400;500;600;700');
    expect(html).not.toMatch(/l\.href="[^"]*family=(Poppins|Lora)/);
    expect(html.match(/rel="preload"/g)).toHaveLength(2);
  });
});

describe('structured data on pre-built pages', () => {
  const ld = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(m => JSON.parse(m[1]));
  it('names the site on the home page and gives product pages a breadcrumb trail', () => {
    const home = ld(buildPrerenderedHtml(template, seoForPath('/')!));
    expect(home.some(d => d['@type'] === 'WebSite' && d.name === 'Solvexo' && d.url === 'https://www.solvexo.store/')).toBe(true);
    const pos = ld(buildPrerenderedHtml(template, seoForPath('/products/pos')!)).find(d => d['@type'] === 'BreadcrumbList');
    expect(pos.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Solvexo', 'Products', 'Point of Sale']);
    expect(pos.itemListElement[2].item).toBe('https://www.solvexo.store/products/pos');
    expect(ld(buildPrerenderedHtml(template, seoForPath('/pricing')!)).some(d => d['@type'] === 'BreadcrumbList')).toBe(false);
  });
});

describe('blog pages', () => {
  const ld = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(m => JSON.parse(m[1]));
  const slug = 'how-to-start-an-online-store-in-pakistan';

  it('pre-builds each article with its full text, an article schema and a breadcrumb', () => {
    const html = buildPrerenderedHtml(template, seoForPath(`/blog/${slug}`)!);
    expect(html).toContain(`<link rel="canonical" href="https://www.solvexo.store/blog/${slug}" />`);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('<h2>5. Set up delivery and cash on delivery');
    const data = ld(html);
    const post = data.find(d => d['@type'] === 'BlogPosting');
    expect(post.headline).toBe('How to Start an Online Store in Pakistan: A Step-by-Step Guide');
    expect(post.datePublished).toBe('2026-11-09');
    expect(post.mainEntityOfPage).toBe(`https://www.solvexo.store/blog/${slug}`);
    const crumbs = data.find(d => d['@type'] === 'BreadcrumbList');
    expect(crumbs.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Solvexo', 'Blog', post.headline]);
  });

  it('lists every article on /blog', () => {
    const html = buildPrerenderedHtml(template, seoForPath('/blog')!);
    for (const p of SITEMAP_PAGES.filter(p => p.path.startsWith('/blog/'))) expect(html).toContain(`<a href="${p.path}">`);
  });

  it('puts the seller questions and an FAQPage schema on /faq and /online-store-pakistan', () => {
    for (const path of ['/faq', '/online-store-pakistan']) {
      const html = buildPrerenderedHtml(template, seoForPath(path)!);
      expect(html).toContain('<h3>Does Solvexo take commission on cash on delivery?</h3>');
      const faq = ld(html).find(d => d['@type'] === 'FAQPage');
      expect(faq.mainEntity[0].name).toBe('How do I make an online store in Pakistan?');
    }
    const pk = buildPrerenderedHtml(template, seoForPath('/online-store-pakistan')!);
    expect(pk).toContain('<h1 style="font-size:30px;margin:0">Online Store Builder &amp; POS System in Pakistan</h1>');
    expect(pk).toContain('<link rel="canonical" href="https://www.solvexo.store/online-store-pakistan"');
  });

  it('pre-builds the landing and comparison pages with their table, an FAQPage schema and a breadcrumb', () => {
    const html = buildPrerenderedHtml(template, seoForPath('/compare/solvexo-vs-shopify')!);
    expect(html).toContain('<h1 style="font-size:30px;margin:0">Solvexo vs Shopify</h1>');
    expect(html).toContain('<table>');
    expect(html).toContain('<h3>Can I use Shopify Payments in Pakistan?</h3>');
    expect(ld(html).find(d => d['@type'] === 'FAQPage').mainEntity[0].name).toBe('Can I use Shopify Payments in Pakistan?');
    const crumbs = ld(html).find(d => d['@type'] === 'BreadcrumbList').itemListElement;
    expect(crumbs.map((c: { name: string }) => c.name)).toEqual(['Solvexo', 'Compare', 'Solvexo vs Shopify']);
    const landing = buildPrerenderedHtml(template, seoForPath('/pos-software-pakistan')!);
    expect(landing).toContain('<h1 style="font-size:30px;margin:0">POS software for shops in Pakistan</h1>');
    expect(landing).toContain('<link rel="canonical" href="https://www.solvexo.store/pos-software-pakistan"');
    const index = buildPrerenderedHtml(template, seoForPath('/compare')!);
    expect(index).toContain('<a href="/compare/solvexo-vs-daraz">');
  });

  it('builds a noindex not-found page with no canonical', () => {
    const html = buildNotFoundHtml(template);
    expect(html).toContain('<title>Page not found | Solvexo</title>');
    expect(html).toContain('<meta name="robots" content="noindex, follow" />');
    expect(html).not.toContain('rel="canonical"');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(prerenderAll(template).some(([f]) => f === NOT_FOUND_FILE.slice(1))).toBe(true);
  });
});
