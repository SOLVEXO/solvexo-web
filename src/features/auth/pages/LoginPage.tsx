import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { safeRedirectPath } from '@/utils/safeRedirect';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useLogin } from '@/hooks/auth/useLogin';
import { useSocialLogin } from '@/hooks/auth/useSocialLogin';
import { Button } from '@/components/comman/ui/Button';
import { Input } from '@/components/comman/ui/Input';
import { Avatar } from '@/components/comman/ui/Avatar';
import { SocialLoginRow } from '@/components/comman/ui/SocialIcons';
import { Eye, EyeOff, Mail, LogIn, ShieldCheck, Sparkles, Store, AlertTriangle, Info, ArrowLeft, ChevronRight, UserPlus } from 'lucide-react';
import { useForm } from '@/hooks/useForm';
import { loginSchema, type LoginFormData } from '@/utils/validation/schemas';
import { TokenStorage, LastRolePreference, RememberedAccount, getRoleRedirect, apiResendOtp, AuthContext, type AppRole } from '@/api/services/auth';
import { resolveSellerDestinationRemote } from '@/utils/sellerRouting';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { TwoFactorStep } from '@/features/auth/components/TwoFactorStep';
import { MagneticButton } from '@/components/comman/motion/MagneticButton';
import { motion } from 'motion/react';
import { useSiteText } from '@/i18n/site/useSiteText';
import { useSiteLang } from '@/i18n/site/siteLangContext';
import { LOGIN_TEXT } from './LoginPage.text';
import { AUTH_SHARED_TEXT, formError } from './authPages.text';
import { StatusScreen } from '@/components/comman/status/StatusScreen';

// Same spinner RootLayout.tsx shows for a lazy-loaded route (not exported
// from there, so duplicated here rather than reworking that file's exports
// for one shared line) — see the blank-page fix below for why this exists.
function RedirectingSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[55vh]">
      <div className="w-5 h-5 rounded-full border-2 border-brand-orange border-t-transparent animate-spin" />
    </div>
  );
}

const fadeSlide = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const } };

// Same 3 lines the onboarding wizard opens with (OnboardingPage.tsx) — one
// consistent voice across the whole seller funnel, not a fresh (and
// previously stale, buyer/marketplace-flavored) set per screen. Login is
// seller-only now (see SELLER_ONLY_LOGIN below), so "curated marketplace of
// independent creators" / "secure payments on every purchase" — both real
// BUYER-checkout language — no longer described what this page is for.
// The text lives in AUTH_SHARED_TEXT.sellerHighlights (one per icon, same order).
const HIGHLIGHT_ICONS = [Store, Sparkles, ShieldCheck];

// Three possible openings, exactly mirroring Google's real account-chooser
// flow (see RememberedAccount, api/services/auth.ts — a device-local UX
// shortcut, never an identity check). The current phase lives in the URL
// itself (`?step=password`, matching Google's own .../identifier vs .../pwd
// URL split) rather than only in component state — every explicit step
// change (picking an account, going back, adding a new account) is a real
// navigation with its own history entry, so the browser back button and a
// bookmarked/shared link both land on the right phase instead of always
// resetting to step one:
//  1. No `step` param, a RememberedAccount exists → an account-picker
//     screen: the account as one clickable row (avatar + name + email) plus
//     a real "Add new account" button below it — nothing else.
//  2. `?step=password` (that row was clicked) → the account becomes a small
//     locked summary at the top, with just the password field + Sign In
//     button below it.
//  3. `?new=1` (no remembered account, or "Add new account" was clicked) →
//     the fresh flow: stacked social pills, then a single email field, with
//     `?step=password` following automatically once an email has actually
//     been typed (Google-style progressive disclosure) rather than showing
//     both at once — that particular transition uses `replace` so typing
//     doesn't spam browser history.
// Business rule (frontend-only, deliberately reversible): the web login form
// only ever signs in as a seller today — buyer login is hidden, not deleted,
// since it may come back later. Flip SELLER_ONLY_LOGIN back to false to
// restore the old buyer/seller inline toggle below with zero other changes.
const SELLER_ONLY_LOGIN = true;

