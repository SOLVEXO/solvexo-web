# SEO outreach list (manual steps after PR #100)

The eleven new pages and eight posts only rank once Google trusts the site. That takes links from other sites and
a verified Search Console. None of this can be done from code.

## 1. Search Console (do first)

- Verify `https://www.solvexo.store` as a domain property in Google Search Console.
- Submit `https://www.solvexo.store/sitemap.xml`.
- Use "URL inspection, Request indexing" on each new page:
  `/shopify-alternative-pakistan`, `/best-ecommerce-platform-pakistan`, `/pos-software-pakistan`,
  `/pos-for-retail-shops-pakistan`, `/ecommerce-website-cost-pakistan`, `/webx-alternative`, `/compare`,
  `/compare/solvexo-vs-shopify`, `/compare/solvexo-vs-webx`, `/compare/solvexo-vs-woocommerce`,
  `/compare/solvexo-vs-daraz`, `/compare/solvexo-vs-dialboxx`, and the eight `/blog/...` posts.
- Check "Pages" after a week for anything reported as "Discovered, not indexed".

## 2. Get listed in the pages that already rank

These are the pages in the search result you sent. Ask each for a listing or a correction; most listicles add
platforms on request, some charge for placement (decide case by case).

| Site | Page | Ask |
|---|---|---|
| Expando | "Best Shopify Alternatives in Pakistan 2027" | Add Solvexo with a link to `/shopify-alternative-pakistan`; offer them a demo store login. |
| Fehrist | "Best Shopify Alternative in Pakistan (2026)" | Same ask; Fehrist lists Pakistani software, so also request a profile page. |
| Dialboxx blog | Their own comparison posts | Not a placement target; just make sure `/compare/solvexo-vs-dialboxx` stays accurate. |

## 3. Directories and listings (free, one afternoon)

- Google Business Profile for i9 Experts / Solvexo (Lahore office address, website link).
- Pakistani startup and SaaS lists: P@SHA member directory, Ignite / NIC alumni pages if applicable, Invest2Innovate
  and Startup Pakistan listicles, TechJuice "startups" submissions.
- Software review sites: G2, Capterra, GetApp, Software Suggest, SaaSworthy (free profiles; ask three customers to
  leave a review on each).
- Product Hunt launch for Solvexo POS (a one-day traffic and link spike).
- Crunchbase and LinkedIn company pages linking to www.solvexo.store.

## 4. Partner and customer links

- Every reseller and service partner (`/partners`) should link to Solvexo from their site; add it to the partner
  agreement checklist.
- Ask each live demo-store owner and real customer whose storefront runs on a custom domain to keep the "Powered by
  Solvexo" footer link.
- Guest posts on Pakistani ecommerce and SME blogs (Daraz seller communities, courier company blogs such as TCS,
  Leopards, PostEx, Trax): offer the "Daraz commission vs your own store" and "ecommerce platform fees" articles
  as guest pieces with a link back.

## 5. Keep the comparisons honest

- `src/features/buyer/data/webxPrices.ts` holds Webx prices and the date checked; update it when webx.pk changes.
- Each comparison page shows a "checked" date from `seoPages.ts`; re-read the competitor's pricing page every
  quarter and bump the date.
