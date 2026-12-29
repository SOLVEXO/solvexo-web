import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, Loader2, Star, X } from 'lucide-react';
import { clsx } from 'clsx';
import { apiSubmitTestimonial } from '@/api/services/testimonials';
import { useGetProfile } from '@/hooks/auth/useGetProfile';
import './testimonialPrompt.css';

const MAX_LENGTH = 300;
const GOOD_LENGTH = 80;
const RATING_WORDS = ['Tap a star to rate', 'Poor', 'Fair', 'Okay', 'Good', 'Excellent'];
const HAPPY_CHIPS = [
  { short: 'Fast setup', sentence: 'Set up my store fast' },
  { short: 'First orders', sentence: 'Got my first orders' },
  { short: 'Easy stock', sentence: 'Stock is easy to manage' },
];
const UNHAPPY_CHIPS = [
  { short: 'Setup', sentence: 'Setup was hard' },
  { short: 'Missing feature', sentence: 'A feature is missing' },
  { short: 'Speed', sentence: 'It feels slow' },
];
const BITS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const distance = i % 2 ? 120 : 82;
  return {
    '--x': `${Math.round(Math.cos(angle) * distance)}px`,
    '--y': `${Math.round(Math.sin(angle) * distance)}px`,
    background: ['var(--color-brand-orange)', 'var(--color-brand-deep-orange)', 'var(--color-carbon)', 'var(--color-success)'][i % 4],
  } as CSSProperties;
});

type Step = 'rate' | 'write' | 'done';

