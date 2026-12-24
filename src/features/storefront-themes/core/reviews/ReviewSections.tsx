/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON and each theme hands over its own colour set */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Star, X } from 'lucide-react';
import { tt } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { Section } from '@/api/services/storefrontTypes';
import { apiGetPublicReviews, type PublicReview } from '@/api/services/publicReviews';
import { useInlineEditActive } from '../../inlineEdit';
import { readableOn } from '../contact/contactCard';
import type { SectionShellComponent } from '../contact/ContactSections';
import { activeLocale } from '../locale';
import { MAX_REVIEW_PHOTOS, useReviewLinkForm } from './useReviewLinkForm';

/**
 * The two review sections, shared by every theme: a theme hands over its own section shell and colours, so the form and the
 * cards follow the theme's fonts and the seller's colours (everything inherits). The classes `sx-card` / `sx-h2` are the markers
 * each theme already restyles.
 */
interface Props { section: Section; colors: any; Shell: SectionShellComponent; displayFont?: string }

const INK = (c: any) => c?.ink ?? 'inherit';
const MUTED = (c: any) => c?.inkMuted ?? 'inherit';
const LINE = (c: any) => c?.border ?? 'rgba(127,127,127,.35)';

function Stars({ value, size = 18, color }: { value: number; size?: number; color: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} fill={n <= Math.round(value) ? color : 'none'} color={color} strokeWidth={1.6} />)}
    </span>
  );
}

// ── The form ──────────────────────────────────────────────────────────────

