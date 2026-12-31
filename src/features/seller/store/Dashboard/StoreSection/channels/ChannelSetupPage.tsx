import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { apiGetTrackingPixelSettings, apiUpdateTrackingPixelSettings } from '@/api/services/trackingPixels';
import { apiListSeoIntegrations } from '@/api/services/seo/seller/integrations.service';
import type { StaffPermission } from '@/api/services/staff';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { Badge, Button, Card, CopyIconButton, EmptyState, Field, Input } from '@/components/comman/ui';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { useToast } from '@/contexts/ToastContext';
import { can } from '@/hooks/auth/useCan';
import { ErrorLine } from '../wholesale/ErrorLine';
import { buildChannels, channelStatus, type Channel } from './channelFacts';

type PixelKey = 'facebookPixelId' | 'tiktokPixelId' | 'googleAnalyticsId' | 'googleAdsId';
const PIXEL_FIELDS: Record<Channel['id'], [PixelKey, string][]> = {
  google: [['googleAnalyticsId', 'Google Analytics (GA4) ID'], ['googleAdsId', 'Google Ads ID (only if you run ads)']],
  meta: [['facebookPixelId', 'Meta pixel ID']],
  tiktok: [['tiktokPixelId', 'TikTok pixel ID']],
};
const FEED: Record<Channel['id'], { key: 'googleXml' | 'metaCsv' | 'tiktokCsv'; label: string; where: string }> = {
  google: { key: 'googleXml', label: 'Google Merchant Center feed', where: 'In Merchant Center add a product source, choose "scheduled fetch" and paste this address.' },
  meta: { key: 'metaCsv', label: 'Meta catalog feed', where: 'In Commerce Manager open your catalog, add a data feed with a schedule and paste this address.' },
  tiktok: { key: 'tiktokCsv', label: 'TikTok catalog feed', where: 'In TikTok Ads Manager open Catalogs, add products by data feed and paste this address.' },
};

interface FeedSettings { enabled: boolean; urls: { googleXml: string; metaCsv: string; tiktokCsv?: string } }

