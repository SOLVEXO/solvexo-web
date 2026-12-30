/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON and each theme hands over its own colour set */
import { useEffect, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { tt } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { Section } from '@/api/services/storefrontTypes';
import { apiGetPublicReviews, type PublicReview } from '@/api/services/publicReviews';
import { useInlineEditActive } from '../../inlineEdit';
import type { SectionShellComponent } from '../contact/ContactSections';
import { NeutralColorsCtx } from './reviewKit';
import { neutralSkin, type ReviewSkin } from './reviewSkin';
import { useReviewLinkForm } from './useReviewLinkForm';
import { sellerFields } from './reviewFields';

/**
 * The two review sections. The loading, closed, error, thank-you and redirect behaviour and the data are the same everywhere;
 * `makeReviewSections(skin)` lets a theme draw the form and the review cards in ITS OWN layout (see reviewSkin.tsx). A theme with
 * no skin of its own gets the neutral one.
 */
interface Props { section: Section; colors: any; Shell: SectionShellComponent; displayFont?: string }


const MUTED = (c: any) => c?.inkMuted ?? 'inherit';


export function makeReviewSections(skin: ReviewSkin) {
  function ReviewFormSection({ section, colors, Shell, displayFont }: Props) {
    const { store } = useStorefront();
    const preview = useInlineEditActive();
    const s = section.settings ?? {};
    const f = useReviewLinkForm(store.storeId, preview, section._id ? String(section._id) : undefined, sellerFields(s));

    // After sending, a seller can send the person on to another page (an https address checked by the server).
    const redirect = f.result?.redirectUrl;
    useEffect(() => {
      if (!redirect) return;
      const t = window.setTimeout(() => { window.location.assign(redirect); }, 2500);
      return () => window.clearTimeout(t);
    }, [redirect]);

    let body: ReactNode;
    if (f.state.phase === 'loading') {
      body = <p className="m-0 text-center" style={{ color: MUTED(colors) }}><Loader2 className="inline animate-spin" size={18} aria-hidden /> <span className="sr-only">{tt('common.loading', 'Loading…')}</span></p>;
    } else if (f.state.phase === 'error') {
      body = (
        <div role="alert" className="text-center">
          <p className="m-0 mb-3" style={{ color: MUTED(colors) }}>{f.state.message}</p>
          <skin.kit.PillButton variant="outline" onClick={f.retry}>{tt('common.tryAgain', 'Try again')}</skin.kit.PillButton>
        </div>
      );
    } else if (f.state.phase === 'closed') {
      body = <p className="m-0 text-center" style={{ color: MUTED(colors) }}>{tt('reviewLink.closed', '{{store}} is not collecting reviews right now.', { store: f.state.storeName })}</p>;
    } else if (f.status === 'done' && f.result) {
      body = skin.Done({ title: f.result.thankYouTitle, text: f.result.thankYouText, colors, displayFont });
    } else {
      body = skin.Form({ f, data: f.state.data, colors, preview, kit: skin.kit });
    }

    return (
      <NeutralColorsCtx.Provider value={colors}>
        <Shell colors={colors} heading={s.heading} align="center">
          {s.intro && <p className="mx-auto mb-6 max-w-[56ch] text-center" style={{ color: MUTED(colors) }}>{s.intro}</p>}
          {body}
        </Shell>
      </NeutralColorsCtx.Provider>
    );
  }

  function LiveReviewsSection({ section, colors, Shell }: Props) {
    const { store } = useStorefront();
    const editing = useInlineEditActive();
    const s = section.settings ?? {};
    const [data, setData] = useState<{ stats: { count: number; average: number }; reviews: PublicReview[] } | null>(null);
    const [failed, setFailed] = useState(false);

    const source = s.source === 'all' ? 'all' : 'selected';
    const kind = s.kind === 'store' || s.kind === 'product' ? s.kind : 'all';
    const minRating = Number.isInteger(s.minRating) ? Number(s.minRating) : undefined;
    const limit = Number.isInteger(s.limit) ? Number(s.limit) : 6;

    useEffect(() => {
      let cancelled = false;
      apiGetPublicReviews(store.storeId, { mode: source, kind, minRating, limit })
        .then(res => { if (!cancelled) { setData(res.data); setFailed(false); } })
        .catch(() => { if (!cancelled) setFailed(true); });
      return () => { cancelled = true; };
    }, [store.storeId, source, kind, minRating, limit]);

    const reviews = data?.reviews ?? [];
    if (!data && !failed) return null; // first paint: nothing, no layout jump
    if (reviews.length === 0) {
      // On the live site an empty section takes no room. In the editor the seller needs to see it exists and why it is empty.
      if (!editing) return null;
      return (
        <Shell colors={colors} heading={s.heading} align="center">
          <p className="m-0 text-center" style={{ color: MUTED(colors) }}>
            {failed ? tt('reviewLink.listError', 'Reviews could not be loaded.') : source === 'all'
              ? tt('reviewLink.noneAll', 'No approved reviews yet. They appear here as soon as you approve some.')
              : tt('reviewLink.noneSelected', 'No reviews to show yet. In Reviews, switch “On website” on for the reviews you want here.')}
          </p>
        </Shell>
      );
    }

    const opts = { showVerified: s.showVerified !== false, showProduct: s.showProduct !== false, showDate: s.showDate !== false, showReply: s.showReply !== false };
    return (
      <Shell colors={colors} heading={s.heading} align="center">
        {s.showSummary !== false && data && data.stats.count > 0 && skin.Summary({ average: data.stats.average, count: data.stats.count, colors })}
        {skin.List({ grid: s.layout !== 'list', colors, children: reviews.map(r => <ReviewItem key={r.id} review={r} opts={opts} colors={colors} />) })}
      </Shell>
    );
  }

  function ReviewItem({ review, opts, colors }: { review: PublicReview; opts: { showVerified: boolean; showProduct: boolean; showDate: boolean; showReply: boolean }; colors: any }) {
    return <>{skin.Card({ review, opts, colors })}</>;
  }

  return { ReviewFormSection, LiveReviewsSection };
}

const neutral = makeReviewSections(neutralSkin);
export const ReviewFormSection = neutral.ReviewFormSection;
export const LiveReviewsSection = neutral.LiveReviewsSection;

