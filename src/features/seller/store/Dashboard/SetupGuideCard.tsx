import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  Wallet, ShoppingBag, Palette, CreditCard, Truck, Globe2,
  Check, ArrowRight, ChevronDown, ChevronUp, ListChecks, ShieldCheck,
  Package, FileDown, GraduationCap, Boxes, Smartphone, CalendarClock,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { apiGetOnboardingProgress, apiGetStorePlatformPlan } from '@/api/services/platformPlans';
import { apiGetStripeConnectStatus } from '@/api/services/stripeConnect';
import { apiListStoreIntegrations } from '@/api/services/integrations';
import { apiListStoreShippingZones } from '@/api/services/shipping';
import { apiGetSellerPersonalization, type SellerPersonalization, type SetupFocusTaskId, type StoreData } from '@/api/services/store';
import { apiCountStoreCourses } from '@/api/services/courses';
import { apiCountStorePlans } from '@/api/services/memberships';

// ── Persistent "Setup Guide" card grid — Shopify's real Home page shows this
// exact shape for an incomplete/trial store (a task-card grid: "Select a
// plan", "Choose theme", "Activate payments", "Add name", "Set up domain",
// "Review rates" — each a real, backend-checkable state, not a cosmetic
// checkbox), confirmed against a live Shopify trial store screenshot this
// session. This card mirrors that BEHAVIOR (a real, dismissable-once-done
// task grid backed by genuine store state) with Solvexo's own actual
// features, not Shopify's copy or a pixel clone of its illustrations.
//
// One Shopify task was deliberately dropped rather than faked: "Name your
// store" — Shopify shows this because a new store starts on a Shopify-
// generated placeholder name; Solvexo's onboarding wizard (Step 1) already
// requires a real store name before a store can even be created, so there
// is never an incomplete-name state to check off here.
//
// Every task below is backed by REAL data already fetched elsewhere in this
// codebase — nothing here is a fake/cosmetic checkbox:
//  - `hasPlatformPaymentMethod` / `planStatus` — SellerPlatformSubscriptionsService.getOnboardingProgress / getStorePlatformPlan
//  - payments — Stripe Connect `chargesEnabled`, or any gateway / transfer method switched on in Integrations
//  - `totalProducts` — the store's own catalog count (passed in, already fetched by StoreDashboard)
//  - `store.customDomainStatus` — StoreService's real DNS-verified custom-domain flow
//  - shipping zone count — ShippingZonesService, the store's own configured rates
// "Customize your storefront" has no cheap reliable completion signal in this
// codebase (no field tracks "has this seller meaningfully edited their
// theme"), so it stays the one item a seller marks done/undone themselves —
// an honest, reversible toggle, not a claim of automatic verification.
interface SetupTask {
  id: string;
  label: string;
  desc: string;
  cta: string;
  Icon: LucideIcon;
  path: string;
  done: boolean;
  /** Only the "customize" task is user-toggleable; the rest reflect real, read-only backend state and can't be checked off by clicking them. */
  manual: boolean;
}

// On a phone each task card is its own full-width row, so the checklist shows a capped preview there and the rest is
// one tap away inside the same card — there is no "all setup steps" dashboard route to link out to.
const PHONE_TASK_CAP = 4;

function useCustomizeDone(storeId: string): [boolean, () => void] {
  const key = `solvexo:setup-guide:${storeId}:customized`;
  const [done, setDone] = useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  });
  const toggle = () => {
    setDone(prev => {
      const next = !prev;
      try { localStorage.setItem(key, next ? '1' : '0'); } catch { /* per-viewer convenience only */ }
      return next;
    });
  };
  return [done, toggle];
}

function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86_400_000));
}

