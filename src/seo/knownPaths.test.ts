// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOTS, isUnknownPublicPath } from './knownPaths';
import { SITEMAP_PAGES } from './publicPages';
import { ALL_PLATFORM_PRODUCTS } from '../features/buyer/data/platformProducts';
import { SOLUTIONS } from '../features/buyer/data/solutions';
import { SORTED_BLOG_POSTS } from '../features/buyer/data/blogPosts';

describe('knownPaths', () => {
  it("knows every top-level route of the main app router (a new route must be added to APP_ROOTS)", () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../router/index.tsx'), 'utf8');
    const main = src.slice(src.indexOf('const mainRouter'));
    const roots = new Set<string>();
    for (const m of main.matchAll(/path: *'\/([^'/:*]+)/g)) roots.add(m[1]);
    // The public layout's own children (`path: 'pricing'` under `path: '/'`, element PublicLayout).
    const publicBlock = main.slice(main.indexOf('<PublicLayout />'), main.indexOf("element: <NotFoundPage />"));
    for (const m of publicBlock.matchAll(/path: *'([^'/:*]+)/g)) roots.add(m[1]);
    expect(roots.size).toBeGreaterThan(30);
    expect([...roots].filter(r => !APP_ROOTS.has(r))).toEqual([]);
  });

  it('treats every pre-built product, solution and blog page as real', () => {
    const paths = [...ALL_PLATFORM_PRODUCTS.map(p => `/products/${p.slug}`), ...SOLUTIONS.map(s => `/solutions/${s.slug}`), ...SORTED_BLOG_POSTS.map(p => `/blog/${p.slug}`)];
    for (const p of paths) expect(isUnknownPublicPath(p), p).toBe(false);
    for (const p of SITEMAP_PAGES) expect(isUnknownPublicPath(p.path), p.path).toBe(false);
  });

  it('flags addresses that are no page', () => {
    expect(isUnknownPublicPath('/no-such-page')).toBe(true);
    expect(isUnknownPublicPath('/blog/no-such-post')).toBe(true);
    expect(isUnknownPublicPath('/products/nope/')).toBe(true);
    expect(isUnknownPublicPath('/')).toBe(false);
    expect(isUnknownPublicPath('/login')).toBe(false);
    expect(isUnknownPublicPath('/store/abc/orders')).toBe(false);
    expect(isUnknownPublicPath('/sitemap.xml')).toBe(false);
  });
});
