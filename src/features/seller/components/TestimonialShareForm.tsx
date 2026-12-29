import { useEffect, useState } from 'react';
import { Loader2, Check } from 'lucide-react';
import { StarRating } from '@/components/comman/ui';
import {
  apiGetMyTestimonialSubmission, apiSubmitTestimonial, type MyTestimonialSubmission,
} from '@/api/services/testimonials';

/**
 * The "share a testimonial about Solvexo" form on the Settings page's "Share
 * Story" tab: stars + text + submit, or the status of an existing submission.
 * The dashboard's one-time card (TestimonialPromptCard) has its own layout.
 */
export function TestimonialShareForm() {
  const [submission, setSubmission] = useState<MyTestimonialSubmission | null | undefined>(undefined);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiGetMyTestimonialSubmission()
      .then(res => { if (!cancelled) setSubmission(res.data); })
      .catch(() => { if (!cancelled) setSubmission(null); });
    return () => { cancelled = true; };
  }, []);

  async function handleSubmit() {
    if (!rating || !text.trim()) { setError('Please add a rating and a short story.'); return; }
    setSubmitting(true); setError('');
    try {
      const res = await apiSubmitTestimonial({ rating, text: text.trim() });
      setSubmission(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit your story.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submission === undefined) return null;
  // A prior rejected submission is treated the same as "none yet" — the
  // seller can submit again rather than being permanently locked out.
  const hasSubmission = !!submission && submission.status !== 'rejected';

  if (hasSubmission) {
    return (
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 bg-success-bg rounded-full flex items-center justify-center shrink-0 mt-[1px]">
          <Check size={16} className="text-success" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-charcoal text-[13.5px]">
            Submitted! {submission!.status === 'approved' ? "It's live on our homepage." : "It's pending review."}
          </p>
          <StarRating value={submission!.rating} size={13} className="mt-[6px] mb-2" />
          <p className="text-[13px] text-charcoal italic leading-[1.6]">"{submission!.text}"</p>
          <span
            className="inline-flex items-center mt-3 px-[10px] py-[3px] rounded-full text-[11px] font-semibold"
            style={submission!.status === 'approved' ? { background: '#E3F4EA', color: '#1E7A3C' } : { background: '#FDF3E7', color: '#9A6A17' }}
          >
            {submission!.status === 'approved' ? 'Published' : 'Pending Review'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label className="text-[12px] font-medium text-slate mb-2 block">Your rating</label>
      <StarRating value={rating} onChange={setRating} size={22} className="mb-4" />
      <label className="text-[12px] font-medium text-slate mb-[5px] block">Your story</label>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={3}
        placeholder="What has Solvexo helped you do?"
        className="w-full px-3 py-[10px] text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/10 transition-colors resize-none"
      />
      {error && <p className="text-[11.5px] text-error mt-2">{error}</p>}
      <button
        onClick={handleSubmit}
        disabled={submitting}
        className={`mt-4 px-6 py-[10px] bg-brand-orange border-none rounded-lg text-[13px] font-semibold text-white flex items-center gap-2 ${submitting ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
      >
        {submitting && <Loader2 size={13} className="animate-spin" />}
        {submitting ? 'Submitting…' : 'Submit Your Story'}
      </button>
    </div>
  );
}
