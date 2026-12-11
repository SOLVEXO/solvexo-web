import type { PlatformPlan } from '@/api/services/platformPlans';

const PRICING_URL = 'https://www.solvexo.store/pricing';

/**
 * schema.org SoftwareApplication with one Offer per plan that has a set price, built from the live plans (prices are
 * set in Super Admin, so they never go stale here). Monthly list prices in US dollars; custom-priced plans are left out.
 * Null while the plans have not loaded.
 */
export function pricingJsonLd(plans: PlatformPlan[]): Record<string, unknown> | null {
  const offers = plans
    .filter(p => !p.isCustomPricing && (p.isFree || (p.monthlyPriceUSD ?? 0) > 0))
    .map(p => {
      const price = (p.isFree ? 0 : p.monthlyPriceUSD ?? 0).toFixed(2);
      return {
        '@type': 'Offer',
        name: `${p.name} plan`,
        price,
        priceCurrency: 'USD',
        priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'USD', unitText: 'month' },
        url: PRICING_URL,
      };
    });
  if (offers.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Solvexo',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: 'https://www.solvexo.store/',
    description: 'Online store builder and point of sale (POS) in one platform, with one shared stock list.',
    offers,
  };
}

/** The JSON for a `<script type="application/ld+json">`, safe to put inside HTML. */
export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
