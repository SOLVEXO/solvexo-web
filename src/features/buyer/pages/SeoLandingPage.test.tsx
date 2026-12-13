import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('@/components/comman/ui/Footer', () => ({ Footer: () => null }));
vi.mock('@/hooks/auth/useSellEntry', () => ({ useSellEntry: () => ({ go: vi.fn(), loading: false }) }));

import { CompareIndexPage, SeoLandingPage } from './SeoLandingPage';
import { COMPARE_PAGES, SEO_LANDING_PAGES, SEO_PAGES } from '@/features/buyer/data/seoPages';
import { seoForPath } from '@/seo/publicPages';
import { isUnknownPublicPath } from '@/seo/knownPaths';

afterEach(cleanup);

const renderAt = (url: string) => render(
  <MemoryRouter initialEntries={[url]}>
    <Routes>
      <Route path="/compare" element={<CompareIndexPage />} />
      <Route path="/compare/:slug" element={<SeoLandingPage />} />
      <Route path="/:slug" element={<SeoLandingPage />} />
      <Route path="/" element={<p>home</p>} />
    </Routes>
  </MemoryRouter>,
);

describe('search landing and comparison pages', () => {
  it('has six landing pages and five comparison pages, each in the sitemap and known to the 404 check', () => {
    expect(SEO_LANDING_PAGES).toHaveLength(6);
    expect(COMPARE_PAGES).toHaveLength(5);
    for (const p of SEO_PAGES) {
      expect(seoForPath(p.path)?.index, p.path).toBe(true);
      expect(isUnknownPublicPath(p.path), p.path).toBe(false);
      expect(p.faq.length, p.path).toBeGreaterThanOrEqual(3);
      expect(p.related.every(r => r.startsWith('/')), p.path).toBe(true);
    }
    expect(COMPARE_PAGES.every(p => p.table && p.table.rows.length >= 6)).toBe(true);
  });

  it('renders a landing page with its heading, questions and sign-up buttons', () => {
    renderAt('/shopify-alternative-pakistan');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('The Shopify alternative built for Pakistan');
    expect(screen.getByText('Is Solvexo cheaper than Shopify in Pakistan?')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Start/ }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('link', { name: 'Solvexo vs Shopify' })).toHaveAttribute('href', '/compare/solvexo-vs-shopify');
  });

  it('renders a comparison page with its table, the date the other platform was checked and a breadcrumb to /compare', () => {
    renderAt('/compare/solvexo-vs-webx');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Solvexo vs Webx');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText(/Lite: Rs 1,450 per month/)).toBeInTheDocument();
    expect(screen.getByText(/checked 11 December 2026/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare');
  });

  it('lists every comparison on /compare and sends an unknown slug home', () => {
    renderAt('/compare');
    for (const p of COMPARE_PAGES) expect(screen.getByRole('link', { name: new RegExp(p.shortName) })).toHaveAttribute('href', p.path);
    cleanup();
    renderAt('/compare/solvexo-vs-nobody');
    expect(screen.getByText('home')).toBeInTheDocument();
  });
});
