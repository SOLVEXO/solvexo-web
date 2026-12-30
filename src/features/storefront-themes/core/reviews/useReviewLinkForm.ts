import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { tt } from '@/utils/tStatic';
import {
  apiGetPublicReviewForm, apiSubmitLinkReview, apiUploadReviewPhoto,
  type LinkReviewResult, type PublicReviewForm,
} from '@/api/services/publicReviews';
import { CORE_DEFAULTS, type CoreId, type ReviewField } from './reviewFields';

export const MAX_REVIEW_PHOTOS = 4;

export interface ReviewPhoto { id: string; name: string; url?: string; uploading?: boolean; error?: string }

type Loaded = Extract<PublicReviewForm, { enabled: true }>;

const errText = (e: unknown, fallback: string): string => {
  const m = (e as { response?: { data?: { message?: unknown } }; message?: string } | null);
  const msg = m?.response?.data?.message ?? m?.message;
  return typeof msg === 'string' && msg ? msg : Array.isArray(msg) && typeof msg[0] === 'string' ? msg[0] : fallback;
};

/** The order link token (`?o=`) of the page address, read once on the client (the server render never has one). */
function readOrderToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const t = new URLSearchParams(window.location.search).get('o');
  return t && t.length < 700 ? t : undefined;
}

/**
 * Headless logic of the review-link form: what the seller asks, the visitor's answers, photos, the bot trap and the send.
 * A theme only draws it. Nothing is stored here: the server checks every value again against the seller's own settings.
 */
export function useReviewLinkForm(storeId: string, preview: boolean, sectionId?: string, fields: ReviewField[] | null = null) {
  const core = (id: CoreId) => fields?.find(x => x.id === id);
  const wantsAbout = !!core('rv_about');
  const [orderToken, setOrderToken] = useState<string | undefined>(undefined);
  const [state, setState] = useState<{ phase: 'loading' } | { phase: 'error'; message: string } | { phase: 'closed'; storeName: string } | { phase: 'ready'; data: Loaded }>({ phase: 'loading' });
  const [reload, setReload] = useState(0);

  const [rating, setRating] = useState(0);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [productId, setProductId] = useState('');
  const [comment, setComment] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<ReviewPhoto[]>([]);
  // The latest list, readable inside the async upload loop (state would be one render behind).
  const photosRef = useRef<ReviewPhoto[]>([]);
  const updatePhotos = useCallback((fn: (cur: ReviewPhoto[]) => ReviewPhoto[]) => { photosRef.current = fn(photosRef.current); setPhotos(photosRef.current); }, []);
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<LinkReviewResult | null>(null);

  useEffect(() => { setOrderToken(readOrderToken()); }, []);

  useEffect(() => {
    let cancelled = false;
    apiGetPublicReviewForm(storeId, orderToken, wantsAbout)
      .then(res => {
        if (cancelled) return;
        const d = res.data;
        if (!d.enabled) { setState({ phase: 'closed', storeName: d.store.name }); return; }
        setState({ phase: 'ready', data: d });
        if (d.order?.buyerName) setName(n => n || d.order!.buyerName);
      })
      .catch(e => { if (!cancelled) setState({ phase: 'error', message: errText(e, tt('reviewLink.loadError', 'We could not open the review form. Please try again.')) }); });
    return () => { cancelled = true; };
  }, [storeId, orderToken, reload, wantsAbout]);

  const retry = useCallback(() => { setState({ phase: 'loading' }); setReload(n => n + 1); }, []);

  const addPhotos = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files).filter(f => f.type.startsWith('image/'));
    for (const file of list) {
      if (photosRef.current.length >= MAX_REVIEW_PHOTOS) break;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      updatePhotos(cur => [...cur, { id, name: file.name, uploading: true }]);
      try {
        const res = await apiUploadReviewPhoto(storeId, file, sectionId);
        updatePhotos(cur => cur.map(p => (p.id === id ? { ...p, uploading: false, url: res.data.url } : p)));
      } catch (e) {
        updatePhotos(cur => cur.map(p => (p.id === id ? { ...p, uploading: false, error: errText(e, tt('reviewLink.photoError', 'This photo could not be added.')) } : p)));
      }
    }
  }, [storeId, sectionId, updatePhotos]);

  const removePhoto = useCallback((id: string) => updatePhotos(cur => cur.filter(p => p.id !== id)), [updatePhotos]);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (state.phase !== 'ready' || status === 'sending' || preview) return;
    const { form, order } = state.data;
    setError('');
    if (rating < 1) { setError(tt('reviewLink.needStars', 'Please choose 1 to 5 stars.')); return; }
    const needName = fields ? !!core('rv_name')?.required : true;
    const needContact = fields ? !!core('rv_contact')?.required : true;
    if (needName && !name.trim()) { setError(tt('reviewLink.needName', 'Please write your name.')); return; }
    if (!order && needContact && !contact.trim()) { setError(tt('reviewLink.needContact', 'Please add your email or phone number.')); return; }
    const askComment = fields ? !!core('rv_comment') : form.askComment;
    const needComment = fields ? !!core('rv_comment')?.required : form.askComment && form.commentRequired;
    if (needComment && !comment.trim()) { setError(tt('reviewLink.needComment', 'Please write a few words about your experience.')); return; }
    if (core('rv_about')?.required && !productId) { setError(tt('reviewLink.needAnswer', 'Please answer: {{question}}', { question: core('rv_about')!.label })); return; }
    if (core('rv_photos')?.required && !photos.some(p => p.url)) { setError(tt('reviewLink.needAnswer', 'Please answer: {{question}}', { question: core('rv_photos')!.label })); return; }
    const questions = fields ? fields.filter(x => !(x.id in CORE_DEFAULTS)) : form.extraQuestions;
    const missing = questions.find(q => q.required && !(answers[q.id] ?? '').trim());
    if (missing) { setError(tt('reviewLink.needAnswer', 'Please answer: {{question}}', { question: missing.label })); return; }
    if (photos.some(p => p.uploading)) { setError(tt('reviewLink.photosBusy', 'Please wait until your photos are added.')); return; }

    setStatus('sending');
    try {
      const res = await apiSubmitLinkReview(storeId, {
        name: name.trim() || undefined,
        contact: order ? undefined : contact.trim() || undefined,
        sectionId,
        rating,
        comment: askComment ? comment.trim() || undefined : undefined,
        productId: productId || undefined,
        media: photos.filter(p => p.url).map(p => p.url as string),
        answers: questions.map(q => ({ questionId: q.id, value: (answers[q.id] ?? '').trim() })).filter(a => a.value),
        orderToken,
        website,
      });
      setResult(res.data);
      setStatus('done');
    } catch (err) {
      setError(errText(err, tt('reviewLink.sendError', 'Your review could not be sent. Please try again.')));
      setStatus('idle');
    }
  }

  const rating_ = core('rv_rating');
  const ratingLabel = rating_ && rating_.label !== CORE_DEFAULTS.rv_rating.label ? rating_.label : tt('reviewLink.rating', 'Your rating');

  return {
    state, retry, orderToken, fields, ratingLabel,
    rating, setRating, name, setName, contact, setContact, productId, setProductId, comment, setComment,
    answers, setAnswer: (id: string, v: string) => setAnswers(a => ({ ...a, [id]: v })),
    photos, addPhotos, removePhoto, website, setWebsite,
    status, error, result, submit,
  };
}
