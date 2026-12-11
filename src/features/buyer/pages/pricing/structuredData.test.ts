import { describe, expect, it } from 'vitest';
import type { PlatformPlan } from '@/api/services/platformPlans';
import { jsonLdScript, pricingJsonLd } from './structuredData';

const plan = (over: Partial<PlatformPlan>) => ({ _id: over.name, isFree: false, isCustomPricing: false, monthlyPriceUSD: null, yearlyPriceUSD: null, ...over }) as PlatformPlan;

describe('pricingJsonLd', () => {
  it('lists one USD offer per priced plan and leaves out custom pricing', () => {
    const data = pricingJsonLd([
      plan({ name: 'Basic', monthlyPriceUSD: 4.7 }),
      plan({ name: 'Grow', monthlyPriceUSD: 21.5 }),
      plan({ name: 'Enterprise', isCustomPricing: true, monthlyPriceUSD: 179 }),
    ])!;
    expect(data['@type']).toBe('SoftwareApplication');
    const offers = data.offers as { name: string; price: string; priceCurrency: string }[];
    expect(offers.map(o => [o.name, o.price, o.priceCurrency])).toEqual([['Basic plan', '4.70', 'USD'], ['Grow plan', '21.50', 'USD']]);
  });

  it('is null before the plans load, or when no plan has a price', () => {
    expect(pricingJsonLd([])).toBeNull();
    expect(pricingJsonLd([plan({ name: 'Draft', monthlyPriceUSD: 0 })])).toBeNull();
  });

  it('cannot close the script tag it sits in', () => {
    expect(jsonLdScript({ name: '</script><b>' })).not.toContain('</script>');
  });
});
