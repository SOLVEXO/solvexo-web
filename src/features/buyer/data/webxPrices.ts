// Webx's published prices (webx.pk/pricing), read by the pricing page (pricing/competitor.ts) and the comparison
// pages (seoPages.ts). Plain data, no imports: the build config reads this file through src/seo.
//
// Update these numbers, and `WEBX_CHECKED`, whenever Webx changes its prices: both pages show the date, and a
// comparison is only fair while it is current. Each of our plans is matched to the Webx plan with the same limits
// (products, staff accounts); a plan with no match (Enterprise) is not compared.
export const WEBX_CHECKED = '2026-12-11';

export interface WebxPlan { name: string; monthlyPKR: number; yearlyPerMonthPKR: number }

export const WEBX_PLANS: Record<string, WebxPlan> = {
  basic: { name: 'Lite', monthlyPKR: 1450, yearlyPerMonthPKR: 1088 },
  grow: { name: 'Business', monthlyPKR: 7950, yearlyPerMonthPKR: 5965 },
  advanced: { name: 'Advanced', monthlyPKR: 24950, yearlyPerMonthPKR: 18715 },
};
