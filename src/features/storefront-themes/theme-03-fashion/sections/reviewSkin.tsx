/* eslint-disable @typescript-eslint/no-explicit-any -- section colours come from the editor */
import { fashionTheme as t } from '../theme.config';
import { Field, PillButton, SelectInput, TextArea, TextInput } from '../ui/primitives';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton } from '../../core/reviews/reviewParts';
import { basedOnText, replyLabel, reviewDate, reviewerName, verifiedText, type ReviewSkin } from '../../core/reviews/reviewSkin';

/**
 * Maison: editorial. The form is one calm column under a soft rating panel; the reviews are not boxed cards but large serif
 * pull-quotes separated by hairlines, like a magazine letters page.
 */
const kit = { Field, TextInput, SelectInput, TextArea, PillButton };
const kicker = { fontSize: 11, letterSpacing: '.16em', textTransform: 'uppercase' as const, fontWeight: 600 };

export const maisonReviewSkin: ReviewSkin = {
  kit,
  Form: ({ f, data, colors, preview }) => (
    <form onSubmit={f.submit} noValidate className="mx-auto flex w-full max-w-[540px] flex-col gap-6">
      <div className="flex flex-col items-center gap-2 rounded-[20px] px-6 py-7 text-center" style={{ background: colors?.bgAlt ?? t.colors.bgAlt }}>
        <span style={{ ...kicker, color: colors?.inkMuted ?? t.colors.inkMuted }}>{f.ratingLabel}</span>
        <StarPicker value={f.rating} onChange={f.setRating} color={colors?.accent ?? t.colors.accent} size={40} thin gap={6} />
      </div>
      {f.fields ? <SellerFields kit={kit} f={f} data={data} photo={{ muted: t.colors.inkMuted, line: t.colors.border, radius: 16 }} /> : <>
        <div className="grid gap-5 sm:grid-cols-2">
          <NameField kit={kit} f={f} />
          <ContactField kit={kit} f={f} data={data} />
        </div>
        <AboutField kit={kit} f={f} data={data} />
        <CommentField kit={kit} f={f} data={data} minHeight={140} />
        <ExtraFields kit={kit} f={f} data={data} />
        <PhotosField f={f} data={data} muted={t.colors.inkMuted} line={t.colors.border} radius={16} />
      </>}
      <HoneyPot f={f} />
      <FormError f={f} />
      <SubmitButton kit={kit} f={f} data={data} />
      <PreviewNote show={preview} color={t.colors.inkMuted} />
    </form>
  ),
  Done: ({ title, text, colors }) => (
    <div role="status" className="mx-auto flex max-w-[480px] flex-col items-center gap-3 text-center">
      <span aria-hidden style={{ width: 40, height: 1, background: colors?.accent ?? t.colors.accent }} />
      <h3 className="m-0" style={{ fontFamily: t.fonts.display, fontSize: 34, fontWeight: 400, lineHeight: 1.15, color: colors?.ink ?? t.colors.ink }}>{title}</h3>
      <p className="m-0" style={{ color: colors?.inkMuted ?? t.colors.inkMuted }}>{text}</p>
    </div>
  ),
  Summary: ({ average, count, colors }) => (
    <div className="mx-auto mb-10 flex max-w-[460px] items-center justify-center gap-6">
      <span style={{ fontFamily: t.fonts.display, fontSize: 68, fontWeight: 300, lineHeight: 1, color: colors?.ink ?? t.colors.ink }}>{average.toFixed(1)}</span>
      <span aria-hidden style={{ width: 1, alignSelf: 'stretch', background: t.colors.border }} />
      <span className="flex flex-col gap-1.5">
        <RatingDisplay value={average} size={18} color={colors?.accent ?? t.colors.accent} />
        <span style={{ ...kicker, fontWeight: 500, color: colors?.inkMuted ?? t.colors.inkMuted }}>{basedOnText(count)}</span>
      </span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 mx-auto grid list-none gap-x-14 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))' : 'minmax(0, 720px)', justifyContent: 'center' }}>{children}</ul>
  ),
  Card: ({ review: r, opts, colors }) => (
    <li className="flex flex-col gap-4 py-8" style={{ borderTop: `1px solid ${t.colors.border}` }}>
      <RatingDisplay value={r.rating} size={14} color={colors?.accent ?? t.colors.accent} />
      {r.comment && <blockquote className="m-0" style={{ fontFamily: t.fonts.display, fontSize: 21, lineHeight: 1.5, fontStyle: 'italic', color: colors?.ink ?? t.colors.ink }}>“{r.comment}”</blockquote>}
      {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-xl object-cover" />)}</div>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1" style={{ ...kicker, fontWeight: 500, color: colors?.inkMuted ?? t.colors.inkMuted }}>
        <span style={{ color: colors?.ink ?? t.colors.ink, fontWeight: 700 }}>{reviewerName(r)}</span>
        {opts.showVerified && r.verified && <span>{verifiedText()}</span>}
        {opts.showProduct && r.productName && <span>{r.productName}</span>}
        {opts.showDate && <span>{reviewDate(r.createdAt)}</span>}
      </div>
      {opts.showReply && r.reply && <p className="m-0 text-[14px]" style={{ color: colors?.inkMuted ?? t.colors.inkMuted }}>— <em>{replyLabel()}:</em> {r.reply}</p>}
    </li>
  ),
};
