/* eslint-disable @typescript-eslint/no-explicit-any -- each theme hands over its own colour set */
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { ImagePlus, Loader2, Star, X } from 'lucide-react';
import { tt } from '@/utils/tStatic';
import type { PublicReviewForm } from '@/api/services/publicReviews';
import { MAX_REVIEW_PHOTOS, type useReviewLinkForm } from './useReviewLinkForm';
import type { FormKit } from './reviewKit';

/**
 * Building blocks every theme's review skin arranges in its OWN layout: the rating picker, each question, the photo picker, the bot
 * trap and the send button. The wording and the rules live here once; the look comes from the theme's form kit and the skin.
 */
export type ReviewFormApi = ReturnType<typeof useReviewLinkForm>;
export type ReadyData = Extract<PublicReviewForm, { enabled: true }>;

// ── Rating ────────────────────────────────────────────────────────────────

interface PickerProps {
  value: number; onChange: (n: number) => void; color: string; emptyColor?: string; size?: number;
  /** `stars` = the five stars, `boxes` = five numbered squares (radius via `radius`). */
  variant?: 'stars' | 'boxes'; radius?: number; gap?: number; thin?: boolean; ink?: string;
}
export function StarPicker({ value, onChange, color, emptyColor, size = 34, variant = 'stars', radius = 8, gap = 4, thin, ink }: PickerProps) {
  return (
    <div role="radiogroup" aria-label={tt('reviewLink.rating', 'Your rating')} className="flex flex-wrap" style={{ gap }}>
      {[1, 2, 3, 4, 5].map(n => {
        const on = n <= value;
        const label = tt('reviewLink.starsN', '{{n}} stars', { n });
        return variant === 'stars' ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={label} onClick={() => onChange(n)} className="cursor-pointer border-0 bg-transparent p-1" style={{ lineHeight: 0 }}>
            <Star size={size} fill={on ? color : 'none'} color={on ? color : emptyColor ?? color} strokeWidth={thin ? 1.1 : 1.5} aria-hidden />
          </button>
        ) : (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={label} onClick={() => onChange(n)} className="cursor-pointer font-semibold"
            style={{ width: size + 8, height: size + 8, borderRadius: radius, border: `1px solid ${on ? color : emptyColor ?? color}`, background: on ? color : 'transparent', color: on ? ink ?? '#fff' : emptyColor ?? color, font: 'inherit', fontWeight: 600, fontSize: Math.round(size / 2.2) }}>
            <span aria-hidden>{n}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A finished rating: stars, or five small bars (a precise, instrument-like look). */
export function RatingDisplay({ value, color, emptyColor, size = 16, variant = 'stars' }: { value: number; color: string; emptyColor?: string; size?: number; variant?: 'stars' | 'bars' }) {
  const rounded = Math.round(value);
  if (variant === 'bars') {
    return (
      <span className="inline-flex items-center gap-[3px]" aria-hidden>
        {[1, 2, 3, 4, 5].map(n => <span key={n} style={{ width: size * 1.1, height: Math.max(4, size / 4), borderRadius: 2, background: n <= rounded ? color : emptyColor ?? 'rgba(127,127,127,.3)' }} />)}
      </span>
    );
  }
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} fill={n <= rounded ? color : 'none'} color={n <= rounded ? color : emptyColor ?? color} strokeWidth={1.6} />)}
    </span>
  );
}

// ── Questions ─────────────────────────────────────────────────────────────

const opt = () => ` (${tt('reviewLink.optional', 'optional')})`;

export function NameField({ kit, f }: { kit: FormKit; f: ReviewFormApi }) {
  return <kit.Field label={tt('reviewLink.name', 'Your name')}>{p => <kit.TextInput {...p} value={f.name} maxLength={60} autoComplete="name" onChange={e => f.setName(e.target.value)} />}</kit.Field>;
}

/** Nothing for an order link: the order already says who it is. */
export function ContactField({ kit, f, data }: { kit: FormKit; f: ReviewFormApi; data: ReadyData }) {
  if (data.order) return null;
  const mode = data.form.contactMode;
  const label = mode === 'email' ? tt('reviewLink.email', 'Email') : mode === 'phone' ? tt('reviewLink.phone', 'Phone number') : tt('reviewLink.emailOrPhone', 'Email or phone number');
  return (
    <kit.Field label={label} hint={tt('reviewLink.contactNote', 'Only the store sees this. It is not shown with your review.')}>
      {p => <kit.TextInput {...p} value={f.contact} maxLength={120} autoComplete={mode === 'phone' ? 'tel' : 'email'} inputMode={mode === 'phone' ? 'tel' : 'email'} onChange={e => f.setContact(e.target.value)} />}
    </kit.Field>
  );
}

export function AboutField({ kit, f, data }: { kit: FormKit; f: ReviewFormApi; data: ReadyData }) {
  const { form, products, order } = data;
  if (!(products.length > 0 && (form.askProduct || !!order))) return null;
  const reviewedHere = new Set(order?.reviewedProductIds ?? []);
  return (
    <kit.Field label={tt('reviewLink.about', 'What is your review about?')}>
      {p => (
        <kit.SelectInput {...p} value={f.productId} onChange={e => f.setProductId(e.target.value)}>
          <option value="">{tt('reviewLink.aboutStore', 'The store')}</option>
          {products.map(pr => <option key={pr.id} value={pr.id} disabled={reviewedHere.has(pr.id)}>{pr.name}{reviewedHere.has(pr.id) ? ` — ${tt('reviewLink.alreadyReviewed', 'already reviewed')}` : ''}</option>)}
        </kit.SelectInput>
      )}
    </kit.Field>
  );
}

export function CommentField({ kit, f, data, minHeight }: { kit: FormKit; f: ReviewFormApi; data: ReadyData; minHeight?: number }) {
  if (!data.form.askComment) return null;
  return (
    <kit.Field label={`${tt('reviewLink.comment', 'Your review')}${data.form.commentRequired ? '' : opt()}`}>
      {p => <kit.TextArea {...p} style={minHeight ? { minHeight } : undefined} value={f.comment} maxLength={2000} onChange={e => f.setComment(e.target.value)} />}
    </kit.Field>
  );
}

export function ExtraFields({ kit, f, data }: { kit: FormKit; f: ReviewFormApi; data: ReadyData }) {
  return (
    <>
      {data.form.extraQuestions.map(q => (
        <kit.Field key={q.id} label={`${q.label}${q.required ? '' : opt()}`}>
          {p => <kit.TextInput {...p} value={f.answers[q.id] ?? ''} maxLength={500} onChange={e => f.setAnswer(q.id, e.target.value)} />}
        </kit.Field>
      ))}
    </>
  );
}

export function PhotosField({ f, data, color, muted, line, radius = 10, labelStyle }: { f: ReviewFormApi; data: ReadyData; color?: string; muted?: string; line?: string; radius?: number; labelStyle?: CSSProperties }) {
  const fileRef = useRef<HTMLInputElement>(null);
  if (!data.form.askPhotos) return null;
  const border = line ?? 'rgba(127,127,127,.35)';
  return (
    <div>
      <span style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 600, color, ...labelStyle }}>{tt('reviewLink.photos', 'Photos')}{opt()}</span>
      <div className="flex flex-wrap gap-2">
        {f.photos.map(p => (
          <div key={p.id} className="relative size-[72px] overflow-hidden border" style={{ borderColor: border, borderRadius: radius }}>
            {p.url ? <img src={p.url} alt={p.name} className="size-full object-cover" /> : (
              <div className="flex size-full items-center justify-center text-center text-[10px]" style={{ color: p.error ? '#b42318' : muted }}>
                {p.uploading ? <Loader2 className="animate-spin" size={18} aria-label={tt('common.loading', 'Loading…')} /> : p.error}
              </div>
            )}
            <button type="button" onClick={() => f.removePhoto(p.id)} aria-label={tt('reviewLink.removePhoto', 'Remove {{name}}', { name: p.name })}
              className="absolute end-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 text-white"><X size={12} aria-hidden /></button>
          </div>
        ))}
        {f.photos.length < MAX_REVIEW_PHOTOS && (
          <button type="button" onClick={() => fileRef.current?.click()} aria-label={tt('reviewLink.addPhoto', 'Add a photo')}
            className="flex size-[72px] cursor-pointer items-center justify-center border border-dashed bg-transparent" style={{ borderColor: border, color: muted, borderRadius: radius }}><ImagePlus size={22} aria-hidden /></button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => { if (e.target.files) void f.addPhotos(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

/** The bot trap: people never see or fill it. */
export function HoneyPot({ f }: { f: ReviewFormApi }) {
  return (
    <div aria-hidden style={{ position: 'absolute', insetInlineStart: -9999, width: 1, height: 1, overflow: 'hidden' }}>
      <label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => f.setWebsite(e.target.value)} /></label>
    </div>
  );
}

export function FormError({ f }: { f: ReviewFormApi }) {
  return f.error ? <p role="alert" className="m-0 text-[14px]" style={{ color: '#b42318' }}>{f.error}</p> : null;
}

export function SubmitButton({ kit, f, data, full = true }: { kit: FormKit; f: ReviewFormApi; data: ReadyData; full?: boolean }) {
  const sending = f.status === 'sending';
  return <kit.PillButton type="submit" full={full} disabled={sending} loading={sending}>{sending ? tt('reviewLink.sending', 'Sending…') : data.form.buttonText}</kit.PillButton>;
}

export function PreviewNote({ show, color }: { show: boolean; color?: string }): ReactNode {
  return show ? <p className="m-0 text-center text-[12.5px]" style={{ color }}>{tt('reviewLink.previewNote', 'This is a preview. Nothing is sent from here.')}</p> : null;
}

/** First letter of a name for an avatar circle. */
export const initialOf = (name: string) => (name.trim().charAt(0) || '?').toUpperCase();
