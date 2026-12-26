import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  Search, Globe2, Target, Mail, Users, Send, Percent, Star,
  Check, ArrowRight, ChevronDown, ChevronUp, Megaphone, RefreshCw,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { apiGetTrafficSetup, type TrafficSetup, type TrafficStepId } from '@/api/services/store';

// "Get traffic" checklist. Solvexo does not send visitors to a store (no marketplace), so the seller has to bring
// them — this card turns the tools that exist into ordered steps. Every done-state comes from the store's own data
// (GET api/store/:storeId/traffic-setup); nothing here is a self-ticked box. Wording is deliberately honest about
// what a step does: SEO takes months, a pixel only matters once ads run, etc.

interface StepCopy {
  label: string;
  desc: string;
  cta: string;
  Icon: LucideIcon;
  /** Relative to /store/:storeId/ */
  path: string;
}

const COPY: Record<TrafficStepId, StepCopy> = {
  seo_basics: {
    label: 'Write your store title and description',
    desc: 'This is what people read on Google before they click. Free, and it takes a few months to show results.',
    cta: 'Open Store SEO', Icon: Search, path: 'seo/store',
  },
  search_console: {
    label: 'Connect Google Search Console',
    desc: 'Tells Google your store exists. Verify your site there first. Google may show an "unverified app" warning: choose Advanced to continue.',
    cta: 'Connect Google', Icon: Globe2, path: 'seo/search',
  },
  pixel: {
    label: 'Add your ad pixel',
    desc: 'Only needed if you will run Facebook, Instagram, Google or TikTok ads. It lets you measure sales and bring visitors back.',
    cta: 'Add pixel', Icon: Target, path: 'marketing/pixels',
  },
  signup_form: {
    label: 'Turn on the signup popup',
    desc: 'Collect emails from visitors, optionally with a discount code, so you can reach them again.',
    cta: 'Set up popup', Icon: Mail, path: 'forms',
  },
  first_subscribers: {
    label: 'Get your first subscribers',
    desc: 'People who agreed to receive your emails. Share your store link on WhatsApp, Instagram and Facebook to start.',
    cta: 'View customers', Icon: Users, path: 'customer/list?marketing=subscribed',
  },
  first_campaign: {
    label: 'Send your first email campaign',
    desc: 'Tell your subscribers about a new product or an offer. Your plan sets how many emails you can send each month.',
    cta: 'Write email', Icon: Send, path: 'marketing/email',
  },
  first_discount: {
    label: 'Create a discount or coupon',
    desc: 'A reason to buy now. Share the link or code on social media and WhatsApp.',
    cta: 'Create discount', Icon: Percent, path: 'discounts',
  },
  review_emails: {
    label: 'Ask buyers for reviews',
    desc: 'Reviews build trust with new visitors. This email is off until you switch it on.',
    cta: 'Open notifications', Icon: Star, path: 'settings/notifications',
  },
};

