import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import { apiReviewSiteCheck, type ReviewSiteStatus } from '@/api/services/reviewLink';

/**
 * "Show on website" only works when a Live customer reviews section is on the site. This tells the seller when it is not
 * (and where to add it) instead of leaving them wondering why a switched-on review does not appear.
 */
export function ReviewsSiteCheck({ storeId, reloadKey }: { storeId: string; reloadKey: number }) {
  const [status, setStatus] = useState<ReviewSiteStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiReviewSiteCheck(storeId)
      .then(res => { if (!cancelled) setStatus(res.data.status); })
      .catch(() => { if (!cancelled) setStatus(null); }); // a failed check shows nothing rather than a wrong warning
    return () => { cancelled = true; };
  }, [storeId, reloadKey]);

  if (!status || status === 'live') return null;
  return (
    <div role="status" className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning-bg px-3.5 py-3 text-[13px] leading-[1.5] text-charcoal">
      <Info size={16} className="mt-0.5 shrink-0 text-warning" aria-hidden />
      <div className="min-w-0">
        {status === 'missing' ? (
          <p className="m-0"><strong>Your website has no “Live customer reviews” section yet</strong>, so the reviews you switch on under “On website” are not shown to visitors. Add the section to a page, for example your home page.</p>
        ) : (
          <p className="m-0"><strong>The “Live customer reviews” section is added but not published yet.</strong> Publish your changes so visitors can see the reviews you switched on.</p>
        )}
        <Link to={`/store/${storeId}/online-store/themes`} className="mt-1 inline-block font-semibold text-brand-orange">
          {status === 'missing' ? 'Open Customize and add the section' : 'Open Customize and publish'}
        </Link>
      </div>
    </div>
  );
}
