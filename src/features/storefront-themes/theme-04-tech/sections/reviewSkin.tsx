/* eslint-disable @typescript-eslint/no-explicit-any -- section colours come from the editor */
import { BadgeCheck } from 'lucide-react';
import { techTheme as t } from '../theme.config';
import { Card, Field, PillButton, SelectInput, TextArea, TextInput } from '../ui/techForm';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton } from '../../core/reviews/reviewParts';
import { basedOnText, replyLabel, reviewDate, reviewerName, verifiedText, type ReviewSkin } from '../../core/reviews/reviewSkin';

/**
 * Tech: a spec sheet. The form is two columns, the left one a "who and how many" panel with a numbered 1-5 selector, the right one
 * the details; reviews are outlined cards with a score chip and a five-segment meter instead of stars.
 */
const kit = { Field, TextInput, SelectInput, TextArea, PillButton };
const mono = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', letterSpacing: '.04em' };

export const techReviewSkin: ReviewSkin = {
  kit,
  Form: ({ f, data, colors, preview }) => {
    const accent = colors?.accent ?? t.colors.accent;
    return (
      <form onSubmit={f.submit} noValidate className="mx-auto grid w-full max-w-[920px] items-start gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card tone="soft" className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span style={{ ...mono, fontSize: 11, textTransform: 'uppercase', color: colors?.inkMuted ?? t.colors.inkMuted }}>{f.ratingLabel}</span>
            <StarPicker value={f.rating} onChange={f.setRating} color={accent} emptyColor={colors?.border ?? t.colors.border} variant="boxes" size={34} radius={8} gap={6} ink={colors?.accentInk ?? t.colors.accentInk} />
          </div>
          {!f.fields && <>
            <NameField kit={kit} f={f} />
            <ContactField kit={kit} f={f} data={data} />
          </>}
        </Card>
        <div className="flex flex-col gap-5">
          {f.fields ? <SellerFields kit={kit} f={f} data={data} photo={{ muted: t.colors.inkMuted, line: t.colors.border, radius: 8 }} /> : <>
            <AboutField kit={kit} f={f} data={data} />
            <CommentField kit={kit} f={f} data={data} minHeight={130} />
            <ExtraFields kit={kit} f={f} data={data} />
            <PhotosField f={f} data={data} muted={t.colors.inkMuted} line={t.colors.border} radius={8} />
          </>}
          <HoneyPot f={f} />
          <FormError f={f} />
          <SubmitButton kit={kit} f={f} data={data} />
          <PreviewNote show={preview} color={t.colors.inkMuted} />
        </div>
      </form>
    );
  },
  Done: ({ title, text, colors }) => (
    <Card className="mx-auto flex max-w-[520px] flex-col items-start gap-2" >
      <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1" style={{ ...mono, fontSize: 11, textTransform: 'uppercase', background: colors?.accent ?? t.colors.accent, color: colors?.accentInk ?? t.colors.accentInk }}><BadgeCheck size={14} aria-hidden /> OK</span>
      <h3 role="status" className="m-0 text-[22px] font-semibold">{title}</h3>
      <p className="m-0" style={{ color: colors?.inkMuted ?? t.colors.inkMuted }}>{text}</p>
    </Card>
  ),
  Summary: ({ average, count, colors }) => (
    <div className="mx-auto mb-8 flex max-w-[420px] items-center gap-5 rounded-[10px] border p-5" style={{ borderColor: colors?.border ?? t.colors.border }}>
      <span style={{ ...mono, fontSize: 52, fontWeight: 700, lineHeight: 1, letterSpacing: '-.02em' }}>{average.toFixed(1)}</span>
      <span className="flex flex-col gap-2">
        <RatingDisplay value={average} variant="bars" size={22} color={colors?.accent ?? t.colors.accent} emptyColor={colors?.border ?? t.colors.border} />
        <span style={{ ...mono, fontSize: 12, textTransform: 'uppercase', color: colors?.inkMuted ?? t.colors.inkMuted }}>{basedOnText(count)}</span>
      </span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 grid list-none gap-4 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' : '1fr' }}>{children}</ul>
  ),
  Card: ({ review: r, opts, colors }) => (
    <li className="sx-card flex flex-col gap-3 rounded-[10px] border p-4" style={{ borderColor: colors?.border ?? t.colors.border }}>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-md px-2 py-0.5" style={{ ...mono, fontSize: 13, fontWeight: 700, background: colors?.accent ?? t.colors.accent, color: colors?.accentInk ?? t.colors.accentInk }}>{r.rating.toFixed(1)}</span>
        <RatingDisplay value={r.rating} variant="bars" size={16} color={colors?.accent ?? t.colors.accent} emptyColor={colors?.border ?? t.colors.border} />
      </div>
      {r.comment && <p className="m-0 text-[15px] leading-[1.6]">{r.comment}</p>}
      {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-md object-cover" />)}</div>}
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-3" style={{ ...mono, fontSize: 12, borderColor: colors?.border ?? t.colors.border, color: colors?.inkMuted ?? t.colors.inkMuted }}>
        <span style={{ fontWeight: 700, color: colors?.ink ?? t.colors.ink }}>{reviewerName(r)}</span>
        {opts.showVerified && r.verified && <span className="inline-flex items-center gap-1"><BadgeCheck size={13} aria-hidden />{verifiedText()}</span>}
        {opts.showProduct && r.productName && <span>/ {r.productName}</span>}
        {opts.showDate && <span>/ {reviewDate(r.createdAt)}</span>}
      </div>
      {opts.showReply && r.reply && <p className="m-0 rounded-md p-2.5 text-[13px]" style={{ background: colors?.bgAlt ?? t.colors.bgAlt }}><strong>{replyLabel()}:</strong> {r.reply}</p>}
    </li>
  ),
};