/** One channel, one page: what is set up, the feed address to paste and the pixel IDs. */
export default function ChannelSetupPage() {
  const { storeId, entitlements } = useStoreWorkspace();
  const { channelId = '' } = useParams<{ channelId: string }>();
  const navigate = useNavigate();
  const res = useKeyedLoad(async () => {
    const [feed, pixels, seo] = await Promise.allSettled([
      client.get(`/api/feeds/${storeId}`) as Promise<FeedSettings>,
      apiGetTrackingPixelSettings(storeId),
      apiListSeoIntegrations(storeId),
    ]);
    return {
      feed: feed.status === 'fulfilled' ? feed.value : null,
      feedError: feed.status === 'rejected' ? errorMessage(feed.reason) : '',
      pixels: pixels.status === 'fulfilled' ? pixels.value?.data ?? null : null,
      integrations: seo.status === 'fulfilled' ? seo.value?.data ?? null : null,
    };
  }, `${storeId}:${channelId}`);

  const data = res.data;
  const channel = buildChannels({
    feedOn: data?.feed ? data.feed.enabled : null,
    pixels: data?.pixels ?? null,
    integrations: data?.integrations ?? null,
    searchConsoleLocked: entitlements?.searchConsoleIntegrationAllowed === false,
  }).find(c => c.id === channelId);

  if (!channel) {
    return <div className="px-4 py-10 lg:px-7"><EmptyState icon={<Minus size={22} />} title="No such channel" action={{ label: 'All sales channels', onClick: () => navigate(`/store/${storeId}/sales-channels`) }} /></div>;
  }
  const status = channelStatus(channel);
  const feed = FEED[channel.id];
  const url = data?.feed?.urls[feed.key];

  return (
    <>
      <StorePageHeader title={channel.name} subtitle={channel.blurb} />
      <div className="flex w-full flex-col gap-4 px-4 pb-8 pt-5 lg:px-7">
        <div><Button size="xs" variant="outline" onClick={() => navigate(`/store/${storeId}/sales-channels`)}>All sales channels</Button></div>
        {res.error && <ErrorLine message={res.error} onRetry={res.retry} />}
        {!data ? <p className="m-0 text-[13px] text-slate">Loading…</p> : (
          <>
            <Card padding="md">
              <div className="flex items-center justify-between gap-2"><h3 className="m-0 text-[14px] font-semibold text-carbon">Status</h3><Badge color={status.color} size="sm">{status.label}</Badge></div>
              <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                {channel.rows.map(r => (
                  <li key={r.id} className="flex items-center gap-2 text-[12.5px] text-carbon">
                    <span className={r.state === 'done' ? 'text-success' : 'text-slate'} aria-hidden>{r.state === 'done' ? <Check size={14} /> : <Minus size={14} />}</span>
                    <span className="min-w-0 flex-1">{r.label}<span className="sr-only">{r.state === 'done' ? ' (set up)' : ' (not set up)'}</span></span>
                    {/* The feed and the pixel IDs are on this page; only Search Console and plan steps live elsewhere. */}
                    {r.state !== 'done' && (r.id === 'gsc') && <Button size="xs" variant="outline" onClick={() => navigate(`/store/${storeId}/${r.path}`)}>{r.cta}</Button>}
                  </li>
                ))}
              </ul>
            </Card>

            <Card padding="md">
              <h3 className="m-0 mb-1 text-[14px] font-semibold text-carbon">{feed.label}</h3>
              {data.feedError ? <ErrorLine message={data.feedError} onRetry={res.retry} /> : !data.feed?.enabled ? (
                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-slate">
                  <span className="min-w-0 flex-1">Product feeds are switched off, so the address does not work yet.</span>
                  <Button size="xs" variant="outline" onClick={() => navigate(`/store/${storeId}/sales-channels`)}>Switch feeds on</Button>
                </div>
              ) : url && (
                <>
                  <p className="m-0 mb-2 text-[12.5px] text-slate">{feed.where}</p>
                  <div className="flex items-center gap-2 break-all font-mono text-xs">{url}<CopyIconButton value={url} title={`Copy ${feed.label} address`} /></div>
                </>
              )}
            </Card>

            <PixelIds key={channel.id} storeId={storeId} channel={channel.id} saved={data.pixels} onSaved={res.retry} />
          </>
        )}
      </div>
    </>
  );
}

function PixelIds({ storeId, channel, saved, onSaved }: {
  storeId: string; channel: Channel['id']; saved: Partial<Record<PixelKey, string | null>> | null; onSaved: () => void;
}) {
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState<Partial<Record<PixelKey, string>>>({});
  const [busy, setBusy] = useState(false);
  const canEdit = can('settings.pixels.manage' as StaffPermission);
  const fields = PIXEL_FIELDS[channel];

  const save = async () => {
    setBusy(true);
    try {
      await apiUpdateTrackingPixelSettings(storeId, Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() || null])));
      toast.success('Saved');
      setValues({});
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding="md">
      <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Tracking</h3>
      {saved === null ? <p className="m-0 text-[12.5px] text-slate">Your role cannot read the tracking settings.</p> : (
        <div className="flex flex-col gap-3">
          {fields.map(([key, label]) => (
            <Field key={key} label={label}>
              <Input value={values[key] ?? saved[key] ?? ''} disabled={!canEdit} maxLength={60} onChange={e => setValues(v => ({ ...v, [key]: e.target.value }))} />
            </Field>
          ))}
          <div className="flex flex-wrap gap-2">
            {canEdit && <Button size="sm" loading={busy} disabled={Object.keys(values).length === 0} onClick={() => void save()}>Save</Button>}
            <Button size="sm" variant="outline" onClick={() => navigate(`/store/${storeId}/marketing/pixels`)}>Server-side purchase events</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
