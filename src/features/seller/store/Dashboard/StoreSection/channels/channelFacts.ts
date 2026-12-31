import type { TrackingPixelSettings } from '@/api/services/trackingPixels';
import type { SeoIntegrationRow } from '@/api/services/seo/seller/integrations.service';

/** What one row on a channel card can be: a real fact, or "unknown" when the seller's role cannot read it. */
export type RowState = 'done' | 'todo' | 'unknown' | 'locked';

export interface ChannelRow {
  id: string;
  label: string;
  state: RowState;
  /** Where the button goes, relative to /store/:storeId/. `#feed` scrolls to the feed card on this page. */
  path: string;
  cta: string;
}

export interface Channel {
  id: 'google' | 'meta' | 'tiktok';
  name: string;
  blurb: string;
  rows: ChannelRow[];
  /** Honest note about something that is not built yet. */
  note?: string;
}

interface Facts {
  feedOn: boolean | null;
  pixels: TrackingPixelSettings | null;
  integrations: SeoIntegrationRow[] | null;
  /** The store's plan does not include Search Console. */
  searchConsoleLocked?: boolean;
}

const has = (v: string | null | undefined) => !!v && v.trim().length > 0;
const fact = (known: boolean, value: boolean): RowState => (!known ? 'unknown' : value ? 'done' : 'todo');

/** Pure: turns real facts into the three channel cards. `null` = could not be read (different from "not set"). */
export function buildChannels({ feedOn, pixels, integrations, searchConsoleLocked = false }: Facts): Channel[] {
  const gsc = integrations?.some(i => i.scope === 'store' && i.provider === 'gsc' && i.status === 'connected') ?? false;
  return [
    {
      id: 'google', name: 'Google', blurb: 'Show up in Google search and Google Shopping.',
      rows: [
        { id: 'feed', label: 'Product feed for Google Merchant Center', state: fact(feedOn !== null, feedOn === true), path: '#feed', cta: 'Show feed address' },
        searchConsoleLocked
          ? { id: 'gsc', label: 'Search Console (needs the Advanced plan)', state: 'locked', path: 'plan-billing', cta: 'See plans' }
          : { id: 'gsc', label: 'Search Console connected', state: fact(integrations !== null, gsc), path: 'seo/search', cta: 'Connect' },
        { id: 'ga4', label: 'Google Analytics (GA4) ID', state: fact(pixels !== null, has(pixels?.googleAnalyticsId)), path: 'marketing/pixels', cta: 'Add ID' },
        { id: 'ads', label: 'Google Ads tag (only if you run ads)', state: fact(pixels !== null, has(pixels?.googleAdsId)), path: 'marketing/pixels', cta: 'Add ID' },
      ],
    },
    {
      id: 'meta', name: 'Facebook & Instagram', blurb: 'Show your products in a Meta catalog and measure ads.',
      rows: [
        { id: 'feed', label: 'Product catalog feed (CSV)', state: fact(feedOn !== null, feedOn === true), path: '#feed', cta: 'Show feed address' },
        { id: 'pixel', label: 'Meta pixel', state: fact(pixels !== null, has(pixels?.facebookPixelId)), path: 'marketing/pixels', cta: 'Add pixel' },
      ],
    },
    {
      id: 'tiktok', name: 'TikTok', blurb: 'Show your products in a TikTok catalog and measure ads.',
      rows: [
        { id: 'feed', label: 'Product catalog feed (CSV)', state: fact(feedOn !== null, feedOn === true), path: '#feed', cta: 'Show feed address' },
        { id: 'pixel', label: 'TikTok pixel', state: fact(pixels !== null, has(pixels?.tiktokPixelId)), path: 'marketing/pixels', cta: 'Add pixel' },
      ],
    },
  ];
}

export function channelStatus(c: Channel): { label: string; color: 'green' | 'yellow' | 'gray' } {
  // A step the plan does not include is not counted; a step that could not be read never lets the card say "Ready".
  const rows = c.rows.filter(r => r.state !== 'locked');
  const known = rows.filter(r => r.state !== 'unknown');
  const done = known.filter(r => r.state === 'done').length;
  if (known.length === 0) return { label: "Can't check", color: 'gray' };
  if (done === known.length) return known.length < rows.length ? { label: `${done} of ${rows.length} set up`, color: 'yellow' } : { label: 'Ready', color: 'green' };
  if (done === 0) return { label: 'Not set up', color: 'gray' };
  return { label: `${done} of ${known.length} set up`, color: 'yellow' };
}