export function SetupGuideCard({ storeId, totalProducts, store }: { storeId: string; totalProducts: number; store: StoreData | null }) {
  const navigate = useNavigate();
  const [hasPlatformPaymentMethod, setHasPlatformPaymentMethod] = useState(false);
  const [paymentsReady, setPaymentsReady] = useState(false);
  const [shippingZoneCount, setShippingZoneCount] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [tab, setTab] = useState<'todo' | 'done'>('todo');
  const [customized, toggleCustomized] = useCustomizeDone(storeId);
  // This THIS store's own subscription is actually 'locked' (no free trial —
  // the seller already used their one-per-account trial on an earlier
  // store; see SellerPlatformSubscriptionsService.ensureDefaultSubscription)
  // — previously this card always said "Optional... after the trial ends"
  // regardless, which is actively false for a locked store: it's already
  // not selling, and payment isn't optional, it's the way to unlock it.
  const [storeLocked, setStoreLocked] = useState(false);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);
  // Seller-type / selling-category guidance (real counts from the store's own data). Null = unavailable → the classic
  // single "Add your first product" task is shown instead, so a failed request never leaves the guide empty.
  const [personalization, setPersonalization] = useState<SellerPersonalization | null>(null);
  const [courseCount, setCourseCount] = useState<number | null>(null);
  const [planCount, setPlanCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiGetOnboardingProgress().catch(() => null),
      apiGetStripeConnectStatus(storeId).catch(() => null),
      apiGetStorePlatformPlan(storeId).catch(() => null),
      apiListStoreShippingZones(storeId, 'shipping').catch(() => null),
      apiListStoreIntegrations(storeId).catch(() => null),
      apiGetSellerPersonalization(storeId).catch(() => null),
      apiCountStoreCourses(storeId).catch(() => null),
      apiCountStorePlans(storeId).catch(() => null),
    ]).then(([progressRes, connectRes, planRes, shippingRes, integrationsRes, personalizationRes, courses, plans]) => {
      if (cancelled) return;
      setPersonalization(personalizationRes?.data ?? null);
      setCourseCount(typeof courses === 'number' ? courses : null);
      setPlanCount(typeof plans === 'number' ? plans : null);
      setHasPlatformPaymentMethod(!!progressRes?.data?.hasPlatformPaymentMethod);
      // Any way for buyers to pay beyond the default Cash on Delivery counts: Stripe, a connected gateway
      // (Safepay, PayFast, bank transfer, …) switched on at checkout, or an active custom transfer method.
      const list = integrationsRes?.data;
      setPaymentsReady(!!connectRes?.data?.chargesEnabled
        || !!list?.payment?.some(p => p.status === 'connected' && p.isEnabledForCheckout)
        || !!list?.manualMethods?.some(m => m.isActive));
      setStoreLocked(planRes?.data?.status === 'locked');
      setTrialDaysLeft(planRes?.data?.status === 'trialing' ? daysUntil(planRes.data.trialEndsAt) : null);
      setShippingZoneCount(shippingRes?.data?.length ?? 0);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [storeId]);

  const domainDone = store?.customDomainStatus === 'verified'
    || !!store?.customDomain
    || !!store?.customDomains?.some(d => d.status === 'verified');

  // The exact "N days left" countdown is deliberately NOT repeated here —
  // `TrialBillingPill` already shows that prominently at the top of this
  // same page (Dashboard-only, see StoreLayout.tsx) whenever the store is
  // trialing. This task stays action-focused instead, so the same number
  // never appears twice on one page.
  const billingLabel = storeLocked
    ? 'Unlock this store'
    : trialDaysLeft !== null
      ? 'Choose a plan'
      : 'Add a payment method';
  const billingDesc = storeLocked
    ? 'This store is locked (no free trial left on your account) — choose or pay for a plan to resume selling.'
    : trialDaysLeft !== null
      ? 'Pick a plan before your trial ends so your store keeps selling without interruption.'
      : 'Optional — add a card for your Solvexo subscription after the trial ends.';

  const verificationStatus = store?.verificationStatus ?? 'not_started';
  const verifyDesc = verificationStatus === 'pending' || verificationStatus === 'under_review'
    ? 'Submitted. Solvexo is reviewing your business details.'
    : verificationStatus === 'needs_info'
      ? 'Solvexo asked for more information. Reply to finish verification.'
      : verificationStatus === 'rejected'
        ? 'Your verification was not approved. Fix the details and resubmit.'
        : 'Get the “Verified business” badge and be listed on the Solvexo marketplace.';
  const verifyCta = verificationStatus === 'pending' || verificationStatus === 'under_review'
    ? 'View status'
    : verificationStatus === 'needs_info' || verificationStatus === 'rejected' ? 'Update details' : 'Verify now';

  // What this seller should do first, from their seller type + what they sell. Each task's done-state is a real count
  // (products by type, suppliers, courses) — never a claim. A task is skipped when its signal is unavailable.
  const focus = personalization?.focusTasks ?? [];
  const focusDone = (id: SetupFocusTaskId) => focus.find(f => f.id === id)?.done === true;
  const productTasks: SetupTask[] = [];
  if (focus.some(f => f.id === 'first_product_physical')) {
    productTasks.push({
      id: 'product-physical', label: 'Add your first physical product',
      desc: 'Add price and stock, then set shipping rates so buyers can order.',
      cta: 'Add product', Icon: Package, path: 'products/add', done: focusDone('first_product_physical'), manual: false,
    });
  }
  if (focus.some(f => f.id === 'first_product_digital')) {
    productTasks.push({
      id: 'product-digital', label: 'Add your first digital product',
      desc: 'Upload the file buyers get after paying — it lands in their download library automatically.',
      cta: 'Add product', Icon: FileDown, path: 'products/add', done: focusDone('first_product_digital'), manual: false,
    });
  }
  if (focus.some(f => f.id === 'first_course') && courseCount !== null) {
    productTasks.push({
      id: 'course', label: 'Create your first course',
      desc: 'Build lessons and quizzes, then link the course to a product to sell it.',
      cta: 'Create course', Icon: GraduationCap, path: 'digital', done: courseCount > 0, manual: false,
    });
  }
  if (focus.some(f => f.id === 'enable_license_keys')) {
    productTasks.push({
      id: 'license-keys', label: 'Give buyers a license key',
      desc: 'Open a digital product and switch on "Give each buyer a license key". Every copy a buyer buys gets its own key.',
      cta: 'Open products', Icon: FileDown, path: 'products', done: focusDone('enable_license_keys'), manual: false,
    });
  }
  if (focus.some(f => f.id === 'load_key_stock')) {
    productTasks.push({
      id: 'key-stock', label: 'Load your keys or voucher codes',
      desc: 'Open the product, switch on "Sell from a stock of keys", then paste your keys. Each order gets one key, never twice.',
      cta: 'Open products', Icon: FileDown, path: 'products', done: focusDone('load_key_stock'), manual: false,
    });
  }
  if (focus.some(f => f.id === 'first_membership_plan') && planCount !== null) {
    productTasks.push({
      id: 'membership-plan', label: 'Create your first membership plan',
      desc: 'Set a price and billing period under Digital, then lock files or courses behind it.',
      cta: 'Create plan', Icon: GraduationCap, path: 'digital', done: planCount > 0, manual: false,
    });
  }
  if (focus.some(f => f.id === 'first_service')) {
    productTasks.push({
      id: 'service', label: 'Add your first service',
      desc: 'Set a name, price, length and weekly hours under Appointments so clients can book a time.',
      cta: 'Add service', Icon: CalendarClock, path: 'appointments', done: focusDone('first_service'), manual: false,
    });
  }
  if (focus.some(f => f.id === 'first_supplier')) {
    productTasks.push({
      id: 'supplier', label: 'Add your first supplier',
      desc: 'Record who you buy from, then restock with purchase orders.',
      cta: 'Add supplier', Icon: Boxes, path: 'inventory', done: focusDone('first_supplier'), manual: false,
    });
  }

  const baseTasks: SetupTask[] = [
    {
      id: 'billing', label: billingLabel, desc: billingDesc, cta: storeLocked ? 'Unlock store' : 'Select a plan',
      Icon: CreditCard, path: 'plan-billing', done: hasPlatformPaymentMethod, manual: false,
    },
    {
      id: 'customize', label: 'Choose your store design',
      desc: 'Pick a theme that fits your brand, then customize colors and sections.',
      cta: 'Choose theme', Icon: Palette, path: 'online-store/themes', done: customized, manual: true,
    },
    {
      id: 'get-paid', label: 'Set up payments',
      desc: 'Cash on Delivery is already on. Connect an online payment provider, or add bank or wallet transfer details, so buyers can pay you at checkout.',
      cta: 'Activate payments', Icon: Wallet, path: 'settings/payment-methods', done: paymentsReady, manual: false,
    },
    {
      // Real state: StoreData.verificationStatus (no extra request). Done only once Solvexo approves.
      id: 'verify', label: 'Verify your business', desc: verifyDesc, cta: verifyCta,
      Icon: ShieldCheck, path: 'settings/verification', done: verificationStatus === 'verified', manual: false,
    },
    ...(productTasks.length > 0 ? productTasks : [{
      id: 'product', label: 'Add your first product',
      desc: 'List something for sale in your catalog.',
      cta: 'Add product', Icon: ShoppingBag, path: 'products/add', done: totalProducts > 0, manual: false,
    }]),
    {
      id: 'domain', label: 'Get a custom domain',
      desc: "Give your store a branded URL that's easy to find, trust, and remember.",
      cta: 'Set up domain', Icon: Globe2, path: 'settings/domains', done: domainDone, manual: false,
    },
    {
      id: 'shipping', label: 'Review shipping rates',
      desc: 'Set up the zones and rates you actually ship to.',
      cta: 'Review rates', Icon: Truck, path: 'shipping', done: (shippingZoneCount ?? 0) > 0, manual: false,
    },
  ];

  // Bring this seller's own priorities forward (billing always stays first); everything else keeps its order.
  const FOCUS_KEY: Record<string, SetupFocusTaskId> = {
    'product-physical': 'first_product_physical', 'product-digital': 'first_product_digital', course: 'first_course',
    'license-keys': 'enable_license_keys', 'key-stock': 'load_key_stock', 'membership-plan': 'first_membership_plan', service: 'first_service',
    supplier: 'first_supplier', shipping: 'shipping', verify: 'verify', domain: 'domain',
  };
  const rank = (id: string) => {
    if (id === 'billing') return -1;
    const i = focus.findIndex(f => f.id === FOCUS_KEY[id]);
    return i === -1 ? focus.length : i;
  };
  const tasks = [...baseTasks].sort((a, b) => rank(a.id) - rank(b.id));
  const suggestsPos = personalization?.recommendedApps.some(a => a.id === 'pos') ?? false;

  const doneCount = tasks.filter(t => t.done).length;

  // Nothing to show until the real signals have loaded (avoids a flash of
  // "0 done" before the actual state arrives), and nothing to show once
  // every task is genuinely done — the guide isn't meant to linger forever.
  if (!loaded || shippingZoneCount === null || doneCount === tasks.length) return null;

  return (
    // self-start while collapsed — opts out of the parent grid's
    // items-stretch when there's only a header to show, mirroring
    // RecentActivityCard's own collapsed treatment, so neither card ever
    // gets force-stretched into a tall card with an empty body.
    <div className={`dash-section-enter bg-white border border-bone rounded-2xl overflow-hidden flex flex-col`}>
      {/* Same header shape (icon badge + title + inline subtitle + chevron,
         one row, border only while expanded) as RecentActivityCard's own
         header — so the two collapsed cards land on the exact same height
         instead of one being taller because of a stacked two-line title. */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className={`w-full flex items-center gap-2.5 px-4 py-3 bg-transparent border-0 cursor-pointer text-left shrink-0 ${!collapsed ? 'border-b border-[#f3f2ec]' : ''}`}
      >
        <div className="w-7 h-7 rounded-lg bg-brand-pale-orange text-brand-orange flex items-center justify-center shrink-0">
          <ListChecks size={13} />
        </div>
        <div className="flex-1 min-w-0 flex items-baseline gap-2">
          <p className="text-[13px] font-bold text-charcoal shrink-0">Setup Guide</p>
          <span className="text-[12px] sm:text-[11px] text-slate truncate">{doneCount} of {tasks.length} done</span>
        </div>
        {collapsed ? <ChevronDown size={15} className="text-slate shrink-0" /> : <ChevronUp size={15} className="text-slate shrink-0" />}
      </button>

      {!collapsed && (
        <div className="flex flex-col">
          <div className="flex items-center gap-3 px-4 py-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream" aria-hidden>
              <div className="h-full rounded-full bg-brand-orange transition-[width] duration-700" style={{ width: `${(doneCount / tasks.length) * 100}%` }} />
            </div>
            <div className="flex gap-0.5 rounded-lg bg-mist p-[3px]" role="group" aria-label="Filter setup steps">
              {(['todo', 'done'] as const).map(v => (
                <button key={v} type="button" aria-pressed={tab === v} onClick={() => { setTab(v); setShowAll(false); }}
                  className={clsx('rounded-md border-0 px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer', tab === v ? 'bg-white text-carbon shadow-sm' : 'bg-transparent text-graphite')}>
                  {v === 'todo' ? `To do ${tasks.length - doneCount}` : `Done ${doneCount}`}
                </button>
              ))}
            </div>
          </div>
          {tasks.map(task => {
            const inTab = task.done === (tab === 'done');
            const index = tasks.filter(t => t.done === task.done).indexOf(task);
            return (
              <div key={task.id} className={clsx('items-center gap-3 border-t border-[#f3f2ec] px-4 py-2.5', inTab && (showAll || index < PHONE_TASK_CAP) ? 'flex' : 'hidden')}>
                <div className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${task.done ? 'bg-success-bg text-success' : 'bg-brand-pale-orange text-brand-orange'}`}>
                  {task.done ? <Check size={14} /> : <task.Icon size={14} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-[13px] font-semibold leading-[1.3] ${task.done ? 'text-slate line-through' : 'text-charcoal'}`}>{task.label}</p>
                  <p className="text-[12px] sm:text-[11.5px] text-slate mt-0.5 leading-[1.4]">{task.desc}</p>
                  {task.manual && (
                    <button type="button" onClick={toggleCustomized} className="mt-0.5 p-0 text-[11.5px] pointer-coarse:py-1 font-medium text-slate hover:text-brand-orange bg-transparent border-0 cursor-pointer underline">
                      {task.done ? 'Mark as not done' : 'Mark as done'}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/store/${storeId}/${task.path}`)}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-[5px] pointer-coarse:px-3.5 pointer-coarse:py-2.5 rounded-lg text-[12px] sm:text-[11px] font-semibold bg-cream border border-bone text-charcoal cursor-pointer transition-colors duration-150 hover:border-brand-orange/40 hover:bg-brand-pale-orange"
                >
                  {task.done ? 'View' : task.cta}
                  <ArrowRight size={10} />
                </button>
              </div>
            );
          })}
          {tasks.filter(t => t.done === (tab === 'done')).length > PHONE_TASK_CAP && (
            <button type="button" onClick={() => setShowAll(v => !v)} className="border-0 border-t border-solid border-[#f3f2ec] bg-transparent py-2.5 text-[12.5px] font-semibold text-brand-orange cursor-pointer">
              {showAll ? 'Show less' : `Show all ${tasks.filter(t => t.done === (tab === 'done')).length}`}
            </button>
          )}
          {suggestsPos && (
            // A suggestion, not a task: the POS app is a separate Android app, so it is never counted as "done" here.
            <div className="m-3 flex items-center gap-3 rounded-xl border border-dashed border-slate/40 p-3">
              <div className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 bg-brand-pale-orange text-brand-orange"><Smartphone size={14} /></div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] sm:text-[12.5px] font-semibold text-charcoal leading-[1.3]">Selling in person?</p>
                <p className="text-[12.5px] sm:text-[11px] text-slate mt-0.5 leading-[1.4]">The Solvexo POS app is a separate Android app that shares your products and stock with this store.</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/store/${storeId}/apps`)}
                className="shrink-0 flex items-center gap-1.5 px-2.5 py-[5px] pointer-coarse:px-3.5 pointer-coarse:py-2.5 rounded-lg text-[12px] sm:text-[11px] font-semibold bg-cream border border-bone text-charcoal cursor-pointer transition-colors duration-150 hover:border-brand-orange/40 hover:bg-brand-pale-orange"
              >
                Get the POS app <ArrowRight size={10} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
