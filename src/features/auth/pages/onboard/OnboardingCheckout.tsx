import { trialDaysForPlan } from '@/utils/planTrial';
import { useState, useEffect, Fragment, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, AlertTriangle, Check, ChevronDown, CreditCard, Globe, Landmark, Loader2, Minus, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/comman/ui/Button';
import { SolvexoLogo } from '@/components/comman/ui/SolvexoLogo';
import {
  apiCreateOnboardingSetupIntent, apiConfirmOnboardingPaymentMethod,
  type PlatformPlan,
} from '@/api/services/platformPlans';
import { StripeCardSetup, isStripeConfigured } from './StripeCardSetup';
import { pickCheckoutPlan, type OnboardingBilling } from './onboardingPlans';
import { maxYearlySavingsPercent } from '@/utils/planPricing';
import { PlatformTaxNote } from '@/components/comman/PlatformTaxNote';
import { salesMailto } from '@/utils/contact';
import { useSiteText } from '@/i18n/site/useSiteText';
import { useSiteLang } from '@/i18n/site/siteLangContext';
import { planDisplayName } from './onboardingPlans';
import { ONBOARDING_CHECKOUT_TEXT } from './OnboardingCheckout.text';
import { localizeCheckoutText, localPriceNote, type LocalCurrency } from '@/features/buyer/pages/pricing/localPrice';
import { usePlanBankTransfer } from '@/features/seller/store/Dashboard/Manage/usePlanBankTransfer';
import { CheckoutBankTransfer } from './CheckoutBankTransfer';

type CheckoutText = typeof ONBOARDING_CHECKOUT_TEXT.en;

/** Same-day-next-month arithmetic, clamped so Jan 31 + 1 month is Feb 28/29, not Mar 3. */
function addMonths(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
  return r;
}
const fmtDate = (d: Date, locale = 'en-US') => d.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });

