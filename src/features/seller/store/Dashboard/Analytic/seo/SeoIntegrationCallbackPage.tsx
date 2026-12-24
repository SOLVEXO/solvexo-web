import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/comman/ui/Button';
import { Input } from '@/components/comman/ui/Input';
import { apiConnectSeoIntegration as apiConnectStoreIntegration, apiGetSeoIntegrationOptions, type SeoConnectChoice } from '@/api/services/seo/seller/integrations.service';
import { apiConnectSeoIntegration as apiConnectAdminIntegration } from '@/api/services/seo/admin/integrations.service';
import { clearPendingSeoConnect, readPendingSeoConnect, type PendingSeoConnect } from '@/utils/seoConnectPending';

const NAMES: Record<string, string> = {
  gsc: 'Google Search Console',
  ga4: 'Google Analytics 4',
  merchant_center: 'Google Merchant Center',
  bing: 'Bing Webmaster Tools',
};

const SITE_FIELD: Record<string, { label: string; placeholder: string; help: string }> = {
  gsc: {
    label: 'Your site in Search Console',
    placeholder: 'https://yourstore.solvexo.store/',
    help: 'Write it exactly as it appears in Search Console: a web address ending with / (for example https://yourstore.com/) or sc-domain:yourstore.com for a whole domain.',
  },
  ga4: {
    label: 'GA4 property',
    placeholder: 'properties/123456789',
    help: 'In Google Analytics open Admin, then Property settings, and copy the Property ID. Write it as properties/ followed by the number.',
  },
  merchant_center: {
    label: 'Merchant Center ID',
    placeholder: '123456789',
    help: 'The number shown at the top of Merchant Center next to your store name.',
  },
  bing: {
    label: 'Your site in Bing Webmaster Tools',
    placeholder: 'https://yourstore.solvexo.store/',
    help: 'The site address you added in Bing Webmaster Tools.',
  },
};

/** Where to go once the connection is made (or when the person gives up). */
function backPath(pending: PendingSeoConnect | null): string {
  if (pending?.scope === 'admin') return '/admin/seo';
  if (pending?.storeId) return `/store/${pending.storeId}/seo/search`;
  return '/seller';
}

/**
 * The page Google sends the person back to after "Allow" (`/seo/integrations/callback?code=...`). Google gives only a one-time code, so
 * this asks for the site or property to link (it is checked: the signed-in Google account must really have access to it), then saves
 * the connection and returns to the SEO screen. Bing has no sign-in step: the person pastes its API key here.
 */
