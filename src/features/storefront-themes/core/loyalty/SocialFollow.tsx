import { useState } from 'react';
import { ts } from '@/utils/tStatic';
import { errorMessage } from '@/api/errorMessage';
import { apiClaimSocialFollow, type LoyaltyBalance, type SocialNetwork } from '@/api/services/loyalty';

const NAMES: Record<SocialNetwork, string> = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' };

/** Opens the store's social page and gives the points once per network. Colours come from the surrounding theme. */
export function SocialFollow({ storeId, social }: { storeId: string; social: NonNullable<LoyaltyBalance['social']> }) {
  const [done, setDone] = useState<string[]>([]);
  const [error, setError] = useState('');
  const claimed = [...social.claimed, ...done];

  const claim = (network: SocialNetwork) => {
    if (claimed.includes(network)) return;
    setError('');
    apiClaimSocialFollow(storeId, network)
      .then(() => setDone(d => [...d, network]))
      .catch(e => setError(errorMessage(e)));
  };

  return (
    <div className="mt-6" data-social-follow>
      <h2 className="m-0 mb-2 text-lg font-semibold">{ts('pg.follow_us', 'Follow us')}</h2>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(social.links) as SocialNetwork[]).map(network => (
          <a
            key={network} href={social.links[network]} target="_blank" rel="noopener noreferrer" onClick={() => claim(network)}
            className="rounded-lg px-3 py-1.5 text-[13px] font-medium no-underline" style={{ border: '1px solid currentColor', color: 'inherit' }}
          >
            {NAMES[network]}
            {' · '}
            {claimed.includes(network) ? ts('pg.points_received', 'Points received') : ts('pg.plus_points', '+{{points}} points', { points: social.points.toLocaleString() })}
          </a>
        ))}
      </div>
      {error && <p role="alert" className="m-0 mt-2 text-[13px]">{error}</p>}
    </div>
  );
}
