import type { StorePagePolicyType } from '@/api/services/storePages';

export interface ChannelWarning { id: string; text: string; path: string; cta: string }

interface Facts {
  privacyMode?: string | null;
  /** null = could not be read, so nothing is claimed about it. */
  zoneCount: number | null;
  publishedPolicies: (StorePagePolicyType | null)[] | null;
}

const REQUIRED: [StorePagePolicyType, string][] = [['refund_policy', 'refund'], ['shipping_policy', 'shipping'], ['privacy_policy', 'privacy']];

/** Pure: what would stop visitors from a sales channel buying, or a channel from accepting the store. */
export function buildWarnings({ privacyMode, zoneCount, publishedPolicies }: Facts): ChannelWarning[] {
  const out: ChannelWarning[] = [];
  if (privacyMode && privacyMode !== 'public') {
    out.push({ id: 'locked', text: 'Your store is closed to visitors (password or coming soon).', path: 'settings/privacy', cta: 'Open store' });
  }
  if (zoneCount === 0) {
    out.push({ id: 'shipping', text: 'No shipping zone: shoppers cannot check out physical products.', path: 'settings/shipping', cta: 'Add a zone' });
  }
  if (publishedPolicies) {
    const missing = REQUIRED.filter(([type]) => !publishedPolicies.includes(type)).map(([, name]) => name);
    if (missing.length) {
      out.push({ id: 'policies', text: `No published ${missing.join(', ')} policy. Google and Meta check these.`, path: 'settings/policies', cta: 'Add policies' });
    }
  }
  return out;
}