export function TrafficSetupCard({ storeId }: { storeId: string }) {
  const navigate = useNavigate();
  const [data, setData] = useState<TrafficSetup | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<'todo' | 'done'>('todo');
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    apiGetTrafficSetup(storeId)
      .then(res => setData(res?.data ?? null))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [storeId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- same fetch-on-mount pattern as the Setup Guide card
  useEffect(() => { load(); }, [load]);

  // Nothing to show once every step is genuinely done (like the Setup Guide).
  if (data && data.doneCount === data.total) return null;

  return (
    <div className={clsx('dash-section-enter bg-white border border-bone rounded-2xl overflow-hidden flex flex-col', collapsed && 'self-start w-full')}>
      <button
        type="button"
        onClick={() => setCollapsed(c => !c)}
        aria-expanded={!collapsed}
        className={clsx('w-full flex items-center gap-2.5 px-4 py-3 bg-transparent border-0 cursor-pointer text-left shrink-0', !collapsed && 'border-b border-[#f3f2ec]')}
      >
        <div className="w-7 h-7 rounded-lg bg-brand-pale-orange text-brand-orange flex items-center justify-center shrink-0">
          <Megaphone size={13} />
        </div>
        <div className="flex-1 min-w-0 flex items-baseline gap-2">
          <p className="text-[13px] font-bold text-charcoal shrink-0">Get traffic</p>
          <span className="text-[12px] sm:text-[11px] text-slate truncate">
            {data ? `${data.doneCount} of ${data.total} done` : 'Bring visitors to your store'}
          </span>
        </div>
        {collapsed ? <ChevronDown size={15} className="text-slate shrink-0" /> : <ChevronUp size={15} className="text-slate shrink-0" />}
      </button>

      {!collapsed && (
        <div className="p-3 flex flex-col gap-2.5">
          <p className="text-[12.5px] sm:text-[11.5px] text-slate leading-[1.45]">
            Solvexo does not send visitors to your store: you bring them. These steps set up the tools; sharing your link on WhatsApp and social media is the quickest way to get the first visitors.
          </p>

          {loading && !data && (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading steps">
              {[0, 1, 2].map(i => <div key={i} className="h-[58px] rounded-xl bg-cream animate-pulse" />)}
            </div>
          )}

          {failed && !data && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-bone p-3">
              <p className="text-[12.5px] text-slate">Could not load these steps.</p>
              <button
                type="button"
                onClick={load}
                className="flex items-center gap-1.5 px-2.5 py-[5px] rounded-lg text-[12px] font-semibold bg-cream border border-bone text-charcoal cursor-pointer hover:border-brand-orange/40"
              >
                <RefreshCw size={11} /> Retry
              </button>
            </div>
          )}

          {data && (
            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream" aria-hidden>
                <div className="h-full rounded-full bg-brand-orange transition-[width] duration-700" style={{ width: `${(data.doneCount / Math.max(1, data.total)) * 100}%` }} />
              </div>
              <div className="flex gap-0.5 rounded-lg bg-mist p-[3px]" role="group" aria-label="Filter traffic steps">
                {(['todo', 'done'] as const).map(v => (
                  <button key={v} type="button" aria-pressed={tab === v} onClick={() => { setTab(v); setShowAll(false); }}
                    className={clsx('rounded-md border-0 px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer', tab === v ? 'bg-white text-carbon shadow-sm' : 'bg-transparent text-graphite')}>
                    {v === 'todo' ? `To do ${data.total - data.doneCount}` : `Done ${data.doneCount}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {data && (
            <ul className="flex flex-col gap-2 list-none m-0 p-0">
              {data.steps.map(step => {
                const c = COPY[step.id];
                if (!c) return null;
                const shownHere = step.done === (tab === 'done') && (showAll || data.steps.filter(s => s.done === step.done).indexOf(step) < 4);
                return (
                  <li
                    key={step.id}
                    className={clsx(
                      'flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3 rounded-xl border p-3 transition-colors duration-150',
                      shownHere ? 'flex' : 'hidden',
                      step.done ? 'border-[#eae8de] bg-[#fafaf6]' : 'border-bone bg-white hover:border-brand-orange/30',
                    )}
                  >
                    <div className="flex items-start gap-3 sm:contents">
                    <div className={clsx('w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0', step.done ? 'bg-success-bg text-success' : 'bg-brand-pale-orange text-brand-orange')}>
                      {step.done ? <Check size={14} aria-hidden /> : <c.Icon size={14} aria-hidden />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={clsx('text-[13px] sm:text-[12.5px] font-semibold leading-[1.3]', step.done ? 'text-slate line-through' : 'text-charcoal')}>
                        {c.label}
                        {step.done && <span className="sr-only"> (done)</span>}
                        {step.done && typeof step.count === 'number' && step.count > 0 && (
                          <span className="ml-1.5 no-underline text-[11px] font-medium text-slate">({step.count})</span>
                        )}
                      </p>
                      {!step.done && <p className="text-[12.5px] sm:text-[11px] text-slate mt-0.5 leading-[1.4]">{c.desc}</p>}
                    </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/store/${storeId}/${c.path}`)}
                      className="self-start sm:self-auto shrink-0 flex items-center gap-1.5 px-2.5 py-[5px] pointer-coarse:px-3.5 pointer-coarse:py-2.5 rounded-lg text-[12px] sm:text-[11px] font-semibold bg-cream border border-bone text-charcoal cursor-pointer transition-colors duration-150 hover:border-brand-orange/40 hover:bg-brand-pale-orange"
                    >
                      {step.done ? 'View' : c.cta}
                      <ArrowRight size={10} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {data && data.steps.filter(s => s.done === (tab === 'done')).length > 4 && (
            <button type="button" onClick={() => setShowAll(v => !v)} className="border-0 bg-transparent py-1 text-[12.5px] font-semibold text-brand-orange cursor-pointer">
              {showAll ? 'Show less' : `Show all ${data.steps.filter(s => s.done === (tab === 'done')).length}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
