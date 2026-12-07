import { useEffect, useState } from 'react';
import { apiPublicServiceReviews, type PublicServiceReviews } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));

/** What customers say about one service: the average and the latest few reviews. Shows nothing until there is a review. */
export function ServiceReviews({ storeId, serviceId }: { storeId: string; serviceId: string }) {
  const [data, setData] = useState<PublicServiceReviews | null>(null);
  useEffect(() => {
    let off = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset while the next service loads
    setData(null);
    apiPublicServiceReviews(storeId, serviceId).then((r) => { if (!off) setData(r); }).catch(() => undefined);
    return () => { off = true; };
  }, [storeId, serviceId]);
  if (!data || data.count === 0) return null;
  return (
    <section className="col-span-full mt-2 rounded-xl border p-3 md:col-span-2" style={border} aria-label={ts('bkx.reviews_title', 'What customers say')}>
      <p className="m-0 text-sm font-medium"><span aria-hidden="true">{stars(data.average)}</span> <bdi>{data.average}</bdi> · <bdi>{data.count}</bdi> {ts('bkx.reviews_title', 'What customers say')}</p>
      <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
        {data.reviews.slice(0, 5).map((r, i) => (
          <li key={i} className="text-sm">
            <span aria-hidden="true">{stars(r.rating)}</span> <b><bdi>{r.displayName}</bdi></b>
            {r.comment && <p className="m-0 opacity-80"><bdi>{r.comment}</bdi></p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
