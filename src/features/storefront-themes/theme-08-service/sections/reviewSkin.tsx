/* eslint-disable @typescript-eslint/no-explicit-any -- section colours come from the editor */
import { Quote, ShieldCheck } from 'lucide-react';
import { tt } from '@/utils/tStatic';
import { Field, PillButton, SelectInput, TextArea, TextInput } from '../ui/svcForm';
import { AboutField, CommentField, ContactField, ExtraFields, FormError, HoneyPot, NameField, PhotosField, PreviewNote, SellerFields, RatingDisplay, StarPicker, SubmitButton, initialOf } from '../../core/reviews/reviewParts';
import { basedOnText, replyLabel, reviewDate, reviewerName, verifiedText, type ReviewSkin } from '../../core/reviews/reviewSkin';

/**
 * Service: two soft panels. A dark navy panel on the left holds the rating (lime stars) and the privacy note, a white panel on the
 * right holds the questions; reviews are rounded cards with a lime avatar and a lime quote mark.
 */
const kit = { Field, TextInput, SelectInput, TextArea, PillButton };
const INK = 'var(--sv-ink, #0B1B3A)';
const LIME = 'var(--sv-lime, #C6F36B)';
const LIME_INK = 'var(--sv-lime-ink, #0B1B3A)';
const R = 'var(--sv-r-lg, 24px)';

export const serviceReviewSkin: ReviewSkin = {
  kit,
  Form: ({ f, data, preview }) => (
    <form onSubmit={f.submit} noValidate className="mx-auto grid w-full max-w-[940px] gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start">
      <div className="flex flex-col gap-4 p-7 text-white md:sticky md:top-6" style={{ background: INK, borderRadius: R }}>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: LIME, color: LIME_INK }}>★ {f.ratingLabel}</span>
        <StarPicker value={f.rating} onChange={f.setRating} color={LIME} emptyColor="rgba(255,255,255,.4)" size={36} gap={4} />
        {!data.order && (!f.fields || f.fields.some(q => q.id === 'rv_contact')) && <p className="m-0 mt-2 flex items-start gap-2 text-[13px]" style={{ color: 'rgba(255,255,255,.75)' }}><ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden />{tt('reviewLink.contactNote', 'Only the store sees this. It is not shown with your review.')}</p>}
      </div>
      <div className="flex flex-col gap-4 border bg-white p-7" style={{ borderRadius: R, borderColor: 'rgba(11,27,58,.12)' }}>
        {f.fields ? <SellerFields kit={kit} f={f} data={data} photo={{ muted: '#5b6783', line: 'rgba(11,27,58,.2)', radius: 14 }} /> : <>
          <div className="grid gap-4 sm:grid-cols-2">
            <NameField kit={kit} f={f} />
            <ContactField kit={kit} f={f} data={data} />
          </div>
          <AboutField kit={kit} f={f} data={data} />
          <CommentField kit={kit} f={f} data={data} minHeight={120} />
          <ExtraFields kit={kit} f={f} data={data} />
          <PhotosField f={f} data={data} muted="#5b6783" line="rgba(11,27,58,.2)" radius={14} />
        </>}
        <HoneyPot f={f} />
        <FormError f={f} />
        <SubmitButton kit={kit} f={f} data={data} />
        <PreviewNote show={preview} color="#5b6783" />
      </div>
    </form>
  ),
  Done: ({ title, text }) => (
    <div role="status" className="mx-auto flex max-w-[520px] flex-col items-start gap-3 p-8 text-white" style={{ background: INK, borderRadius: R }}>
      <span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: LIME, color: LIME_INK }}>★ ★ ★ ★ ★</span>
      <h3 className="m-0 text-[24px] font-bold">{title}</h3>
      <p className="m-0" style={{ color: 'rgba(255,255,255,.78)' }}>{text}</p>
    </div>
  ),
  Summary: ({ average, count }) => (
    <div className="mx-auto mb-8 flex w-fit flex-wrap items-center justify-center gap-3">
      <span className="rounded-full px-4 py-1.5 text-[22px] font-bold" style={{ background: LIME, color: LIME_INK }}>{average.toFixed(1)} ★</span>
      <span className="text-[14px]" style={{ color: '#5b6783' }}>{basedOnText(count)}</span>
    </div>
  ),
  List: ({ children, grid }) => (
    <ul className="m-0 grid list-none gap-4 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' : '1fr' }}>{children}</ul>
  ),
  Card: ({ review: r, opts }) => (
    <li className="sx-card relative flex flex-col gap-3 border bg-white p-6" style={{ borderRadius: R, borderColor: 'rgba(11,27,58,.12)' }}>
      <Quote aria-hidden size={30} className="absolute end-5 top-5" style={{ color: LIME, fill: LIME }} />
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-11 items-center justify-center rounded-full text-[17px] font-bold" style={{ background: LIME, color: LIME_INK }}>{initialOf(r.name)}</span>
        <div className="flex flex-col"><span className="text-[15px] font-bold">{reviewerName(r)}</span>{opts.showDate && <span className="text-[12px]" style={{ color: '#5b6783' }}>{reviewDate(r.createdAt)}</span>}</div>
      </div>
      <RatingDisplay value={r.rating} size={16} color={INK} />
      {r.comment && <p className="m-0 text-[15px] leading-[1.6]">{r.comment}</p>}
      {r.media.length > 0 && <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-xl object-cover" />)}</div>}
      <div className="mt-auto flex flex-wrap gap-2 text-[12px] font-semibold">
        {opts.showVerified && r.verified && <span className="rounded-full px-2.5 py-1" style={{ background: 'rgba(198,243,107,.55)', color: LIME_INK }}>{verifiedText()}</span>}
        {opts.showProduct && r.productName && <span className="rounded-full px-2.5 py-1" style={{ background: '#eef1f6', color: '#33415f' }}>{r.productName}</span>}
      </div>
      {opts.showReply && r.reply && <p className="m-0 rounded-2xl p-3.5 text-[13.5px]" style={{ background: '#f3f5f9' }}><strong>{replyLabel()}:</strong> {r.reply}</p>}
    </li>
  ),
};
