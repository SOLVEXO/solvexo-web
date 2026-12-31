import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button, Card } from '@/components/comman/ui';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { apiListStoreShippingZones } from '@/api/services/shipping';
import { apiListStorePages } from '@/api/services/storePages';
import { buildWarnings } from './channelWarningRules';

export function ChannelWarnings({ storeId, privacyMode }: { storeId: string; privacyMode?: string | null }) {
  const navigate = useNavigate();
  // A role that cannot read one of these simply gets no warning for it.
  const res = useKeyedLoad(async () => {
    const [zones, pages] = await Promise.allSettled([apiListStoreShippingZones(storeId), apiListStorePages(storeId)]);
    return {
      zoneCount: zones.status === 'fulfilled' && Array.isArray(zones.value?.data) ? zones.value.data.length : null,
      publishedPolicies: pages.status === 'fulfilled' && Array.isArray(pages.value?.data)
        ? pages.value.data.filter(p => p.status === 'published').map(p => p.policyType) : null,
    };
  }, storeId);

  const warnings = res.data ? buildWarnings({ privacyMode, ...res.data }) : [];
  if (!warnings.length) return null;
  return (
    <Card padding="md">
      <h3 className="m-0 mb-2 flex items-center gap-2 text-[14px] font-semibold text-carbon"><AlertTriangle size={15} aria-hidden /> Fix before you send visitors</h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {warnings.map(w => (
          <li key={w.id} className="flex flex-wrap items-center gap-2 text-[12.5px] text-carbon">
            <span className="min-w-0 flex-1">{w.text}</span>
            <Button size="xs" variant="outline" onClick={() => navigate(`/store/${storeId}/${w.path}`)}>{w.cta}</Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