/** One step of the card. All steps stay mounted so the card's height slides between them. */
function Panel({ active, past, children }: { active: boolean; past: boolean; children: ReactNode }) {
  return (
    <div
      inert={!active}
      className={clsx(
        'tp-panel',
        active ? 'grid-rows-[1fr] opacity-100 visible translate-x-0' : 'grid-rows-[0fr] opacity-0 invisible',
        !active && (past ? '-translate-x-7' : 'translate-x-7'),
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

function Stars({ rating, hover, pops, size, boxClass, onPick, onHover }: {
  rating: number; hover: number; pops: number; size: number; boxClass: string;
  onPick: (value: number) => void; onHover: (value: number) => void;
}) {
  const shown = hover || rating;
  return (
    <>
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          aria-label={`${i} of 5 stars`}
          aria-pressed={i === rating}
          onClick={() => onPick(i)}
          onMouseEnter={() => onHover(i)}
          onMouseLeave={() => onHover(0)}
          className={clsx('tp-star h-12 p-0 border-none bg-transparent cursor-pointer flex items-center justify-center', boxClass)}
        >
          {/* The key replays the pop on every new pick. */}
          <span key={i <= rating ? pops : 0} className={i <= rating ? 'tp-star-pop' : 'block'} style={{ animationDelay: `${i * 0.06}s` }}>
            <Star
              size={size}
              strokeWidth={1.5}
              className={i <= shown ? 'text-brand-orange fill-brand-orange' : 'text-[#B5B2A8] fill-white'}
            />
          </span>
        </button>
      ))}
    </>
  );
}

/**
 * One-time dashboard nudge (see `useTestimonialPrompt` for when it shows): a
 * corner card, not a modal, so the dashboard behind it stays usable. It asks
 * for a star first, then the story. Closing it shrinks it to a small button for
 * the rest of this visit; `onRemember` stops it coming back on later visits.
 * The same submission can always be made in Settings (SellerSettings.tsx).
 */
export function TestimonialPromptCard({ storeName, onRemember, onClose }: {
  storeName?: string;
  onRemember: () => void;
  onClose: () => void;
}) {
  const { profile } = useGetProfile();
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState<Step>('rate');
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [pops, setPops] = useState(0);
  const [preview, setPreview] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);

  const low = rating > 0 && rating < 4;
  const length = text.trim().length;
  const blocked = length === 0 || sending;
  const progress = step === 'rate' ? 0 : step === 'done' ? 3 : length > 0 ? 2 : 1;
  const name = profile?.name?.trim() || 'Your name';
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  const heading = step === 'rate' ? 'How is Solvexo working for you?'
    : step === 'done' ? 'Thank you'
    : low ? 'What should we improve?' : 'Your story could inspire a seller';
  const sub = step === 'rate' ? 'Takes less than a minute.'
    : step === 'done' ? 'Your feedback helps us grow.'
    : low ? 'Tell us what is not working.' : 'Featured stories go on our homepage.';

  function hide() {
    // Nothing left to come back to once the story is sent.
    if (step === 'done') { onClose(); return; }
    onRemember();
    setHover(0);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) { if (e.key === 'Escape') hide(); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // The panel holding the focused control goes inert on a step change.
  useEffect(() => {
    if (step !== 'rate') cardRef.current?.focus({ preventScroll: true });
  }, [step]);

  function pick(value: number) {
    setRating(value);
    setPops(n => n + 1);
    setStep('write');
  }

  async function send() {
    if (blocked || !rating) return;
    setSending(true);
    setError('');
    try {
      await apiSubmitTestimonial({ rating, text: text.trim() });
      onRemember();
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit your story.');
    } finally {
      setSending(false);
    }
  }

  const starProps = { rating, hover, pops, onPick: pick, onHover: setHover };

  return (
    <div className="tp-root fixed z-50 left-3 right-3 bottom-20 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[400px] pointer-events-none">
      <div className="tp-card">
        <div
          ref={cardRef}
          tabIndex={-1}
          role="dialog"
          aria-label="Share your Solvexo story"
          inert={!open}
          className={clsx(
            'tp-shell origin-bottom-right rounded-[18px] bg-white border border-[#D8D5C9] overflow-x-hidden overflow-y-auto max-h-[calc(100dvh-110px)] outline-none',
            open ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible scale-[0.2] translate-y-7',
          )}
        >
          <div className="relative overflow-hidden bg-carbon text-cream px-[22px] pt-5 pb-[18px]">
            <span aria-hidden className="absolute -right-[60px] -top-[70px] w-[130px] h-[130px] rounded-full border border-[#3A3835]" />
            <span aria-hidden className="absolute -right-[34px] -top-[44px] w-[78px] h-[78px] rounded-full border border-[#3A3835]" />
            <div className="relative flex items-start gap-[14px]">
              <span aria-hidden className="tp-float shrink-0 w-10 h-10 rounded-xl bg-brand-orange flex items-center justify-center">
                <Star size={20} className="text-white fill-white" />
              </span>
              <div key={step} className="tp-head flex-1 min-w-0">
                <p className="m-0 text-[15.5px] font-semibold leading-[1.35]">{heading}</p>
                <p className="m-0 mt-[3px] text-[12px] leading-normal text-[#B5B2A8]">{sub}</p>
              </div>
              <button
                type="button"
                onClick={hide}
                aria-label="Close"
                className="shrink-0 w-10 h-10 -mt-2 -mr-[10px] rounded-full border-none bg-transparent text-[#B5B2A8] hover:bg-charcoal hover:text-cream hover:rotate-90 transition-all cursor-pointer flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div aria-hidden className="flex gap-[6px] mt-4">
              {[0, 1, 2].map(i => (
                <span key={i} className="flex-1 h-[3px] rounded-full bg-[#3A3835] overflow-hidden">
                  <span className={clsx('block h-full bg-brand-orange transition-[width] duration-[600ms]', i < progress ? 'w-full' : 'w-0')} />
                </span>
              ))}
            </div>
          </div>

          <Panel active={step === 'rate'} past>
            <div className="text-center px-[22px] pt-5 pb-3">
              <div className="flex justify-center gap-[6px]">
                <Stars {...starProps} size={36} boxClass="w-[52px]" />
              </div>
              <p className="m-0 mt-[6px] h-[22px] text-[13px] font-semibold text-brand-deep-orange">{RATING_WORDS[hover]}</p>
              <button type="button" onClick={hide} className="min-h-10 px-3 border-none bg-transparent text-[12.5px] font-medium text-[#6B6963] hover:text-carbon cursor-pointer">
                Maybe later
              </button>
            </div>
          </Panel>

          <Panel active={step === 'write'} past={step === 'done'}>
            <div className="flex flex-col gap-3 px-[22px] pt-3 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex -ml-[5px]">
                  <Stars {...starProps} size={24} boxClass="w-[34px]" />
                </div>
                <span className="text-[12px] font-semibold text-brand-deep-orange bg-brand-pale-orange rounded-full px-3 py-1">{RATING_WORDS[hover || rating]}</span>
              </div>

              <div className="relative flex bg-cream border border-bone rounded-[10px] p-[3px]">
                <span aria-hidden className={clsx('absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-lg bg-carbon transition-transform duration-300', preview && 'translate-x-full')} />
                {([['Write', false], ['Preview', true]] as const).map(([label, value]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={preview === value}
                    onClick={() => setPreview(value)}
                    className={clsx('relative flex-1 min-h-[34px] border-none bg-transparent text-[12.5px] font-semibold cursor-pointer transition-colors', preview === value ? 'text-cream' : 'text-[#6B6963]')}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid">
                <div inert={preview} className={clsx('tp-tab [grid-area:1/1] flex flex-col gap-[10px]', preview ? 'opacity-0 invisible -translate-x-5' : 'opacity-100 visible')}>
                  <div className="flex flex-wrap gap-2">
                    {(low ? UNHAPPY_CHIPS : HAPPY_CHIPS).map((chip, i) => (
                      <button
                        key={chip.short}
                        type="button"
                        onClick={() => setText(prev => `${prev ? `${prev} ` : ''}${chip.sentence}. `.slice(0, MAX_LENGTH))}
                        className={clsx(
                          'min-h-8 px-3 rounded-full border border-bone bg-white text-[12px] text-charcoal cursor-pointer transition-all hover:-translate-y-0.5 hover:border-brand-orange hover:bg-brand-pale-orange hover:text-brand-deep-orange',
                          step === 'write' && 'tp-up',
                        )}
                        style={{ animationDelay: `${0.08 + i * 0.07}s` }}
                      >
                        + {chip.short}
                      </button>
                    ))}
                  </div>
                  <textarea
                    aria-label="Your story"
                    rows={4}
                    maxLength={MAX_LENGTH}
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="What has Solvexo helped you do?"
                    className="w-full box-border resize-none rounded-xl border border-bone bg-cream px-[14px] py-3 text-[13px] leading-relaxed text-carbon outline-none transition-colors focus:border-brand-orange focus:bg-white"
                  />
                  <div className="flex items-center gap-[10px]">
                    <span aria-hidden className="flex-1 h-[3px] rounded-full bg-bone overflow-hidden">
                      <span
                        className={clsx('block h-full transition-all duration-300', length >= GOOD_LENGTH ? 'bg-success' : 'bg-brand-orange')}
                        style={{ width: `${Math.min(100, (length / GOOD_LENGTH) * 100)}%` }}
                      />
                    </span>
                    <span className="text-[11.5px] text-[#6B6963]">
                      {length === 0 ? 'Aim for a sentence or two' : length < GOOD_LENGTH ? 'A bit more detail helps' : `${text.length} / ${MAX_LENGTH}`}
                    </span>
                  </div>
                </div>

                <div inert={!preview} className={clsx('tp-tab [grid-area:1/1] flex flex-col rounded-[14px] border border-bone bg-cream px-[18px] pt-[18px] pb-[14px]', preview ? 'opacity-100 visible' : 'opacity-0 invisible translate-x-5')}>
                  <p className="m-0 flex-1 min-h-[74px] overflow-y-auto font-serif italic text-[15px] leading-[1.65] [overflow-wrap:anywhere]">
                    “{text.trim() || 'Your story will appear here.'}”
                  </p>
                  <div className="flex items-center gap-[10px] mt-3 pt-3 border-t border-bone">
                    <span aria-hidden className="w-[34px] h-[34px] shrink-0 rounded-full bg-brand-orange text-white flex items-center justify-center text-[12px] font-semibold">{initials}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-[12.5px] font-semibold">{name}</span>
                      {storeName && <span className="block truncate text-[11.5px] text-[#6B6963]">{storeName}</span>}
                    </span>
                    <span className="text-[13px] tracking-[2px] text-brand-orange" aria-label={`${rating} of 5 stars`}>{'★'.repeat(rating)}</span>
                  </div>
                </div>
              </div>

              {error && <p role="alert" className="m-0 text-[11.5px] text-error">{error}</p>}
            </div>

            <div className="flex items-center justify-between gap-3 px-[22px] py-3 border-t border-[#EFEDE5]">
              <span className="text-[11.5px] text-[#6B6963]">Reviewed before publishing</span>
              <button
                type="button"
                onClick={send}
                disabled={blocked}
                className={clsx(
                  'group min-h-11 px-5 rounded-[11px] border-none text-[13px] font-semibold flex items-center gap-2 transition-all active:scale-[0.96]',
                  length === 0 ? 'bg-bone text-[#6B6963] cursor-not-allowed' : 'bg-brand-deep-orange text-white cursor-pointer hover:brightness-90',
                )}
              >
                {sending && <Loader2 size={14} className="animate-spin" />}
                {sending ? 'Sending' : 'Submit story'}
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-[3px]" />
              </button>
            </div>
          </Panel>

          <Panel active={step === 'done'} past={false}>
            {step === 'done' && (
              <div className="relative overflow-hidden text-center px-[22px] pt-[26px] pb-[22px]">
                {BITS.map((style, i) => <span key={i} aria-hidden className="tp-bit" style={style} />)}
                <div className="tp-pop relative w-16 h-16 mx-auto rounded-full bg-success-bg text-success flex items-center justify-center">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path className="tp-draw" d="M4.5 12.5l5 5 10-11" />
                  </svg>
                </div>
                <p role="status" className="tp-up m-0 mt-[14px] text-[16px] font-semibold" style={{ animationDelay: '.12s' }}>Story received</p>
                <p className="tp-up m-0 mt-1 text-[12.5px] leading-relaxed text-[#6B6963]" style={{ animationDelay: '.18s' }}>
                  We will review it before it appears on our homepage.
                </p>
                <button type="button" onClick={onClose} className="tp-up mt-4 w-full min-h-11 rounded-[11px] border-none bg-brand-deep-orange text-white text-[13px] font-semibold cursor-pointer hover:brightness-90" style={{ animationDelay: '.24s' }}>
                  Back to dashboard
                </button>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <div className={clsx('tp-pill absolute right-0 bottom-0 origin-bottom-right', open ? 'opacity-0 invisible scale-50 translate-y-4' : 'opacity-100 visible pointer-events-auto')}>
        <span aria-hidden className="tp-ring absolute left-2 top-2 w-[34px] h-[34px] rounded-full border-2 border-brand-orange" />
        <button type="button" onClick={() => setOpen(true)} className="relative flex items-center gap-[10px] min-h-[50px] pl-2 pr-5 rounded-full border border-carbon bg-carbon text-cream text-[13px] font-medium cursor-pointer whitespace-nowrap">
          <span aria-hidden className="w-[34px] h-[34px] rounded-full bg-brand-orange flex items-center justify-center">
            <Star size={17} className="text-white fill-white" />
          </span>
          Share your story
        </button>
      </div>
    </div>
  );
}