// Which account (buyer vs seller) to sign into is picked via a small inline
// toggle rather than a separate role-choice step, since it only matters for
// disambiguating which backend collection to query (a buyer and seller
// account can share the same email) — hidden while SELLER_ONLY_LOGIN is true.
export function LoginPage() {
  const navigate   = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const redirectTo = safeRedirectPath(searchParams.get('redirect'));
  const { pageLang } = useSiteLang();
  const t = useSiteText(LOGIN_TEXT);
  const s = useSiteText(AUTH_SHARED_TEXT);
  const HIGHLIGHTS = s.sellerHighlights.map((text, i) => ({ Icon: HIGHLIGHT_ICONS[i], text }));
  // Email/password stay left-to-right inside the Arabic page; the placeholder sits on the right until typing starts.
  const ltrPlaceholder = pageLang === 'ar' ? 'placeholder-shown:text-right' : undefined;
  usePageTitle(t.pageTitle);
  const login      = useLogin();
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [tfCode, setTfCode] = useState('');
  const [tfRecovery, setTfRecovery] = useState(false);
  // Defaults to whichever role this device last registered/logged in as —
  // previously always hardcoded to "Buyer", so a seller who forgot to flip
  // the toggle got a misleading "Invalid email or password" (their account
  // lives in a different collection than the one being queried). A `?role=`
  // param (e.g. the "Continue as X" button on RegisterPage's account
  // chooser) wins over both when present. Locked to 'seller' while
  // SELLER_ONLY_LOGIN is true, regardless of any of the above.
  const queryRole = searchParams.get('role') === 'seller' ? 'seller' : searchParams.get('role') === 'user' ? 'user' : null;
  const remembered = RememberedAccount.get();
  const [role, setRole]           = useState<AppRole>(() => SELLER_ONLY_LOGIN ? 'seller' : (queryRole ?? remembered?.role ?? LastRolePreference.get()));
  const social     = useSocialLogin(role);
  const [showPass, setShowPass]   = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  const explicitNewAccount = searchParams.get('new') === '1';
  // A remembered buyer account can't drive the chooser while SELLER_ONLY_LOGIN
  // is locked to 'seller' — the chooser would sign the password step in
  // against the wrong collection. Falls through to the normal fresh-email
  // seller flow instead.
  const showChooser = !!remembered && !explicitNewAccount && (!SELLER_ONLY_LOGIN || remembered.role === 'seller');
  const onPasswordStep = searchParams.get('step') === 'password';

  // An account that never entered its sign-up code can't sign in: send a fresh code and open the code page,
  // instead of leaving only the error (the backend refuses the sign-in before it checks the password).
  const [sendingCode, setSendingCode] = useState(false);
  const [sendCodeError, setSendCodeError] = useState('');

  const { values, errors, set, setValue, blur, handleSubmit } = useForm(
    loginSchema,
    { email: remembered?.email ?? '', password: '' },
    {
      onSubmit: async (data: LoginFormData) => {
        const challenge = await login.execute({ email: data.email, password: data.password, role }, redirectTo);
        if (challenge) { setChallengeToken(challenge.challengeToken); setTfCode(''); setTfRecovery(false); }
      },
    },
  );

  const verifyEmail = async () => {
    const email = values.email.trim();
    setSendingCode(true); setSendCodeError('');
    try {
      await apiResendOtp({ email, role });
      AuthContext.set({ email, role, flow: 'register' });
      navigate('/verify-otp');
    } catch {
      setSendCodeError(t.sendCodeFailed);
    } finally { setSendingCode(false); }
  };

  // Already signed in — send them to wherever they actually belong instead
  // of showing a login form to someone who doesn't need one.
  useEffect(() => {
    if (!TokenStorage.isLoggedIn()) return;
    const user = TokenStorage.getUser<{ role?: AppRole }>();
    if (user?.role === 'seller') {
      resolveSellerDestinationRemote().then(dest => navigate(dest, { replace: true }));
    } else {
      navigate(redirectTo || getRoleRedirect((user?.role ?? 'user') as AppRole), { replace: true });
    }
  }, [navigate, redirectTo]);

  const freshEmailEntered = values.email.trim().length > 0;
  // What actually gates rendering the password step: in the chooser flow
  // that's purely the URL (a click already fired before this renders, so
  // there's no lag); in the fresh-typing flow it's the raw typed value
  // directly, so the field appears on the very same keystroke instead of
  // waiting a render cycle for the URL-sync effect below to catch up.
  const showPasswordStep = showChooser ? onPasswordStep : freshEmailEntered;
  // The remembered account picked in the chooser might have no password at
  // all — it signed in via Google last time. Asking for a password it never
  // had would just strand the visitor, so this path skips straight to
  // "Continue with Google" instead of the password field.
  const googleOnlyContinue = showChooser && onPasswordStep && remembered?.authMethod === 'google';

  // Fresh flow only: the URL follows the reactive email-typed reveal (for
  // back-button/shareable-link purposes), as a `replace` (not a new history
  // entry) since it fires on every keystroke transition rather than a
  // deliberate click — an explicit navigation (picking an account, going
  // back, adding a new account) still gets its own real entry via the
  // handlers below.
  useEffect(() => {
    if (showChooser) return;
    if (freshEmailEntered === onPasswordStep) return;
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (freshEmailEntered) next.set('step', 'password'); else next.delete('step');
      return next;
    }, { replace: true });
  }, [showChooser, freshEmailEntered, onPasswordStep, setSearchParams]);

  // Every hook must run above this point — a conditional `return` between
  // hooks violates the Rules of Hooks (React throws "Rendered fewer hooks
  // than expected" the instant this flips true mid-session, e.g. the moment
  // login succeeds and `TokenStorage.isLoggedIn()` goes from false to true
  // without a full page reload) — found live via a real login-flow run,
  // where `switchRole`/`selectAccount`/`backToPicker`/`useDifferentAccountHandler`
  // used to sit AFTER this check and so were skipped on that render.
  const otherRole: AppRole = role === 'user' ? 'seller' : 'user';
  const switchRole = useCallback(() => setRole(otherRole), [otherRole]);

  const selectAccount = useCallback(() => {
    setSearchParams(prev => { const next = new URLSearchParams(prev); next.set('step', 'password'); return next; });
  }, [setSearchParams]);

  const backToPicker = useCallback(() => {
    setSearchParams(prev => { const next = new URLSearchParams(prev); next.delete('step'); return next; });
  }, [setSearchParams]);

  const useDifferentAccountHandler = useCallback(() => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('new', '1');
      next.delete('step');
      return next;
    });
    setValue('email', '');
  }, [setSearchParams, setValue]);

  // Was `return null` — a real blank/white screen, not just a brief flash,
  // for any seller: right after a successful sign-in, useLogin.execute()
  // saves the token/user (so TokenStorage.isLoggedIn() flips true here)
  // *before* it awaits resolveSellerDestinationRemote() (a real network
  // call — "which store do I actually land on") and only navigates once
  // that resolves. Any re-render of this page in that gap (e.g. the
  // toast.success() call landing just before it, which updates a shared
  // toast context every mounted consumer re-renders on) hit this exact
  // check and returned null — a blank page for however long that lookup
  // took, until the redirect finally fired. A buyer never saw this, since
  // their redirect (getRoleRedirect()) isn't awaited. Same root cause, same
  // fix, for the "already signed in, landed on /login directly" effect
  // above. A spinner in the same slot is never blank, whichever path led here.
  if (TokenStorage.isLoggedIn()) return <RedirectingSpinner />;

  const roleLabel = (r: AppRole) => (r === 'seller' ? t.roleSeller : t.roleBuyer);
  const heroHeading = <>{t.heroBefore}<span className="text-brand-orange">{t.heroAccent}</span>{t.heroAfter}</>;

  if (login.error && /suspended/i.test(login.error)) {
    return (
      <StatusScreen
        kind="suspended"
        primary={{ label: 'Contact support', onClick: () => window.location.assign('/contact-us') }}
        secondary={{ label: 'Back to sign in', onClick: () => window.location.reload() }}
        links={[]}
      />
    );
  }

  // The challenge can come from the password step or from a Google sign-in of a seller who uses two-factor.
  const activeChallenge = challengeToken ?? social.twoFactorToken;
  if (activeChallenge) {
    return (
      <AuthSplitLayout pageContext="login" heading={heroHeading} subtext={t.twoFactorSubtext} highlights={HIGHLIGHTS}>
        <TwoFactorStep
          code={tfCode} setCode={setTfCode} useRecovery={tfRecovery} setUseRecovery={setTfRecovery} loading={login.loading} error={login.error}
          onSubmit={() => tfCode.trim() && login.verifyTwoFactor(activeChallenge, tfCode.trim(), redirectTo, 'seller')}
          onBack={() => { setChallengeToken(null); social.clearTwoFactor(); setTfCode(''); }}
        />
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      pageContext="login"
      heading={heroHeading}
      subtext={t.subtext}
      highlights={HIGHLIGHTS}
    >
      <h1 className="text-[20px] font-bold text-carbon mb-1 text-center lg:text-start">
        {t.titleBefore}<span className="text-brand-orange">Solvexo</span>{t.titleAfter}
      </h1>
      <p className="text-[12.5px] text-slate mb-1 text-center lg:text-start">
        {showChooser && !onPasswordStep ? t.chooseAccount : t.enterDetails}
      </p>

      {showChooser ? (
        onPasswordStep ? (
          <>
            {/* Locked-in summary once the account row has been picked — same
               identity, no longer clickable, with a way back to the picker. */}
            <button
              type="button"
              onClick={backToPicker}
              className="w-full flex items-center gap-4 p-4 rounded-[20px] border border-[#EDE3DB] bg-white mb-3 text-start cursor-pointer hover:border-slate/40 transition-colors"
            >
              <ArrowLeft size={14} className="text-slate shrink-0 rtl:-scale-x-100" />
              <Avatar name={remembered!.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-carbon truncate">{remembered!.name}</p>
                <p className="text-[12px] text-slate truncate">{remembered!.email}</p>
              </div>
            </button>
          </>
        ) : (
          <>
            {/* Step 1 — picker only: the account as one clickable row, plus a
               real "Add new account" button. Nothing else on this screen. */}
            <button
              type="button"
              onClick={selectAccount}
              className="w-full flex items-center gap-4 p-4 rounded-[20px] border border-[#EDE3DB] bg-white cursor-pointer text-start hover:border-brand-orange transition-colors mb-3"
            >
              <Avatar name={remembered!.name} size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-carbon truncate">{remembered!.name}</p>
                <p className="text-[12px] text-slate truncate">{remembered!.email}</p>
              </div>
              <ChevronRight size={16} className="text-slate shrink-0 rtl:-scale-x-100" />
            </button>

            <Button
              variant="outline" size="md" fullWidth
              onClick={useDifferentAccountHandler}
              icon={<UserPlus size={14} />}
              className="mb-3 lg:mb-4"
            >
              {s.addNewAccount}
            </Button>
          </>
        )
      ) : (
        <>
          {!SELLER_ONLY_LOGIN && (
            <p className="text-center lg:text-start mb-2.5 lg:mb-4">
              <span className="text-[11.5px] text-slate">
                {t.signingInAs} <strong className="text-charcoal">{roleLabel(role)}</strong> —{' '}
              </span>
              <Button variant="link" size="sm" onClick={switchRole} className="font-semibold! text-[11.5px]!">
                {t.switchTo} {roleLabel(otherRole)}
              </Button>
            </p>
          )}

          {/* Before an email is typed: full stacked social pills, one per
             row. Once the password field appears, the socials collapse into
             a single compact row and move below the form instead. */}
          {!freshEmailEntered && (
            <>
              <SocialLoginRow
                layout="stacked"
                mount={social.mount}
                disabled={social.loading}
                className="mb-3 lg:mb-4"
              />

              {/* Not a failure — a known, honestly-labeled unavailable
                 feature — so it gets the neutral "info" treatment instead of
                 the red error one. */}
              {social.error && (
                <motion.div role="status" className="flex items-center gap-2 rounded-lg bg-info-bg px-[14px] py-[10px] mb-3 text-[13px] text-info" {...fadeSlide}>
                  <Info size={14} className="shrink-0" />
                  <span>{formError(social.error, pageLang)}</span>
                </motion.div>
              )}

              <div className="flex items-center gap-3 mb-3 lg:mb-4">
                <div className="flex-1 h-px bg-bone" />
                <span className="text-[11px] text-slate">{s.orContinueWithEmail}</span>
                <div className="flex-1 h-px bg-bone" />
              </div>
            </>
          )}

          <Input
            id="login-email"
            label={s.emailLabel}
            leftIcon={<Mail size={18} />}
            type="email" placeholder={s.emailPlaceholder} autoComplete="email"
            dir="ltr" className={ltrPlaceholder}
            value={values.email} onChange={set('email')} onBlur={blur('email')}
            onKeyDown={e => e.key === 'Enter' && passwordRef.current?.focus()}
            error={formError(errors.email, pageLang)}
            autoFocus
          />
        </>
      )}

      {/* Password — shown once an identity is locked in, whichever path got
         us there. Skipped entirely for a remembered account that signed in
         via Google last time (see googleOnlyContinue above) — it has no
         password to ask for. */}
      {showPasswordStep && (
        <motion.div className="mt-3" {...fadeSlide}>
          {googleOnlyContinue ? (
            <>
              <p className="text-[12.5px] text-slate text-center mb-3">
                {t.googleOnly}
              </p>
              <SocialLoginRow
                mount={social.mount}
                disabled={social.loading}
              />
              {social.error && (
                <motion.div role="alert" className="flex items-center gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] mt-3 text-[13px] text-error" {...fadeSlide}>
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{formError(social.error, pageLang)}</span>
                </motion.div>
              )}
            </>
          ) : (
            <>
              <Input
                ref={passwordRef}
                id="login-password"
                label={s.passwordLabel}
                type={showPass ? 'text' : 'password'} placeholder={t.passwordPlaceholder} autoComplete="current-password"
                dir="ltr" className={ltrPlaceholder}
                value={values.password} onChange={set('password')} onBlur={blur('password')}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                error={formError(errors.password, pageLang)}
                // Only steal focus here when we arrived via the account picker
                // (nothing else was focused) — in the fresh-email flow this
                // field mounts the instant the FIRST character is typed into
                // email, so auto-focusing it there would yank focus away
                // mid-keystroke. The email field's own Enter-key handler covers
                // that jump instead.
                autoFocus={showChooser}
                rightIcon={
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    aria-label={showPass ? s.hidePassword : s.showPassword}
                    className="bg-transparent border-none cursor-pointer text-slate p-0 flex hover:text-charcoal transition-colors">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />
              <div className="flex justify-end mt-2">
                <Button variant="link" size="sm" onClick={() => navigate('/forgot-password')}>
                  {t.forgotPassword}
                </Button>
              </div>

              <MagneticButton className="block mt-3 lg:mt-4">
                <Button variant="primary" size="md" fullWidth onClick={handleSubmit} loading={login.loading} icon={<LogIn size={18} className="rtl:-scale-x-100" />}>
                  {s.signIn}
                </Button>
              </MagneticButton>

              {login.error && /not verified/i.test(login.error) ? (
                <motion.div role="alert" className="flex flex-col gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] mt-3 text-[13px] text-error" {...fadeSlide}>
                  <span className="flex items-center gap-2"><AlertTriangle size={14} className="shrink-0" />{t.notVerified.replace('{email}', values.email.trim())}</span>
                  <Button variant="outline" size="sm" loading={sendingCode} onClick={verifyEmail}>{t.verifyEmail}</Button>
                  {sendCodeError && <span>{sendCodeError}</span>}
                </motion.div>
              ) : login.error && (
                <motion.div role="alert" className="flex items-center gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] mt-3 text-[13px] text-error" {...fadeSlide}>
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{login.error}</span>
                </motion.div>
              )}
              {!login.error && social.error && (
                <motion.div role="status" className="flex items-center gap-2 rounded-lg bg-info-bg px-[14px] py-[10px] mt-3 text-[13px] text-info" {...fadeSlide}>
                  <Info size={14} className="shrink-0" />
                  <span>{formError(social.error, pageLang)}</span>
                </motion.div>
              )}

              <div className="flex items-center gap-3 my-2.5 lg:my-4">
                <div className="flex-1 h-px bg-bone" />
                <span className="text-[11px] text-slate">{s.orContinueWith}</span>
                <div className="flex-1 h-px bg-bone" />
              </div>

              <SocialLoginRow
                mount={social.mount}
                disabled={social.loading || login.loading}
                className="mb-3 lg:mb-4"
              />
            </>
          )}
        </motion.div>
      )}

      {/* Covers the "account doesn't exist" case without a real
         pre-check — a failed sign-in still lands right next to this. */}
      <p className="text-center text-[12px] text-slate mt-3">
        {t.newToSolvexo}{' '}
        <Button variant="link" size="sm" onClick={() => navigate('/register')} className="font-semibold!">
          {t.createAccount}
        </Button>
      </p>
    </AuthSplitLayout>
  );
}
