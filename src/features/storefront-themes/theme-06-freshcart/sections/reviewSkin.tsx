/* eslint-disable @typescript-eslint/no-explicit-any -- section colours come from the editor */
import { BadgeCheck, CheckCircle2 } from 'lucide-react';
import { freshcartTheme as t } from '../theme.config';
import { Field, PillButton, SelectInput, TextArea, TextInput } from '../ui/freshcartForm';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton, initialOf } from '../../core/reviews/reviewParts';
import { basedOnText, replyLabel, reviewDate, reviewerName, verifiedText, type ReviewSkin } from '../../core/reviews/reviewSkin';

/**
 * FreshCart: a store-shelf review block. The form is a bordered card with a tinted rating header and a two-column body, the button
 * sits at the end; reviews are plain list rows (avatar, name, stars, text, hairline under) like a product page's review list.
 */
const kit = { Field, TextInput, SelectInput, TextArea, PillButton };
const star = '#F5A524';

export const freshcartReviewSkin: ReviewSkin = {
  kit,
  Form: ({ f, data, colors, preview }) => {
    const accent = colors?.accent ?? t.colors.accent;
    return (
      <form onSubmit={f.submit} noValidate className="mx-auto w-full max-w-[760px] overflow-hidden rounded-lg border bg-white" style={{ borderColor: t.colors.border }}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4" style={{ borderColor: t.colors.border, background: `color-mix(in srgb, ${accent} 8%, white)` }}>
          <span className="text-[15px] font-semibold">{f.ratingLabel}</span>
          <StarPicker value={f.rating} onChange={f.setRating} color={star} emptyColor="#cbd5e1" size={30} gap={2} />
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          {f.fields ? <div className="sm:col-span-2"><SellerFields kit={kit} f={f} data={data} photo={{ muted: t.colors.inkMuted, line: t.colors.border, radius: 8 }} /></div> : <>
            <NameField kit={kit} f={f} />
            <ContactField kit={kit} f={f} data={data} />
            <div className="sm:col-span-2"><AboutField kit={kit} f={f} data={data} /></div>
            <div className="sm:col-span-2"><CommentField kit={kit} f={f} data={data} minHeight={120} /></div>
            <ExtraFields kit={kit} f={f} data={data} />
            <div className="sm:col-span-2"><PhotosField f={f} data={data} muted={t.colors.inkMuted} line={t.colors.border} radius={8} /></div>
          </>}
          <HoneyPot f={f} />
          <div className="flex flex-col gap-3 sm:col-span-2">
            <FormError f={f} />
            <div className="flex justify-end"><SubmitButton kit={kit} f={f} data={data} full={false} /></div>
            <PreviewNote show={preview} color={t.colors.inkMuted} />
          </div>
        </div>
      </form>
    );
  },
  Done: ({ title, text, colors }) => (
    <div role="status" className="mx-auto flex max-w-[560px] items-start gap-4 rounded-lg border p-6" style={{ borderColor: t.colors.border, background: `color-mix(in srgb, ${colors?.accent ?? t.colors.accent} 6%, white)` }}>
      <CheckCircle2 size={30} color={colors?.accent ?? t.colors.accent} aria-hidden className="shrink-0" />
      <div><h3 className="m-0 mb-1 text-[18px] font-semibold">{title}</h3><p className="m-0 text-[14px]" style={{ color: t.colors.inkMuted }}>{text}</p></div>
    </div>
  ),
  Summary: ({ average, count }) => (
    <div className="mx-auto mb-6 flex max-w-[760px] items-center gap-4 rounded-lg border bg-white p-4" style={{ borderColor: t.colors.border }}>
      <span className="text-[36px] font-bold leading-none">{average.toFixed(1)}</span>
      <span className="flex flex-col gap-0.5"><RatingDisplay value={average} size={18} color={star} emptyColor="#cbd5e1" /><span className="text-[13px]" style={{ color: t.colors.inkMuted }}>{basedOnText(count)}</span></span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 mx-auto grid max-w-[1100px] list-none gap-x-10 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' : 'minmax(0, 760px)', justifyContent: 'center' }}>{children}</ul>
  ),
  Card: ({ review: r, opts, colors, extra }) => {
    const accent = colors?.accent ?? t.colors.accent;
    return (
      <li className="flex gap-4 border-b py-5" style={{ borderColor: t.colors.border }}>
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full text-[17px] font-semibold" style={{ background: `color-mix(in srgb, ${accent} 14%, white)`, color: accent }}>{initialOf(r.name)}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[15px] font-semibold">{reviewerName(r)}</span>
            {opts.showDate && <span className="text-[12.5px]" style={{ color: t.colors.inkMuted }}>{reviewDate(r.createdAt)}</span>}
          </div>
          <RatingDisplay value={r.rating} size={15} color={star} emptyColor="#cbd5e1" />
          {r.comment && <p className="m-0 text-[14.5px] leading-[1.65]" style={{ color: '#374151' }}>{r.comment}</p>}
          {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-md object-cover" />)}</div>}
          {extra}
          <div className="flex flex-wrap items-center gap-x-3 text-[12.5px]" style={{ color: t.colors.inkMuted }}>
            {opts.showVerified && r.verified && <span className="inline-flex items-center gap-1" style={{ color: accent }}><BadgeCheck size={14} aria-hidden />{verifiedText()}</span>}
            {opts.showProduct && r.productName && <span>{r.productName}</span>}
          </div>
          {opts.showReply && r.reply && <p className="m-0 mt-1 rounded-md bg-gray-50 p-3 text-[13px]"><strong>{replyLabel()}:</strong> {r.reply}</p>}
        </div>
      </li>
    );
  },
};
