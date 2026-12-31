import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Minus, RefreshCw } from 'lucide-react';
import { Badge, Button, Card } from '@/components/comman/ui';
import { apiGetTrackingPixelSettings, type TrackingPixelSettings } from '@/api/services/trackingPixels';
import { buildChannels, channelStatus } from './channelFacts';
import { apiListSeoIntegrations, type SeoIntegrationRow } from '@/api/services/seo/seller/integrations.service';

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
              <div className="mt-3"><Button size="xs" variant="ghost" onClick={() => navigate(`/store/${storeId}/sales-channels/${c.id}`)}>Manage {c.name}</Button></div>
              {c.note && <p className="m-0 mt-3 text-[11.5px] text-slate">{c.note}</p>}
            </Card>
          );
        })}
      </div>
    </section>
  );
}