// ── Shopify-style checkout: dark panel (plan + offer) left, card form right ────
// Real full-viewport page outside the wizard's split layout. Submitting the
// card charges it immediately — `onSubscribe` (owned by OnboardingPage) creates
// the store if it doesn't exist yet and buys the plan with billImmediately.
export function OnboardingCheckoutPage({
  plans, selectedPlanId, billing, paidPlanId, trialDurationDays, hasCardOnFile = false,
  onSubscribe, onContinue, onStartTrial, onViewPlans, onBack, taxStoreId, headerExtra, localCurrency, bankTransfer,
}: {
  /**
   * Offer "Bank transfer" next to the card (Pakistan stores). `storeId` is null while onboarding has not created the
   * store yet — `ensureStore` creates it when the seller starts the transfer. `onPaid` runs once a receipt opened the plan.
   */
  bankTransfer?: { storeId: string | null; ensureStore?: (planId: string) => Promise<string>; onPaid: (planId: string, storeId: string) => void } | null;
  /** The store's local currency (Pakistan → Rs): prices show in it, with the US$ that is really billed next to it. */
  localCurrency?: LocalCurrency | null;
  /** Extra controls in the top bar (the blocking plan gate puts the store switcher + Log out here). */
  headerExtra?: ReactNode;
  /** The store being billed: when given, the exact Solvexo tax on today's charge is shown. */
  taxStoreId?: string;
  plans: PlatformPlan[]; selectedPlanId: string | null; billing: OnboardingBilling;
  paidPlanId: string | null; trialDurationDays: number;
  /** The seller already has a card saved — offer one-click "Subscribe" instead of the card form. */
  hasCardOnFile?: boolean;
  /** Charges the plan now. Throws an Error whose message is shown to the seller. */
  onSubscribe: (planId: string) => Promise<void>;
  onContinue: () => void; onStartTrial?: () => void; onViewPlans: () => void; onBack?: () => void;
}) {
  const plan = pickCheckoutPlan(plans, selectedPlanId);
  // The chosen plan's own trial length (a plan without one shows Basic's).
  const trialDays = trialDaysForPlan(plan, plans, trialDurationDays) ?? trialDurationDays;
  const tBase = useSiteText(ONBOARDING_CHECKOUT_TEXT);
  const { pageLang } = useSiteLang();
  const local = pageLang === 'en' ? localCurrency ?? null : null;
  const t = localizeCheckoutText(tBase, local);
  const planName = plan ? planDisplayName(plan, pageLang) : '';
  const fd = (d: Date) => fmtDate(d, t.dateLocale);
  const stripeReady = isStripeConfigured();
  const [clientSecret, setClientSecret] = useState('');
  // The card form could not be loaded (the message itself is in the page language, see below).
  const [intentError, setIntentError] = useState(false);
  const [payError, setPayError] = useState('');
  const [paying, setPaying] = useState(false);
  const [domainOpen, setDomainOpen] = useState(false);
  // True once Stripe + our backend confirmed a card for this seller — a failed
  // charge can then be retried without re-typing the card.
  const [cardOnFile, setCardOnFile] = useState(hasCardOnFile);
  const paid = !!plan && paidPlanId === plan._id;

  // Bank transfer: only on the English page (the steps are in English) and for a paid plan not paid yet. With a store,
  // it shows once Super Admin offers it to this store; before the store exists the server answers when the seller starts.
  const bankOffered = !!bankTransfer && pageLang === 'en' && !!plan && !plan.isFree && !paid;
  const bt = usePlanBankTransfer(bankOffered ? bankTransfer!.storeId : null);
  const showBank = bankOffered && (bankTransfer!.storeId === null || (bt.data?.available === true && (!!bt.data.open || bt.data.plans.some(p => p.platformPlanId === plan!._id))));
  // Until the seller picks one: card, or the bank transfer already under way.
  const [picked, setMethod] = useState<'card' | 'bank' | null>(null);
  const method = picked ?? (bt.data?.available && bt.data.open ? 'bank' : 'card');
  const payByBank = showBank && method === 'bank';
  const needsCardForm = !!plan && !plan.isFree && !paid && !cardOnFile && !payByBank;

  useEffect(() => {
    if (!stripeReady || !needsCardForm) return;
    let cancelled = false;
    apiCreateOnboardingSetupIntent()
      .then(res => { if (!cancelled) setClientSecret(res.data.clientSecret); })
      .catch(() => { if (!cancelled) setIntentError(true); });
    return () => { cancelled = true; };
  }, [stripeReady, needsCardForm]);

  const charge = async () => {
    if (!plan) return;
    setPaying(true); setPayError('');
    try {
      await onSubscribe(plan._id);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : t.paymentFailed);
    } finally {
      setPaying(false);
    }
  };

  const handleConfirmed = async (setupIntentId: string) => {
    setPaying(true); setPayError('');
    try {
      await apiConfirmOnboardingPaymentMethod(setupIntentId);
      setCardOnFile(true);
    } catch {
      setPayError(t.cardNotConfirmed);
      setPaying(false);
      return;
    }
    setPaying(false);
    await charge();
  };

  const yearly = billing === 'annual';
  const monthly = plan?.monthlyPriceUSD ?? 0;
  const yearlyTotal = plan?.yearlyPriceUSD ?? monthly * 12;
  const hasIntro = !!plan && !yearly && plan.introOfferEnabled && plan.introPriceUSD != null && plan.introDurationCycles != null;
  const cycles = plan?.introDurationCycles ?? 0;
  const dueToday = !plan ? 0 : yearly ? yearlyTotal : hasIntro ? plan.introPriceUSD! : monthly;
  const payLabel = t.payLabel(dueToday);

  // Real dates, computed from today — what the seller would actually be billed
  // if they subscribed right now (same anchor the backend's monthly cycle uses).
  const today = new Date();
  const introEnd = addMonths(today, cycles);
  const nextCharge = yearly ? addMonths(today, 12) : addMonths(today, 1);
  const schedule: { when: string; what: string }[] = !plan || plan.isFree ? [] : yearly
    ? [{ when: t.today, what: t.money(yearlyTotal) }, { when: fd(nextCharge), what: t.perYearRenews(yearlyTotal) }]
    : hasIntro
      ? [
          ...Array.from({ length: cycles }, (_, i) => ({ when: i === 0 ? t.today : fd(addMonths(today, i)), what: t.money(plan.introPriceUSD!) })),
          { when: fd(introEnd), what: t.perMonthThen(monthly) },
        ]
      : [{ when: t.today, what: t.money(monthly) }, { when: fd(nextCharge), what: t.perMonthThen(monthly) }];
  const firstFullCharge = hasIntro ? introEnd : nextCharge;

  const headline = !plan ? t.startTrial
    : plan.isFree ? t.startOn(planName)
    : hasIntro ? t.startFor(planName, plan.introPriceUSD!) : t.startOn(planName);
  const subline = !plan ? t.trialSubline(trialDays)
    : plan.isFree ? t.freeSubline
    : yearly ? t.yearlySubline(yearlyTotal, fd(nextCharge))
    : hasIntro ? t.introSubline(plan.introPriceUSD!, fd(introEnd))
    : t.monthlySubline(monthly, fd(nextCharge));

  return (
    <div className="fixed inset-0 z-50 bg-cream overflow-y-auto" data-lenis-prevent>
      <div className="px-6 md:px-8 pt-6 flex items-center justify-between">
        <SolvexoLogo size={34} variant="dark" />
        <div className="flex items-center gap-3">
          {onBack && <button type="button" onClick={onBack} disabled={paying || !!paidPlanId}
            className="text-[12.5px] font-semibold text-slate hover:text-carbon disabled:opacity-40 inline-flex items-center gap-1.5 bg-transparent border-0 cursor-pointer">
            <ArrowLeft size={13} className="rtl:-scale-x-100" /> {t.back}
          </button>}
          {headerExtra}
        </div>
      </div>

      <div className="max-w-[980px] mx-auto px-4 md:px-8 py-6 md:py-8">
        <div className="grid md:grid-cols-2 md:h-[510px] md:p-2 md:ps-0 rounded-[26px] overflow-hidden border border-bone bg-gradient-to-br from-carbon via-[#241f1b] to-brand-deep-orange">
          {/* Left — plan + offer */}
          <div className="p-8 md:p-10 flex flex-col min-h-[320px]">
            <h1 className="text-[32px] md:text-[40px] leading-[1.08] font-normal tracking-[-0.02em] text-white mb-6 max-w-[440px]">{headline}</h1>
            <p className="text-[16px] text-white/85 mb-2">{subline}</p>
            <p className="text-[16px] text-white/85">{t.noCommitment}</p>

            {schedule.length > 0 && (
              <ol className="mt-8 max-w-[360px]">
                {schedule.map((s, i) => (
                  <li key={i} className="relative flex items-baseline justify-between gap-6 ps-6 pb-5 last:pb-0 text-[14px]">
                    {/* timeline: dot per charge, hairline between them */}
                    <span className={clsx('absolute start-0 top-[7px] size-[9px] rounded-full', i === 0 ? 'bg-brand-orange' : 'bg-white/30')} />
                    {i < schedule.length - 1 && <span className="absolute start-[4px] top-[20px] bottom-[-2px] w-px bg-white/15" />}
                    <span className={i === 0 ? 'text-white' : 'text-white/60'}>{s.when}</span>
                    <span className={clsx('text-end', i === 0 ? 'text-white' : 'text-white/60')}>{s.what}</span>
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-auto pt-10">
              <button type="button" onClick={onViewPlans} disabled={paying || !!paidPlanId}
                className="text-[15px] font-semibold text-white underline underline-offset-4 bg-transparent border-0 cursor-pointer p-0 disabled:opacity-40">
                {t.viewAllPlans}
              </button>
            </div>
          </div>

          {/* Right — payment */}
          <div className="bg-white rounded-[18px] p-6 md:px-7 md:py-4 flex flex-col justify-start md:overflow-y-auto">
            {plan && !plan.isFree && !paid && onStartTrial && (
              <div className="flex justify-end mb-2">
                <button type="button" onClick={onStartTrial} disabled={paying}
                  className="text-[12.5px] font-semibold text-slate hover:text-carbon disabled:opacity-40 bg-transparent border-0 cursor-pointer p-0">
                  {t.skipToTrial(trialDays)}
                </button>
              </div>
            )}
            {plan && !plan.isFree && plan.limits.customDomainAllowed && (
              <div className="mb-2 rounded-xl bg-brand-pale-orange">
                <button type="button" onClick={() => setDomainOpen(o => !o)} aria-expanded={domainOpen}
                  className="w-full flex items-center gap-[10px] px-[14px] py-[8px] bg-transparent border-0 cursor-pointer text-start">
                  <Globe size={16} className="shrink-0 text-brand-deep-orange" />
                  <span className="flex-1 text-[13.5px] text-carbon">{t.includesDomain}</span>
                  <ChevronDown size={16} className={clsx('shrink-0 text-carbon transition-transform duration-300 ease-out', domainOpen && 'rotate-180')} />
                </button>
                {/* grid-rows 0fr → 1fr animates to the content's real height — a smooth
                    open/close with no fixed max-height guess. */}
                <div className={clsx(
                  'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
                  domainOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}>
                  <div className="overflow-hidden">
                    <p className="px-[14px] pb-3 text-[12.5px] text-charcoal leading-[1.5]">
                      {t.domainDetail(planName)}
                    </p>
                  </div>
                </div>
              </div>
            )}
            {showBank && (
              <div role="group" aria-label={t.paymentMethod} className="mb-3 grid grid-cols-2 gap-1 rounded-full bg-cream border border-bone p-1">
                {(['card', 'bank'] as const).map(m => (
                  <button key={m} type="button" aria-pressed={method === m} disabled={paying} onClick={() => setMethod(m)}
                    className={clsx('rounded-full py-[7px] text-[13px] font-semibold border-0 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors duration-200 disabled:opacity-40',
                      method === m ? 'bg-white text-carbon shadow-sm' : 'bg-transparent text-slate hover:text-carbon')}>
                    {m === 'card' ? <CreditCard size={14} /> : <Landmark size={14} />} {m === 'card' ? t.payByCard : t.payByBank}
                  </button>
                ))}
              </div>
            )}
            {!plan ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 rounded-lg bg-cream px-[14px] py-[12px] text-[13px] text-slate">
                  <CreditCard size={14} className="shrink-0" /> {t.noPaidPlans}
                </div>
                {onStartTrial && <Button variant="primary" size="lg" fullWidth onClick={onStartTrial}>
                  {t.startFreeTrial(trialDays)} <ArrowRight size={14} className="inline align-middle ms-1 rtl:-scale-x-100" />
                </Button>}
              </div>
            ) : plan.isFree ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 rounded-lg bg-success-bg px-[14px] py-[12px]">
                  <ShieldCheck size={16} className="text-success shrink-0" />
                  <p className="text-[12.5px] text-success">{t.planIsFree(planName)}</p>
                </div>
                <Button variant="primary" size="lg" fullWidth onClick={onContinue}>
                  {t.continue} <ArrowRight size={14} className="inline align-middle ms-1 rtl:-scale-x-100" />
                </Button>
              </div>
            ) : paid ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 rounded-lg bg-success-bg px-[14px] py-[12px]">
                  <ShieldCheck size={16} className="text-success shrink-0" />
                  <p className="text-[12.5px] text-success">{t.paymentSuccess(planName)}</p>
                </div>
                <Button variant="primary" size="lg" fullWidth onClick={onContinue}>
                  {t.continue} <ArrowRight size={14} className="inline align-middle ms-1 rtl:-scale-x-100" />
                </Button>
              </div>
            ) : payByBank ? (
              <CheckoutBankTransfer
                bt={bt}
                storeId={bankTransfer!.storeId}
                ensureStore={bankTransfer!.ensureStore}
                plan={plan}
                planName={planName}
                t={t}
                onPaid={storeId => bankTransfer!.onPaid(plan._id, storeId)}
              />
            ) : !stripeReady ? (
              <div className="flex items-center gap-2 rounded-lg bg-cream px-[14px] py-[12px] text-[12.5px] text-slate">
                <CreditCard size={14} className="shrink-0" /> {t.cardUnavailable}
              </div>
            ) : cardOnFile ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 rounded-lg bg-cream px-[14px] py-[12px] text-[12.5px] text-carbon">
                  <CreditCard size={14} className="shrink-0 text-brand-orange" /> {t.cardSaved}
                </div>
                {payError && (
                  <div className="flex items-start gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] text-[12.5px] text-error">
                    <AlertTriangle size={14} className="shrink-0 mt-[2px]" /> {payError}
                  </div>
                )}
                <Button variant="primary" size="lg" fullWidth loading={paying} onClick={charge}>{payLabel}</Button>
                <button type="button" disabled={paying} onClick={() => { setClientSecret(''); setIntentError(false); setCardOnFile(false); setPayError(''); }}
                  className="text-[12.5px] font-semibold text-slate hover:text-carbon bg-transparent border-0 cursor-pointer">
                  {t.useDifferentCard}
                </button>
              </div>
            ) : intentError ? (
              <div className="flex items-center gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] text-[12.5px] text-error">
                <AlertTriangle size={14} className="shrink-0" /> {t.cardFormError}
              </div>
            ) : clientSecret ? (
              <div>
                <StripeCardSetup
                  clientSecret={clientSecret}
                  onConfirmed={handleConfirmed}
                  submitLabel={payLabel}
                  footnote={t.securedFootnote}
                />
                {paying && <p className="text-[11px] text-slate mt-2 text-center">{t.processing}</p>}
                {payError && (
                  <div className="flex items-start gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] text-[12.5px] text-error mt-3">
                    <AlertTriangle size={14} className="shrink-0 mt-[2px]" /> {payError}
                  </div>
                )}
                <p className="text-[11px] text-slate text-center leading-[1.5] mt-2">
                  {t.agreeCharge(yearly ? t.amountPerYear(yearlyTotal) : t.amountPerMonth(monthly), planName, fd(firstFullCharge))}
                </p>
                {taxStoreId && <PlatformTaxNote storeId={taxStoreId} amountUSD={dueToday} className="text-[12px] text-charcoal text-center mt-1" />}
                {local && <p className="text-[11px] leading-[1.5] text-slate text-center mt-1.5">{localPriceNote(local)}</p>}
              </div>
            ) : (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={22} className="text-brand-orange animate-spin" />
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

// ── "View all plans" — Shopify-style: plan columns on top, "Compare plans" grid below ──
type Cell = string | boolean | null;
const fmt = (n: number) => n.toLocaleString('en-US');
const num = (v: number | undefined, t: CheckoutText): Cell => v === undefined ? null : v < 0 ? t.unlimited : fmt(v);
const flag = (v: boolean | undefined): Cell => v === undefined ? null : v;
/** A feature with no plan gate in Solvexo — every plan has it. */
const ALL: (p: PlatformPlan, t: CheckoutText) => Cell = () => true;
const moPrice = (n: number | null | undefined, t: CheckoutText): Cell => typeof n === 'number' ? t.moPrice(String(n % 1 ? n.toFixed(2) : n)) : null;

// The compare table, grouped by Solvexo module. Rows with `ALL` are features that exist
// in the product but aren't gated by plan (so every plan includes them); every other row
// reads the plan's real, backend-enforced limit — see platform-plan.catalog.ts in the API.
// Never add a row for something Solvexo doesn't actually do (no analytics tier). Sales/promotions and banners are unlimited, so they get no row.
const COMPARE: { group: keyof CheckoutText['groups']; rows: { key: keyof CheckoutText['rows']; get: (p: PlatformPlan, t: CheckoutText) => Cell }[] }[] = [
  { group: 'pricing', rows: [
    { key: 'payMonthly', get: (p, t) => p.isCustomPricing ? t.custom : moPrice(p.monthlyPriceUSD, t) },
    { key: 'payYearly', get: (p, t) => p.isCustomPricing ? t.custom : moPrice(p.yearlyPriceUSD != null ? Math.round(p.yearlyPriceUSD / 12) : null, t) },
    { key: 'noCommission', get: ALL },
    { key: 'gatewayFee', get: p => p.limits.transactionFeeRate === undefined ? null : `${Number((p.limits.transactionFeeRate * 100).toFixed(2))}%` },
  ] },
  { group: 'store', rows: [
    { key: 'themes', get: ALL },
    { key: 'pages', get: ALL },
    { key: 'customDomain', get: p => flag(p.limits.customDomainAllowed) },
  ] },
  { group: 'products', rows: [
    { key: 'products', get: (p, t) => num(p.limits.maxProducts, t) },
    { key: 'orders', get: ALL },
    { key: 'giftCards', get: ALL },
    { key: 'discounts', get: ALL },
  ] },
  { group: 'inventory', rows: [
    { key: 'inventory', get: ALL },
    { key: 'locations', get: (p, t) => num(p.limits.maxPosLocations, t) },
  ] },
  { group: 'team', rows: [
    { key: 'staff', get: (p, t) => num(p.limits.maxStaffAccounts, t) },
    { key: 'roles', get: ALL },
  ] },
  { group: 'marketing', rows: [
    { key: 'emailCampaigns', get: p => flag(p.limits.emailCampaignsAllowed) },
    { key: 'abandonedCart', get: p => flag(p.limits.abandonedCartRecoveryAllowed) },
    { key: 'loyalty', get: p => flag(p.limits.loyaltyProgramAllowed) },
    { key: 'emailsPerMonth', get: (p, t) => num(p.limits.monthlyEmailSends, t) },
    { key: 'b2b', get: p => flag(p.limits.b2bWholesaleAllowed) },
    { key: 'b2bCatalogs', get: (p, t) => (p.limits.b2bWholesaleAllowed ? num(p.limits.maxB2BCatalogs, t) : null) },
    { key: 'memberships', get: p => flag(p.limits.digitalMembershipsAllowed) },
    { key: 'licenseKeys', get: p => flag(p.limits.digitalLicensesAllowed) },
    { key: 'courses', get: p => flag(p.limits.digitalCoursesAllowed) },
    { key: 'newsletter', get: ALL },
    { key: 'reviews', get: ALL },
  ] },
  { group: 'seo', rows: [
    { key: 'seoAudit', get: p => flag(p.limits.advancedSeoToolsAllowed) },
    { key: 'redirects', get: p => flag(p.limits.customRedirectsAllowed) },
    { key: 'searchConsole', get: p => flag(p.limits.searchConsoleIntegrationAllowed) },
  ] },
  { group: 'shipping', rows: [
    { key: 'shippingZones', get: ALL },
    { key: 'carrierRates', get: p => flag(p.limits.calculatedShippingRatesAllowed) },
    { key: 'markets', get: (p, t) => num(p.limits.maxMarkets, t) },
  ] },
  { group: 'apps', rows: [
    { key: 'integrations', get: ALL },
    { key: 'customFields', get: ALL },
    { key: 'mobileApp', get: ALL },
  ] },
  { group: 'support', rows: [
    { key: 'pos', get: p => flag(p.limits.posAllowed) },
    { key: 'webhooksApi', get: p => flag(p.limits.apiWebhooksAllowed) },
    { key: 'prioritySupport', get: p => flag(p.limits.prioritySupport) },
    { key: 'accountManager', get: p => flag(p.limits.dedicatedAccountManager) },
  ] },
];

function CellView({ v }: { v: Cell }) {
  if (v === true) {
    return (
      <span className="inline-flex size-[24px] items-center justify-center rounded-full bg-success">
        <Check size={14} strokeWidth={3} className="text-white" />
      </span>
    );
  }
  if (v === false || v === null) return <Minus size={18} className="text-slate/50" />;
  return <span className="text-carbon">{v}</span>;
}

// Shopify's "Select a plan" page, in Solvexo's theme: a dark bar on top, a big
// rounded sheet below it holding the plan cards (one card per plan) and, under
// them, the "Compare plans" table — bare rows, a sticky header with the select
// buttons, filled check marks. Only the actions use Solvexo orange.
export function OnboardingPlansPage({ plans, selectedPlanId, billing, onBillingChange, onSelect, onClose, title, headerExtra, localCurrency }: {
  /** The store's local currency (Pakistan → Rs): prices show in it, with the US$ that is really billed in the note. */
  localCurrency?: LocalCurrency | null;
  /** Extra controls on the right of the top bar (the blocking plan gate puts the store switcher + Log out here). */
  headerExtra?: ReactNode;
  plans: PlatformPlan[]; selectedPlanId: string | null;
  billing: OnboardingBilling; onBillingChange: (b: OnboardingBilling) => void;
  onSelect: (planId: string) => void;
  /** Omit to hide the close button (a blocking gate has nothing to go back to). */
  onClose?: () => void; title?: string;
}) {
  const tBase = useSiteText(ONBOARDING_CHECKOUT_TEXT);
  const { pageLang } = useSiteLang();
  const local = pageLang === 'en' ? localCurrency ?? null : null;
  const t = localizeCheckoutText(tBase, local);
  const nameOf = (p: PlatformPlan) => planDisplayName(p, pageLang);
  // Plan descriptions and bullets come from the API in English: on the Arabic page they keep their own
  // (left-to-right) word order and punctuation, aligned right with the rest of the card.
  const apiText = pageLang === 'ar' ? { dir: 'auto', className: 'text-right' } : { dir: undefined, className: undefined };
  const list = [...plans].sort((a, b) => a.sortOrder - b.sortOrder);
  const current = pickCheckoutPlan(plans, selectedPlanId)?._id ?? null;
  // One label column + one column per plan — shared by the sticky header and every row.
  const cols = { gridTemplateColumns: `minmax(0,1.6fr) repeat(${list.length}, minmax(0,1fr))` };

  const introOf = (p: PlatformPlan) =>
    billing === 'monthly' && !p.isFree && p.introOfferEnabled && p.introPriceUSD != null && p.introDurationCycles != null
      ? { price: p.introPriceUSD, cycles: p.introDurationCycles } : null;

  const pickLabel = (p: PlatformPlan) => p.isCustomPricing ? t.contactSales : current === p._id ? t.continueWith(nameOf(p)) : p.isFree ? t.chooseFree : t.selectNamed(nameOf(p));
  // Enterprise has no self-serve checkout — it's a sales conversation, then an admin assigns it.
  const choose = (p: PlatformPlan) => {
    if (p.isCustomPricing) { window.location.href = salesMailto(`${p.name} Plan Inquiry`); return; }
    onSelect(p._id);
  };
  const btn = 'rounded-full bg-brand-orange text-white font-semibold cursor-pointer border-0 transition-colors duration-200 hover:bg-brand-deep-orange';

  // `data-lenis-prevent` — this page renders `fixed`, outside RootLayout's flow,
  // so Lenis would otherwise swallow wheel/touch events instead of letting the
  // sheet's own `overflow-y-auto` scroll.
  return (
    // Slides up from the bottom over the checkout (and back down on close) —
    // the parent keeps the checkout mounted underneath and wraps this in
    // AnimatePresence so the exit animation plays too.
    <motion.div
      className="fixed inset-0 z-[60] bg-carbon"
      data-lenis-prevent
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}
    >
      <div className="h-16 px-4 md:px-8 flex items-center justify-between gap-3">
        <SolvexoLogo size={32} variant="light" />
        {headerExtra}
      </div>

      <div className="absolute inset-x-0 top-16 bottom-0 bg-cream rounded-t-[28px] overflow-y-auto scroll-smooth">
        {onClose && (
          <button type="button" onClick={onClose} aria-label={t.close}
            className="fixed end-3 md:end-5 top-[84px] z-40 size-10 rounded-full bg-white border border-bone hover:bg-bone text-carbon flex items-center justify-center cursor-pointer transition-colors duration-200">
            <X size={18} />
          </button>
        )}

        <motion.div
          className="px-4 md:px-10 lg:px-[88px] pt-10 pb-20 max-w-[1360px] mx-auto"
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="text-[26px] md:text-[34px] font-semibold tracking-[-0.01em] text-carbon text-center mb-6">{title ?? t.selectPlan}</h1>

          {list.some(p => !p.isFree) && (
            <div className="flex justify-center mb-8">
              <div className="relative inline-grid grid-cols-2 bg-white border border-bone rounded-full p-1" role="group" aria-label={t.billingInterval}>
                {/* sliding pill */}
                <span
                  className="absolute top-1 bottom-1 start-1 w-[calc(50%-4px)] rounded-full bg-brand-orange transition-transform duration-300 ease-out"
                  // Slides toward the end side: right in English, left in Arabic (right-to-left).
                  style={{ transform: billing === 'annual' ? (pageLang === 'ar' ? 'translateX(-100%)' : 'translateX(100%)') : 'translateX(0)' }}
                />
                {(['monthly', 'annual'] as const).map(b => (
                  <button key={b} type="button" onClick={() => onBillingChange(b)} aria-pressed={billing === b}
                    className="relative z-10 px-7 py-2 rounded-full cursor-pointer flex items-center justify-center gap-[6px] border-0 bg-transparent">
                    <span className={clsx('text-[13px] capitalize transition-colors duration-300', billing === b ? 'font-semibold text-white' : 'font-medium text-slate')}>{t[b]}</span>
                    {b === 'annual' && maxYearlySavingsPercent(plans) > 0 && <span className={clsx('text-[10px] font-semibold transition-colors duration-300', billing === b ? 'text-white/90' : 'text-success')}>{t.save(maxYearlySavingsPercent(plans))}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* One card per plan */}
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
            {list.map(p => {
              const intro = introOf(p);
              const monthly = p.monthlyPriceUSD ?? 0;
              const annual = billing === 'annual';
              const yearlyTotal = p.yearlyPriceUSD ?? monthly * 12;
              const perMonth = annual ? Math.round(yearlyTotal / 12) : monthly;
              return (
                <div key={p._id} className={clsx(
                  'flex flex-col rounded-2xl bg-white border p-5',
                  current === p._id ? 'border-brand-orange' : 'border-bone',
                )}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[18px] font-semibold text-carbon leading-tight">{nameOf(p)}</p>
                    {intro && (
                      <span className="shrink-0 text-[11px] font-medium text-success bg-success-bg rounded-full px-[9px] py-[3px]">
                        {t.monthOffer(intro.cycles)}
                      </span>
                    )}
                  </div>
                  <p {...apiText} className={clsx('text-[13px] text-slate mt-1 mb-4 min-h-[36px] leading-[1.4]', apiText.className)}>{p.description ?? ' '}</p>
                  <div className="flex items-baseline gap-[6px] mb-1">
                    {intro && <span className="text-[15px] text-slate line-through">{local ? t.money(monthly) : `$${monthly}`}</span>}
                    <span className="text-[26px] font-semibold text-carbon leading-none">{p.isCustomPricing ? t.custom : p.isFree ? t.free : t.money(intro ? intro.price : perMonth)}</span>
                    {!p.isFree && !p.isCustomPricing && <span className="text-[12px] text-slate">{t.perMonthUnit}</span>}
                  </div>
                  <p className="text-[12px] text-slate mb-4 min-h-[16px]">
                    {p.isFree || p.isCustomPricing ? ' ' : intro ? t.introThen(intro.cycles, monthly) : annual ? t.billedYearly(yearlyTotal) : ' '}
                  </p>
                  <button type="button" onClick={() => choose(p)} className={clsx(btn, 'w-full py-[11px] text-[14px] mb-5')}>
                    {pickLabel(p)}
                  </button>
                  <ul className="flex flex-col gap-[9px]">
                    {(p.featureBullets ?? []).slice(0, 5).map(f => (
                      <li key={f} {...apiText} className={clsx('text-[13px] text-charcoal leading-[1.4]', apiText.className)}>{f}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Compare plans — straight on the sheet, no card around it */}
          <div className="mt-14">
            <div className="sticky top-0 z-20 -mx-4 md:-mx-10 lg:-mx-[88px] px-4 md:px-10 lg:px-[88px] bg-cream border-b border-bone">
              <div className="grid items-center gap-x-7 gap-y-4 py-4" style={cols}>
                <h2 className="text-[20px] md:text-[26px] font-semibold tracking-[-0.01em] text-carbon">{t.comparePlans}</h2>
                {list.map(p => (
                  <button key={p._id} type="button" onClick={() => choose(p)}
                    className={clsx(btn, 'w-full py-[9px] md:py-[10px] px-2 text-[12px] md:text-[14px] truncate')}>
                    {pickLabel(p)}
                  </button>
                ))}
              </div>
            </div>

            {COMPARE.map(g => (
              <Fragment key={g.group}>
                <div className="pt-10 pb-4 text-[17px] font-medium text-carbon">{t.groups[g.group]}</div>
                {g.rows.map(r => (
                  <div key={r.key} className="grid items-center gap-x-7 py-[21px] border-t border-bone text-[14px] md:text-[16px] text-charcoal" style={cols}>
                    <span className="pe-2">{t.rows[r.key]}</span>
                    {list.map(p => <span key={p._id} className="flex justify-center text-center"><CellView v={r.get(p, t)} /></span>)}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>

          {local && <p className="mt-14 text-[12.5px] leading-[1.6] text-charcoal max-w-[900px]">{localPriceNote(local)}</p>}
          <p className={local ? 'mt-2 text-[12px] text-slate leading-[1.6] max-w-[900px]' : 'mt-14 text-[12px] text-slate leading-[1.6] max-w-[900px]'}>
            {t.footer}
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}