export function ReviewFormSection({ section, colors, Shell, displayFont }: Props) {
  const { store } = useStorefront();
  const preview = useInlineEditActive();
  const f = useReviewLinkForm(store.storeId, preview);
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const accent = colors?.accent ?? '#111';
  const s = section.settings ?? {};

  // After sending, a seller can send the person on to another page (an https address checked by the server).
  const redirect = f.result?.redirectUrl;
  useEffect(() => {
    if (!redirect) return;
    const t = window.setTimeout(() => { window.location.assign(redirect); }, 2500);
    return () => window.clearTimeout(t);
  }, [redirect]);

  const field: CSSProperties = {
    width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 10, border: `1px solid ${LINE(colors)}`,
    background: 'transparent', color: INK(colors), font: 'inherit', fontSize: 16,
  };
  const label: CSSProperties = { display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 600, color: INK(colors) };

  let body: ReactNode;
  if (f.state.phase === 'loading') {
    body = <p className="m-0 text-center" style={{ color: MUTED(colors) }}><Loader2 className="inline animate-spin" size={18} aria-hidden /> <span className="sr-only">{tt('common.loading', 'Loading…')}</span></p>;
  } else if (f.state.phase === 'error') {
    body = (
      <div role="alert" className="text-center">
        <p className="m-0 mb-3" style={{ color: MUTED(colors) }}>{f.state.message}</p>
        <button type="button" onClick={f.retry} className="cursor-pointer rounded-[10px] border px-4 py-2" style={{ borderColor: LINE(colors), background: 'transparent', color: INK(colors), font: 'inherit' }}>{tt('common.tryAgain', 'Try again')}</button>
      </div>
    );
  } else if (f.state.phase === 'closed') {
    body = <p className="m-0 text-center" style={{ color: MUTED(colors) }}>{tt('reviewLink.closed', '{{store}} is not collecting reviews right now.', { store: f.state.storeName })}</p>;
  } else if (f.status === 'done' && f.result) {
    body = (
      <div role="status" className="flex flex-col items-center gap-2 text-center">
        <CheckCircle2 size={40} color={accent} aria-hidden />
        <h3 className="m-0 text-[22px] font-semibold" style={{ fontFamily: displayFont, color: INK(colors) }}>{f.result.thankYouTitle}</h3>
        <p className="m-0 max-w-[46ch]" style={{ color: MUTED(colors) }}>{f.result.thankYouText}</p>
      </div>
    );
  } else {
    const { form, products, order } = f.state.data;
    const reviewedHere = new Set(order?.reviewedProductIds ?? []);
    const showProducts = products.length > 0 && (form.askProduct || !!order);
    const contactLabel = form.contactMode === 'email' ? tt('reviewLink.email', 'Email') : form.contactMode === 'phone' ? tt('reviewLink.phone', 'Phone number') : tt('reviewLink.emailOrPhone', 'Email or phone number');
    body = (
      <form onSubmit={f.submit} noValidate className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
        <div role="radiogroup" aria-label={tt('reviewLink.rating', 'Your rating')}>
          <span style={label}>{tt('reviewLink.rating', 'Your rating')}</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" role="radio" aria-checked={f.rating === n} aria-label={tt('reviewLink.starsN', '{{n}} stars', { n })}
                onClick={() => f.setRating(n)} className="cursor-pointer border-0 bg-transparent p-1" style={{ lineHeight: 0 }}>
                <Star size={34} fill={n <= f.rating ? accent : 'none'} color={accent} strokeWidth={1.5} aria-hidden />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-name`} style={label}>{tt('reviewLink.name', 'Your name')}</label>
          <input id={`${uid}-name`} style={field} value={f.name} maxLength={60} autoComplete="name" onChange={e => f.setName(e.target.value)} />
        </div>

        {!order && (
          <div>
            <label htmlFor={`${uid}-contact`} style={label}>{contactLabel}</label>
            <input id={`${uid}-contact`} style={field} value={f.contact} maxLength={120} autoComplete={form.contactMode === 'phone' ? 'tel' : 'email'} inputMode={form.contactMode === 'phone' ? 'tel' : 'email'} onChange={e => f.setContact(e.target.value)} />
            <p className="m-0 mt-1 text-[12.5px]" style={{ color: MUTED(colors) }}>{tt('reviewLink.contactNote', 'Only the store sees this. It is not shown with your review.')}</p>
          </div>
        )}

        {showProducts && (
          <div>
            <label htmlFor={`${uid}-product`} style={label}>{tt('reviewLink.about', 'What is your review about?')}</label>
            <select id={`${uid}-product`} style={field} value={f.productId} onChange={e => f.setProductId(e.target.value)}>
              <option value="">{tt('reviewLink.aboutStore', 'The store')}</option>
              {products.map(p => <option key={p.id} value={p.id} disabled={reviewedHere.has(p.id)}>{p.name}{reviewedHere.has(p.id) ? ` — ${tt('reviewLink.alreadyReviewed', 'already reviewed')}` : ''}</option>)}
            </select>
          </div>
        )}

        {form.askComment && (
          <div>
            <label htmlFor={`${uid}-comment`} style={label}>{tt('reviewLink.comment', 'Your review')}{form.commentRequired ? '' : ` (${tt('reviewLink.optional', 'optional')})`}</label>
            <textarea id={`${uid}-comment`} style={{ ...field, minHeight: 110, resize: 'vertical' }} value={f.comment} maxLength={2000} onChange={e => f.setComment(e.target.value)} />
          </div>
        )}

        {form.extraQuestions.map(q => (
          <div key={q.id}>
            <label htmlFor={`${uid}-${q.id}`} style={label}>{q.label}{q.required ? '' : ` (${tt('reviewLink.optional', 'optional')})`}</label>
            <input id={`${uid}-${q.id}`} style={field} value={f.answers[q.id] ?? ''} maxLength={500} onChange={e => f.setAnswer(q.id, e.target.value)} />
          </div>
        ))}

        {form.askPhotos && (
          <div>
            <span style={label}>{tt('reviewLink.photos', 'Photos')} ({tt('reviewLink.optional', 'optional')})</span>
            <div className="flex flex-wrap gap-2">
              {f.photos.map(p => (
                <div key={p.id} className="relative size-[72px] overflow-hidden rounded-[10px] border" style={{ borderColor: LINE(colors) }}>
                  {p.url ? <img src={p.url} alt={p.name} className="size-full object-cover" /> : (
                    <div className="flex size-full items-center justify-center text-center text-[10px]" style={{ color: p.error ? '#b42318' : MUTED(colors) }}>
                      {p.uploading ? <Loader2 className="animate-spin" size={18} aria-label={tt('common.loading', 'Loading…')} /> : p.error}
                    </div>
                  )}
                  <button type="button" onClick={() => f.removePhoto(p.id)} aria-label={tt('reviewLink.removePhoto', 'Remove {{name}}', { name: p.name })}
                    className="absolute end-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 text-white"><X size={12} aria-hidden /></button>
                </div>
              ))}
              {f.photos.length < MAX_REVIEW_PHOTOS && (
                <button type="button" onClick={() => fileRef.current?.click()} aria-label={tt('reviewLink.addPhoto', 'Add a photo')}
                  className="flex size-[72px] cursor-pointer items-center justify-center rounded-[10px] border border-dashed bg-transparent" style={{ borderColor: LINE(colors), color: MUTED(colors) }}><ImagePlus size={22} aria-hidden /></button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => { if (e.target.files) void f.addPhotos(e.target.files); e.target.value = ''; }} />
          </div>
        )}

        {/* The bot trap: people never see or fill it. */}
        <div aria-hidden style={{ position: 'absolute', insetInlineStart: -9999, width: 1, height: 1, overflow: 'hidden' }}>
          <label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={e => f.setWebsite(e.target.value)} /></label>
        </div>

        {f.error && <p role="alert" className="m-0 text-[14px]" style={{ color: '#b42318' }}>{f.error}</p>}
        <button type="submit" disabled={f.status === 'sending'} className="cursor-pointer rounded-[10px] border-0 px-6 py-3 text-[16px] font-semibold disabled:opacity-60"
          style={{ background: accent, color: readableOn(accent), font: 'inherit', fontWeight: 600 }}>
          {f.status === 'sending' ? tt('reviewLink.sending', 'Sending…') : form.buttonText}
        </button>
        {preview && <p className="m-0 text-center text-[12.5px]" style={{ color: MUTED(colors) }}>{tt('reviewLink.previewNote', 'This is a preview. Nothing is sent from here.')}</p>}
      </form>
    );
  }

  return (
    <Shell colors={colors} heading={s.heading} align="center">
      {s.intro && <p className="mx-auto mb-6 max-w-[56ch] text-center" style={{ color: MUTED(colors) }}>{s.intro}</p>}
      {body}
    </Shell>
  );
}

// ── The reviews the seller chose to show ──────────────────────────────────

const dateText = (iso: string) => { try { return new Intl.DateTimeFormat(activeLocale(), { dateStyle: 'medium' }).format(new Date(iso)); } catch { return ''; } };

export function LiveReviewsSection({ section, colors, Shell }: Props) {
  const { store } = useStorefront();
  const editing = useInlineEditActive();
  const s = section.settings ?? {};
  const [data, setData] = useState<{ stats: { count: number; average: number }; reviews: PublicReview[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const accent = colors?.accent ?? '#111';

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

  const grid = s.layout !== 'list';
  return (
    <Shell colors={colors} heading={s.heading} align="center">
      {s.showSummary !== false && data && data.stats.count > 0 && (
        <div className="mb-8 flex flex-col items-center gap-1 text-center">
          <span className="text-[40px] font-semibold leading-none" style={{ color: INK(colors) }}>{data.stats.average.toFixed(1)}</span>
          <Stars value={data.stats.average} size={20} color={accent} />
          <span className="text-[14px]" style={{ color: MUTED(colors) }}>{tt('reviewLink.basedOn', 'Based on {{count}} reviews', { count: data.stats.count })}</span>
        </div>
      )}
      <ul className="m-0 grid list-none gap-4 p-0" style={{ gridTemplateColumns: grid ? 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' : '1fr' }}>
        {reviews.map(r => (
          <li key={r.id} className="sx-card flex flex-col gap-2 rounded-[14px] border p-5" style={{ borderColor: LINE(colors) }}>
            <Stars value={r.rating} color={accent} />
            {r.comment && <p className="m-0 text-[15px] leading-[1.6]" style={{ color: INK(colors) }}>{r.comment}</p>}
            {r.media.length > 0 && (
              <div className="flex flex-wrap gap-2">{r.media.slice(0, 4).map(m => <img key={m} src={m} alt="" loading="lazy" className="size-16 rounded-lg object-cover" />)}</div>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]" style={{ color: MUTED(colors) }}>
              <span className="font-semibold" style={{ color: INK(colors) }}>{r.name || tt('reviewLink.anonymous', 'Anonymous')}</span>
              {s.showVerified !== false && r.verified && <span>· {tt('reviewLink.verified', 'Verified purchase')}</span>}
              {s.showProduct !== false && r.productName && <span>· {r.productName}</span>}
              {s.showDate !== false && <span>· {dateText(r.createdAt)}</span>}
            </div>
            {s.showReply !== false && r.reply && (
              <p className="m-0 border-s-2 ps-3 text-[13.5px]" style={{ borderColor: LINE(colors), color: MUTED(colors) }}>
                <strong style={{ color: INK(colors) }}>{tt('reviewLink.storeReply', 'Reply from the store')}:</strong> {r.reply}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Shell>
  );
}
