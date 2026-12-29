/* eslint-disable @typescript-eslint/no-explicit-any -- each theme hands over its own colour set */
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { TokenStorage, isGuestUser } from '@/api/services/auth';
import { tt } from '@/utils/tStatic';
import type { PublicReview } from '@/api/services/publicReviews';
import type { ProductReviewEntry } from '@/api/services/rating';
import type { MyReviewEntry } from '@/api/services/rating';
import type { ProductReviewsData } from '../hooks/useProductReviews';
import { useReviewedProducts } from '../../useReviewedProducts';
import { ReviewMediaTiles } from './ReviewMediaTiles';
import type { ReviewSkin } from './reviewSkin';

/** Where the product page's rating link scrolls to. */
export const PRODUCT_REVIEWS_ID = 'sx-product-reviews';

const asCard = (r: ProductReviewEntry): PublicReview => ({
  id: r.reviewId, name: r.customerName, rating: r.rating ?? 0, comment: r.comments.map(c => c.text).join('\n'),
  media: [], verified: r.isVerifiedPurchase, createdAt: r.createdAt, productName: null, reply: r.sellerReply?.text ?? null,
});

interface Props {
  /** The theme's own review layout (summary, list, card). */
  skin: ReviewSkin;
  colors: { ink: string; inkMuted: string; bg: string; [key: string]: any };
  productId: string;
  storeName: string;
  data: ProductReviewsData | null;
  onSaved: () => void;
  style?: CSSProperties;
  headingStyle?: CSSProperties;
  /** The theme's own "Write a review" button. */
  button: (label: string, onClick: () => void) => ReactNode;
  /** The theme's own write / edit dialog. */
  dialog: (review: MyReviewEntry | undefined, close: () => void, saved: () => void) => ReactNode;
}

/** A product's reviews on its page: heading, write button, the theme's summary and cards. */
export function ProductReviews({ skin, colors, productId, data, onSaved, style, headingStyle, button, dialog }: Props) {
  const navigate = useNavigate();
  const { byProduct, reload } = useReviewedProducts();
  const [writing, setWriting] = useState(false);
  const mine = byProduct.get(productId);

  const write = () => {
    if (!TokenStorage.isLoggedIn() || isGuestUser()) { navigate('/login'); return; }
    setWriting(true);
  };

  return (
    <section id={PRODUCT_REVIEWS_ID} style={{ color: colors.ink, ...style }}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-2xl font-semibold" style={headingStyle}>{tt('reviews.title', 'Customer reviews')}</h2>
        {button(mine ? tt('reviews.editYours', 'Edit your review') : tt('reviews.write', 'Write a review'), write)}
      </div>
      {!data || data.reviews.length === 0 ? (
        <p className="m-0 text-sm" style={{ color: colors.inkMuted }}>{data ? tt('reviews.noneYet', 'No reviews yet. Be the first to share what you think.') : tt('reviews.loadingReviews', 'Loading reviews…')}</p>
      ) : (
        <>
          {data.stats.totalReviews > 0 && skin.Summary({ average: data.stats.averageRating, count: data.stats.totalReviews, colors })}
          {skin.List({
            grid: false, colors,
            children: data.reviews.map(r => (
              <Fragment key={r.reviewId}>
                {skin.Card({
                  review: asCard(r), colors,
                  opts: { showVerified: true, showProduct: false, showDate: true, showReply: true },
                  extra: <ReviewMediaTiles media={r.media} tokens={{ ink: colors.ink, muted: colors.inkMuted, bg: colors.bg, radius: 12 }} compact />,
                })}
              </Fragment>
            )),
          })}
        </>
      )}
      {writing && dialog(mine, () => setWriting(false), () => { setWriting(false); reload(); onSaved(); })}
    </section>
  );
}
