/* eslint-disable @typescript-eslint/no-explicit-any -- section colours come from the editor */
import { Check } from 'lucide-react';
import { ledupTheme as t } from '../theme.config';
import { Field, PillButton, SelectInput, TextArea, TextInput } from '../ui/ledupForm';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton } from '../../core/reviews/reviewParts';
import { basedOnText, replyLabel, reviewDate, reviewerName, verifiedText, type ReviewSkin } from '../../core/reviews/reviewSkin';

/**
 * Ledup: airy and soft. The whole form sits in one big white rounded card with a soft shadow, the rating in a grey pill bar on top;
 * reviews are large light-weight quotes on white cards with a very round corner and no outline.
 */
const kit = { Field, TextInput, SelectInput, TextArea, PillButton };
const soft = '0 8px 30px rgba(75, 66, 59, .08)';
const grey = '#f7f6f5';

export const ledupReviewSkin: ReviewSkin = {
  kit,
  Form: ({ f, data, colors, preview }) => (
    <form onSubmit={f.submit} noValidate className="mx-auto flex w-full max-w-[640px] flex-col gap-5 bg-white" style={{ borderRadius: 32, boxShadow: soft, padding: 'clamp(22px, 4vw, 44px)' }}>
      <div className="flex flex-col items-center gap-2 rounded-full px-6 py-4" style={{ background: grey }}>
        <span className="text-[13px]" style={{ color: t.colors.inkMuted }}>{f.ratingLabel}</span>
        <StarPicker value={f.rating} onChange={f.setRating} color={colors?.accent ?? t.colors.accent} emptyColor="#cfc9c3" size={32} gap={6} />
      </div>
      {f.fields ? <SellerFields kit={kit} f={f} data={data} photo={{ muted: t.colors.inkMuted, line: '#e4e0dc', radius: 18 }} /> : <>
        <div className="grid gap-4 sm:grid-cols-2">
          <NameField kit={kit} f={f} />
          <ContactField kit={kit} f={f} data={data} />
        </div>
        <AboutField kit={kit} f={f} data={data} />
        <CommentField kit={kit} f={f} data={data} minHeight={120} />
        <ExtraFields kit={kit} f={f} data={data} />
        <PhotosField f={f} data={data} muted={t.colors.inkMuted} line="#e4e0dc" radius={18} />
      </>}
      <HoneyPot f={f} />
      <FormError f={f} />
      <SubmitButton kit={kit} f={f} data={data} />
      <PreviewNote show={preview} color={t.colors.inkMuted} />
    </form>
  ),
  Done: ({ title, text }) => (
    <div role="status" className="mx-auto flex max-w-[520px] flex-col items-center gap-3 bg-white text-center" style={{ borderRadius: 32, boxShadow: soft, padding: 'clamp(28px, 5vw, 52px)' }}>
      <span className="flex size-14 items-center justify-center rounded-full" style={{ background: grey, color: t.colors.accent }}><Check size={26} aria-hidden /></span>
      <h3 className="m-0 text-[26px]" style={{ fontWeight: 300 }}>{title}</h3>
      <p className="m-0" style={{ color: t.colors.inkMuted }}>{text}</p>
    </div>
  ),
  Summary: ({ average, count, colors }) => (
    <div className="mx-auto mb-8 flex w-fit items-center gap-4 rounded-full bg-white px-7 py-3" style={{ boxShadow: soft }}>
      <span style={{ fontSize: 44, fontWeight: 300, lineHeight: 1 }}>{average.toFixed(1)}</span>
      <span className="flex flex-col gap-1"><RatingDisplay value={average} size={17} color={colors?.accent ?? t.colors.accent} /><span className="text-[13px]" style={{ color: t.colors.inkMuted }}>{basedOnText(count)}</span></span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 grid list-none gap-5 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' : '1fr' }}>{children}</ul>
  ),
  Card: ({ review: r, opts, colors, extra }) => (
    <li className="sx-card flex flex-col gap-4 bg-white" style={{ borderRadius: 28, boxShadow: soft, padding: 'clamp(22px, 3vw, 32px)' }}>
      <RatingDisplay value={r.rating} size={16} color={colors?.accent ?? t.colors.accent} emptyColor="#cfc9c3" />
      {r.comment && <p className="m-0 text-[17px] leading-[1.6]" style={{ fontWeight: 300 }}>{r.comment}</p>}
      {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-2xl object-cover" />)}</div>}
      {extra}
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-4 text-[13px]" style={{ borderColor: '#eeeae6', color: t.colors.inkMuted }}>
        <span className="font-medium" style={{ color: t.colors.ink }}>{reviewerName(r)}</span>
        {opts.showVerified && r.verified && <span>· {verifiedText()}</span>}
        {opts.showProduct && r.productName && <span>· {r.productName}</span>}
        {opts.showDate && <span>· {reviewDate(r.createdAt)}</span>}
      </div>
      {opts.showReply && r.reply && <p className="m-0 rounded-2xl p-3.5 text-[13.5px]" style={{ background: grey, color: t.colors.inkMuted }}><strong style={{ color: t.colors.ink, fontWeight: 500 }}>{replyLabel()}:</strong> {r.reply}</p>}
    </li>
  ),
};
