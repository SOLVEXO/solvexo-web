import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Minus, RefreshCw } from 'lucide-react';
import { Badge, Button, Card } from '@/components/comman/ui';
import { apiGetTrackingPixelSettings, type TrackingPixelSettings } from '@/api/services/trackingPixels';
import { apiListSeoIntegrations, type SeoIntegrationRow } from '@/api/services/seo/seller/integrations.service';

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

export function ChannelCards({ storeId, feedOn, onOpenFeed, searchConsoleLocked = false }: { storeId: string; feedOn: boolean | null; onOpenFeed: () => void; searchConsoleLocked?: boolean }) {
  const navigate = useNavigate();
  const [pixels, setPixels] = useState<TrackingPixelSettings | null>(null);
  const [integrations, setIntegrations] = useState<SeoIntegrationRow[] | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    // A role that cannot read one of these simply gets "Can't check" on those rows; it never blocks the page.
    Promise.allSettled([apiGetTrackingPixelSettings(storeId), apiListSeoIntegrations(storeId)]).then(([p, i]) => {
      setPixels(p.status === 'fulfilled' ? p.value?.data ?? null : null);
      setIntegrations(i.status === 'fulfilled' ? i.value?.data ?? null : null);
      setLoading(false);
    });
  }, [storeId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- same fetch-on-mount pattern as the other dashboard cards
  useEffect(() => { load(); }, [load]);

  const channels = buildChannels({ feedOn, pixels, integrations, searchConsoleLocked });
  const go = (path: string) => { if (path === '#feed') onOpenFeed(); else navigate(`/store/${storeId}/${path}`); };

  return (
    <section aria-label="Channels" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 text-[13px] text-slate">Connect your store to the places people shop and search. Solvexo does not send visitors itself: these connections help the right people find you.</p>
        <Button size="xs" variant="outline" onClick={load} loading={loading} aria-label="Refresh status"><RefreshCw size={11} /></Button>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3">
        {channels.map(c => {
          const st = channelStatus(c);
          return (
            <Card key={c.id} padding="md">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="m-0 text-[14px] font-semibold text-carbon">{c.name}</h3>
                  <p className="m-0 mt-0.5 text-[12px] text-slate">{c.blurb}</p>
                </div>
                <Badge color={st.color} size="sm">{loading ? '…' : st.label}</Badge>
              </div>
              <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                {c.rows.map(r => (
                  <li key={r.id} className="flex items-center gap-2 text-[12.5px]">
                    <span className={r.state === 'done' ? 'text-success' : 'text-slate'} aria-hidden>{r.state === 'done' ? <Check size={14} /> : <Minus size={14} />}</span>
                    <span className="flex-1 min-w-0 text-carbon">
                      {r.label}
                      <span className="sr-only">{r.state === 'done' ? ' (set up)' : r.state === 'unknown' ? " (can't check)" : r.state === 'locked' ? ' (not in your plan)' : ' (not set up)'}</span>
                    </span>
                    {r.state !== 'done' && <Button size="xs" variant="outline" onClick={() => go(r.path)}>{r.state === 'unknown' ? 'Open' : r.cta}</Button>}
                  </li>
                ))}
              </ul>
              {c.note && <p className="m-0 mt-3 text-[11.5px] text-slate">{c.note}</p>}
            </Card>
          );
        })}
      </div>
    </section>
  );
}