export function SeoIntegrationCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [pending] = useState(() => readPendingSeoConnect());
  const code = params.get('code') ?? '';
  const googleError = params.get('error') ?? '';
  const provider = pending?.provider ?? '';
  const isBing = provider === 'bing';
  const [site, setSite] = useState(pending?.defaultSite ?? '');
  const [key, setKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  // Store connections of Search Console / GA4 first ask Google which sites or properties the account has, so the seller picks one.
  const wantsList = pending?.scope === 'store' && (provider === 'gsc' || provider === 'ga4') && !!code && !googleError;
  const [preparing, setPreparing] = useState(wantsList);
  const [handle, setHandle] = useState('');
  const [choices, setChoices] = useState<SeoConnectChoice[]>([]);
  const preparedOnce = useRef(false);

  useEffect(() => {
    // The Google code works once: guard against a second run (React strict mode, a re-render).
    if (!wantsList || preparedOnce.current || !pending?.storeId) return;
    preparedOnce.current = true;
    apiGetSeoIntegrationOptions(pending.storeId, provider, { code, redirectUri: pending.redirectUri })
      .then((res) => {
        const data = res.data;
        setHandle(data.handle);
        setChoices(data.options ?? []);
        if (data.options?.length === 1) setSite(data.options[0].id);
      })
      .catch((e) => setError(e instanceof Error && e.message ? e.message : 'We could not read your Google account. Please press Connect again.'))
      .finally(() => setPreparing(false));
  }, [wantsList, pending, provider, code]);

  const field = SITE_FIELD[provider] ?? SITE_FIELD.gsc;
  const name = NAMES[provider] ?? 'Google';
  const back = backPath(pending);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!pending) return;
    const credential = isBing ? key.trim() : code;
    if (!credential && !handle) { setError(isBing ? 'Paste your Bing API key.' : 'Google did not send a code. Please start again.'); return; }
    if (!site.trim()) { setError(`Enter ${field.label.toLowerCase()}.`); return; }
    setSaving(true);
    setError('');
    try {
      const payload = handle
        ? { handle, redirectUri: pending.redirectUri, siteIdentifier: site.trim() }
        : { code: credential, redirectUri: pending.redirectUri, siteIdentifier: site.trim() };
      if (pending.scope === 'admin') await apiConnectAdminIntegration(provider, { code: credential, redirectUri: pending.redirectUri, siteIdentifier: site.trim() });
      else await apiConnectStoreIntegration(pending.storeId as string, provider, payload);
      clearPendingSeoConnect();
      setDone(true);
      window.setTimeout(() => navigate(back, { replace: true }), 1400);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'We could not connect this account. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <main className="min-h-screen bg-[#FAF9F6] px-4 py-16">
      <div className="mx-auto w-full max-w-[520px] rounded-2xl border border-border bg-white p-6 sm:p-8">{children}</div>
    </main>
  );

  if (done) {
    return shell(
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <CheckCircle2 size={40} className="text-success" aria-hidden="true" />
        <h1 className="m-0 text-xl font-semibold">{name} is connected</h1>
        <p className="m-0 text-sm text-slate">Taking you back to your SEO settings…</p>
      </div>,
    );
  }

  if (googleError) {
    return shell(
      <div className="flex flex-col gap-3">
        <AlertTriangle size={32} className="text-warning" aria-hidden="true" />
        <h1 className="m-0 text-xl font-semibold">{googleError === 'access_denied' ? 'Connection cancelled' : 'Google could not connect'}</h1>
        <p className="m-0 text-sm text-slate">{googleError === 'access_denied' ? 'You did not allow access, so nothing was connected.' : `Google answered: ${googleError}.`}</p>
        <Link to={back} className="text-sm font-medium text-brand-orange">Back to SEO settings</Link>
      </div>,
    );
  }

  if (!pending || (!isBing && !code)) {
    return shell(
      <div className="flex flex-col gap-3">
        <AlertTriangle size={32} className="text-warning" aria-hidden="true" />
        <h1 className="m-0 text-xl font-semibold">This connection link has expired</h1>
        <p className="m-0 text-sm text-slate">Go back to SEO, Search Console and press Connect again. The link works for 30 minutes and only once.</p>
        <Link to={back} className="text-sm font-medium text-brand-orange">Back to SEO settings</Link>
      </div>,
    );
  }

  if (preparing) {
    return shell(
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <h1 className="m-0 text-xl font-semibold">Reading your Google account…</h1>
        <p className="m-0 text-sm text-slate">Please wait a moment.</p>
      </div>,
    );
  }

  return shell(
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div>
        <h1 className="m-0 text-xl font-semibold">{isBing ? `Connect ${name}` : `One more step to connect ${name}`}</h1>
        <p className="m-0 mt-1 text-sm text-slate">{isBing ? 'Paste your Bing API key and the site it belongs to.' : 'Google has allowed access. Tell us which site or property to link.'}</p>
      </div>
      {isBing && <Input label="Bing API key" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" spellCheck={false} />}
      {choices.length > 0 ? (
        <div>
          <label htmlFor="seo-site-choice" className="mb-1.5 block text-sm font-medium text-charcoal">{field.label}</label>
          <select
            id="seo-site-choice"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            className="w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-charcoal"
          >
            <option value="">Choose one…</option>
            {choices.map((c) => (
              <option key={c.id} value={c.id}>{c.hint ? `${c.label} (${c.hint})` : c.label}</option>
            ))}
          </select>
          <p className="m-0 mt-1.5 text-xs text-slate">These are the ones your Google account can use. Not in the list? Check that you signed in with the right Google account.</p>
        </div>
      ) : (
        <div>
          <Input label={field.label} value={site} onChange={(e) => setSite(e.target.value)} placeholder={field.placeholder} autoComplete="off" spellCheck={false} />
          <p className="m-0 mt-1.5 text-xs text-slate">{field.help}</p>
        </div>
      )}
      {error && <p role="alert" className="m-0 rounded-lg bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}
      {error && provider === 'ga4' && /verified access/i.test(error) && (
        <p className="m-0 rounded-lg bg-cream px-3 py-2 text-xs text-slate">
          Your Google account must have access to that Google Analytics property. Choose a property from the list, or sign in with the Google account that owns your Analytics.
        </p>
      )}
      {error && provider === 'gsc' && /verified access|verif/i.test(error) && pending?.scope === 'store' && (
        <p className="m-0 rounded-lg bg-cream px-3 py-2 text-xs text-slate">
          Google only shares a site it knows you own. Add this store as a site in Google Search Console first: open <Link to={`/store/${pending.storeId}/seo/store`} className="underline">SEO &rsaquo; Store</Link>, copy the Google verification code from Search Console into "Google site verification", save, then press Verify in Search Console. After that, come back and press Connect.
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving} disabled={saving}>Connect</Button>
        <Link to={back} className="text-sm text-slate">Cancel</Link>
      </div>
    </form>,
  );
}
