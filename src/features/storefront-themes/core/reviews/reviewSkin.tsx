/* eslint-disable @typescript-eslint/no-explicit-any -- each theme hands over its own colour set */
import type { ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { PublicReview } from '@/api/services/publicReviews';
import { activeLocale } from '../locale';
import { tt } from '@/utils/tStatic';
import { neutralKit, type FormKit } from './reviewKit';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton, type ReadyData, type ReviewFormApi } from './reviewParts';

/**
 * A review skin = how ONE theme lays out the review form and the review cards. The rules, wording and data are shared; the skin
 * owns the structure (columns, panels, rating look, card shape) and uses the theme's own form kit and tokens.
 */
export interface ReviewCardOpts { showVerified: boolean; showProduct: boolean; showDate: boolean; showReply: boolean }
export interface ReviewSkin {
  kit: FormKit;
  Form: (p: { f: ReviewFormApi; data: ReadyData; colors: any; preview: boolean; kit: FormKit }) => ReactNode;
  Done: (p: { title: string; text: string; colors: any; displayFont?: string }) => ReactNode;
  Summary: (p: { average: number; count: number; colors: any }) => ReactNode;
  List: (p: { children: ReactNode; grid: boolean; colors: any }) => ReactNode;
  /** `extra` = anything more to show under the text (a product review's photos, audio or video). */
  Card: (p: { review: PublicReview; opts: ReviewCardOpts; colors: any; extra?: ReactNode }) => ReactNode;
}

export const reviewDate = (iso: string) => { try { return new Intl.DateTimeFormat(activeLocale(), { dateStyle: 'medium' }).format(new Date(iso)); } catch { return ''; } };
export const reviewerName = (r: PublicReview) => r.name || tt('reviewLink.anonymous', 'Anonymous');

/** Wording of the "Verified purchase" mark and the store reply, in one place so every skin says the same thing. */
export const verifiedText = () => tt('reviewLink.verified', 'Verified purchase');
export const replyLabel = () => tt('reviewLink.storeReply', 'Reply from the store');
export const basedOnText = (count: number) => tt('reviewLink.basedOn', 'Based on {{count}} reviews', { count });

// ── The neutral skin: one plain layout for a theme that has none of its own ──────────────────────────────────────────────

const INK = (c: any) => c?.ink ?? 'inherit';
const MUTED = (c: any) => c?.inkMuted ?? 'inherit';
const LINE = (c: any) => c?.border ?? 'rgba(127,127,127,.35)';

export const neutralSkin: ReviewSkin = {
  kit: neutralKit,
  Form: ({ f, data, colors, preview, kit }) => (
    <form onSubmit={f.submit} noValidate className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
      <div>
        <span style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 600, color: INK(colors) }}>{f.ratingLabel}</span>
        <StarPicker value={f.rating} onChange={f.setRating} color={colors?.accent ?? '#111'} />
      </div>
      {f.fields ? <SellerFields kit={kit} f={f} data={data} photo={{ color: INK(colors), muted: MUTED(colors), line: LINE(colors) }} /> : <>
        <NameField kit={kit} f={f} />
        <ContactField kit={kit} f={f} data={data} />
        <AboutField kit={kit} f={f} data={data} />
        <CommentField kit={kit} f={f} data={data} />
        <ExtraFields kit={kit} f={f} data={data} />
        <PhotosField f={f} data={data} color={INK(colors)} muted={MUTED(colors)} line={LINE(colors)} />
      </>}
      <HoneyPot f={f} />
      <FormError f={f} />
      <SubmitButton kit={kit} f={f} data={data} />
      <PreviewNote show={preview} color={MUTED(colors)} />
    </form>
  ),
  Done: ({ title, text, colors, displayFont }) => (
    <div role="status" className="flex flex-col items-center gap-2 text-center">
      <CheckCircle2 size={40} color={colors?.accent ?? '#111'} aria-hidden />
      <h3 className="m-0 text-[22px] font-semibold" style={{ fontFamily: displayFont, color: INK(colors) }}>{title}</h3>
      <p className="m-0 max-w-[46ch]" style={{ color: MUTED(colors) }}>{text}</p>
    </div>
  ),
  Summary: ({ average, count, colors }) => (
    <div className="mb-8 flex flex-col items-center gap-1 text-center">
      <span className="text-[40px] font-semibold leading-none" style={{ color: INK(colors) }}>{average.toFixed(1)}</span>
      <RatingDisplay value={average} size={20} color={colors?.accent ?? '#111'} />
      <span className="text-[14px]" style={{ color: MUTED(colors) }}>{basedOnText(count)}</span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 grid list-none gap-4 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' : '1fr' }}>{children}</ul>
  ),
  Card: ({ review: r, opts, colors }) => (
    <li className="sx-card flex flex-col gap-2 rounded-[14px] border p-5" style={{ borderColor: LINE(colors) }}>
      <RatingDisplay value={r.rating} color={colors?.accent ?? '#111'} />
      {r.comment && <p className="m-0 text-[15px] leading-[1.6]" style={{ color: INK(colors) }}>{r.comment}</p>}
      {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-lg object-cover" />)}</div>}
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]" style={{ color: MUTED(colors) }}>
        <span className="font-semibold" style={{ color: INK(colors) }}>{reviewerName(r)}</span>
        {opts.showVerified && r.verified && <span>· {verifiedText()}</span>}
        {opts.showProduct && r.productName && <span>· {r.productName}</span>}
        {opts.showDate && <span>· {reviewDate(r.createdAt)}</span>}
      </div>
      {opts.showReply && r.reply && (
        <p className="m-0 border-s-2 ps-3 text-[13.5px]" style={{ borderColor: LINE(colors), color: MUTED(colors) }}>
          <strong style={{ color: INK(colors) }}>{replyLabel()}:</strong> {r.reply}
        </p>
      )}
    </li>
  ),
};
