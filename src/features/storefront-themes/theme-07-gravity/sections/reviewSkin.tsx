/* eslint-disable @typescript-eslint/no-explicit-any -- section colours come from the editor */
import type { CSSProperties } from 'react';
import { Quote } from 'lucide-react';
import { gravityTheme as t } from '../theme.config';
import { Field, PillButton, SelectInput, TextArea, TextInput } from '../ui/gravityForm';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton } from '../../core/reviews/reviewParts';
import { basedOnText, replyLabel, reviewDate, reviewerName, verifiedText, type ReviewSkin } from '../../core/reviews/reviewSkin';

/**
 * Gravity: sharp corners and glass. The form is a frosted panel with numbered square rating keys; reviews are frosted panels with a
 * huge light quote mark and spaced capitals for the name; the summary is one giant thin number.
 */
const kit = { Field, TextInput, SelectInput, TextArea, PillButton };
const tracked = { fontSize: 11.5, letterSpacing: '.14em', textTransform: 'uppercase' as const };
const glass = (ink: string): CSSProperties => ({
  background: `color-mix(in srgb, ${ink} 6%, transparent)`, border: `1px solid color-mix(in srgb, ${ink} 16%, transparent)`,
  backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', borderRadius: 0,
});

export const gravityReviewSkin: ReviewSkin = {
  kit,
  Form: ({ f, data, colors, preview }) => {
    const ink = colors?.ink ?? t.colors.ink;
    return (
      <form onSubmit={f.submit} noValidate className="mx-auto flex w-full max-w-[780px] flex-col gap-6" style={{ ...glass(ink), padding: 'clamp(22px, 4vw, 52px)' }}>
        <div className="flex flex-col gap-3">
          <span style={{ ...tracked, color: colors?.inkMuted ?? t.colors.inkMuted }}>{f.ratingLabel}</span>
          <StarPicker value={f.rating} onChange={f.setRating} color={colors?.accent ?? ink} emptyColor={`color-mix(in srgb, ${ink} 35%, transparent)`} variant="boxes" size={38} radius={0} gap={8} ink={colors?.accentInk ?? t.colors.accentInk} />
        </div>
        {f.fields ? <SellerFields kit={kit} f={f} data={data} photo={{ muted: t.colors.inkMuted, line: `color-mix(in srgb, ${ink} 25%, transparent)`, radius: 0 }} /> : <>
          <div className="grid gap-6 sm:grid-cols-2">
            <NameField kit={kit} f={f} />
            <ContactField kit={kit} f={f} data={data} />
          </div>
          <AboutField kit={kit} f={f} data={data} />
          <CommentField kit={kit} f={f} data={data} minHeight={130} />
          <ExtraFields kit={kit} f={f} data={data} />
          <PhotosField f={f} data={data} muted={t.colors.inkMuted} line={`color-mix(in srgb, ${ink} 25%, transparent)`} radius={0} />
        </>}
        <HoneyPot f={f} />
        <FormError f={f} />
        <SubmitButton kit={kit} f={f} data={data} />
        <PreviewNote show={preview} color={t.colors.inkMuted} />
      </form>
    );
  },
  Done: ({ title, text, colors }) => (
    <div role="status" className="mx-auto flex max-w-[620px] flex-col items-center gap-4 text-center" style={{ ...glass(colors?.ink ?? t.colors.ink), padding: 'clamp(28px, 5vw, 64px)' }}>
      <span style={{ fontSize: 56, fontWeight: 200, lineHeight: 1 }} aria-hidden>✓</span>
      <h3 className="m-0" style={{ fontSize: 30, fontWeight: 300 }}>{title}</h3>
      <p className="m-0" style={{ color: colors?.inkMuted ?? t.colors.inkMuted }}>{text}</p>
    </div>
  ),
  Summary: ({ average, count, colors }) => (
    <div className="mb-10 flex flex-wrap items-end justify-center gap-x-8 gap-y-2">
      <span style={{ fontSize: 'clamp(64px, 11vw, 120px)', fontWeight: 200, lineHeight: 0.95 }}>{average.toFixed(1)}</span>
      <span className="flex flex-col gap-2 pb-2">
        <RatingDisplay value={average} size={18} color={colors?.accent ?? colors?.ink ?? t.colors.ink} />
        <span style={{ ...tracked, color: colors?.inkMuted ?? t.colors.inkMuted }}>{basedOnText(count)}</span>
      </span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 grid list-none gap-5 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))' : '1fr' }}>{children}</ul>
  ),
  Card: ({ review: r, opts, colors, extra }) => {
    const ink = colors?.ink ?? t.colors.ink;
    const muted = colors?.inkMuted ?? t.colors.inkMuted;
    return (
      <li className="sx-card relative flex flex-col gap-4" style={{ ...glass(ink), padding: 28 }}>
        <Quote aria-hidden size={34} strokeWidth={1} style={{ opacity: 0.35 }} />
        {r.comment && <p className="m-0 text-[17px] leading-[1.65]" style={{ fontWeight: 300 }}>{r.comment}</p>}
        {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 object-cover" />)}</div>}
        {extra}
        <div className="mt-auto flex flex-col gap-2 border-t pt-4" style={{ borderColor: `color-mix(in srgb, ${ink} 16%, transparent)` }}>
          <div className="flex items-center justify-between gap-3">
            <span style={{ ...tracked, fontWeight: 600 }}>{reviewerName(r)}</span>
            <RatingDisplay value={r.rating} size={13} color={colors?.accent ?? ink} />
          </div>
          <div className="flex flex-wrap gap-x-3 text-[12px]" style={{ color: muted }}>
            {opts.showVerified && r.verified && <span>{verifiedText()}</span>}
            {opts.showProduct && r.productName && <span>{r.productName}</span>}
            {opts.showDate && <span>{reviewDate(r.createdAt)}</span>}
          </div>
          {opts.showReply && r.reply && <p className="m-0 text-[13px]" style={{ color: muted }}><strong style={{ color: ink, fontWeight: 600 }}>{replyLabel()}:</strong> {r.reply}</p>}
        </div>
      </li>
    );
  },
};
