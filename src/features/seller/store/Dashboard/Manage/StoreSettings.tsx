import { automaticTimeZoneLabel, inStoreZone } from '@/utils/storeTimeZone';
import { useState, useEffect } from 'react';
import { CheckoutFormSection, type CheckoutFormValue, type CheckoutLabels, type CheckoutFieldDef } from './CheckoutFormSection';
import { Store, CreditCard, Globe, Lock, Clock, EyeOff, ShieldCheck, MapPin, Languages, Landmark, Boxes, Info, Palette } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { DigitalKindPicker } from '@/components/comman/DigitalKindPicker';
import { apiUpdateStore, apiUpdateStorePrivacy, apiCompletePrivacyRequest, apiGetEnabledCurrencies, type DigitalKind, type ProductType, type SellerType, type SupportedCurrency, type StorePrivacyMode, type StorePrivacyRequest, type TaxRegion, type TaxOverride, type CurrencyDisplay } from '@/api/services/store';
import { currencySymbol, getCurrencyDecimals } from '@/utils/currency';
import { LANGUAGE_OPTIONS } from '@/utils/languages';
import { COUNTRY_OPTIONS } from '@/utils/countries';
import { getStorefrontUrl } from '@/utils/storefrontUrl';
import { isStaffSession } from '@/hooks/auth/useCan';
import { ImageUpload, Toggle, Select } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';
import { CustomerAccountsSection } from './CustomerAccountsSection';
import { DomainsSection } from './DomainsSection';
import { TaxOverridesEditor } from './TaxOverridesEditor';
import { StoreTaxIdentity } from './StoreTaxIdentity';
import { FbrInvoicingCard } from './FbrInvoicingCard';
import { BulkImportButton } from '@/components/comman/bulk-import/BulkImportButton';
import { SettingsCard, SettingsRow, SettingsSaveBar, SettingsChoice, SettingsGroupLabel } from '@/components/comman/settings';

const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  physical_products:    'Physical Products',
  digital_downloads:    'Digital Downloads',
  educational_resources:'Educational Resources',
  services_bookings:    'Services / Appointments',
  in_person_pos:        'In-Person / POS',
};
const PRODUCT_TYPE_HINTS: Record<ProductType, string> = {
  physical_products:    'Stocked items shipped to the buyer — variants, weight, shipping rates.',
  digital_downloads:    'Files delivered automatically after payment, no shipping step.',
  educational_resources:'Courses and study material your students can access.',
  services_bookings:    'Bookable services, classes and packages: clients pick a time and book online (managed under Appointments).',
  in_person_pos:        'Sold in person with the Solvexo POS app (a separate Android app) — your products and stock are shared.',
};
const SELLER_TYPE_LABELS: Record<SellerType, string> = {
  creator:        'Creator',
  educator:       'Educator',
  retailer:       'Retailer',
  brand_business: 'Brand / Business',
  freelancer:     'Freelancer / Reseller',
  mix:            'Mix of the above',
};
const SELLER_TYPE_HINTS: Record<SellerType, string> = {
  creator:        'Digital art, templates, fonts, music, presets.',
  educator:       'Courses with lessons and quizzes, plus downloadable study material.',
  retailer:       'Physical goods, handmade products, branded items.',
  brand_business: 'A full online store with inventory and shipping — add the POS app for in-person sales.',
  freelancer:     'Source products from suppliers and resell them, with purchase orders to restock.',
  mix:            'Several categories and formats.',
};
const ALL_SELLER_TYPES: SellerType[] = ['creator', 'educator', 'retailer', 'brand_business', 'freelancer', 'mix'];
const ALL_PRODUCT_TYPES: ProductType[] = [
  'physical_products', 'digital_downloads', 'educational_resources',
  'services_bookings', 'in_person_pos',
];

// ── Field ─────────────────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="text-[12px] font-semibold text-charcoal block mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

/** Sample price for the Price format picker, e.g. "Rs 1,235" / "PKR 1,235" / "Rs 1,235 PKR". */
function moneyPreview(mode: CurrencyDisplay, currency?: string | null): string {
  const code = (currency || 'USD').toUpperCase();
  const d = getCurrencyDecimals(code);
  const body = (1234.5).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  const sym = currencySymbol(code);
  const symText = (/^[A-Za-z]/.test(sym) ? sym + ' ' : sym) + body;
  return mode === 'code' ? code + ' ' + body : mode === 'symbol_code' ? symText + ' ' + code : symText;
}

const inputCls = "w-full px-3 py-[9px] rounded-[10px] text-[13px] border border-bone bg-white text-charcoal outline-none box-border transition-colors placeholder:text-slate/70 focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/15";

// Shared save bar — every settings tab below uses the same dirty/saving/
// result pattern, so this is one implementation instead of 4 hand-rolled
// copies. It sticks to the bottom of the viewport (the tabs' forms run long —
// a button at the top is off-screen by the time the form is filled in).
function SaveBar({ isDirty, saving, onSave, saveMsg }: {
  isDirty: boolean; saving: boolean; onSave: () => void;
  saveMsg: { ok: boolean; text: string } | null;
}) {
  return <SettingsSaveBar variant="floating" isDirty={isDirty} saving={saving} onSave={onSave} saveMsg={saveMsg} />;
}

// ── Store Profile — Basic Information + general store-identity behavior ────
// ("Product Types", "Payment Methods", "Custom Domain & White Label", and
// "Store Visibility" each moved out to their own Settings Hub tab — see
// `SettingsHub.tsx`'s TABS — since each is its own real configuration
// concern, not a sub-section of "General.")
/** IANA zones the browser knows (every modern browser); a short fallback list otherwise. */
const TIME_ZONES: string[] = (() => {
  try {
    const list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone');
    if (list && list.length) return list;
  } catch { /* older browser */ }
  return ['UTC', 'Asia/Karachi', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Riyadh', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Australia/Sydney'];
})();

export function StoreProfileTab() {
  const { store, storeId, loading, refetch } = useStoreWorkspace();
  const [name,         setName]         = useState('');
  const [description,  setDescription]  = useState('');
  const [tagline,      setTagline]      = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [mailingAddress, setMailingAddress] = useState('');
  const [reviewModerationEnabled, setReviewModerationEnabled] = useState(false);
  const [lowStockThreshold, setLowStockThreshold] = useState(10);
  const [timezone, setTimezone] = useState('');
  const [country, setCountry] = useState('');
  const [currencyDisplay, setCurrencyDisplay] = useState<CurrencyDisplay>('symbol');
  const [defaultLanguage, setDefaultLanguage] = useState('en');
  const [logo, setLogo] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [saving, setSaving]  = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!store) return;
    setLogo(store.logo ?? '');
    setFaviconUrl(store.faviconUrl ?? '');
    setName(store.name);
    setDescription(store.description ?? '');
    setTagline(store.tagline ?? '');
    setContactEmail(store.contactEmail ?? '');
    setContactPhone(store.contactPhone ?? '');
    setMailingAddress(store.mailingAddress ?? '');
    setReviewModerationEnabled(!!store.reviewModerationEnabled);
    setLowStockThreshold(store.lowStockThreshold ?? 10);
    setTimezone(store.timezone ?? '');
    setCountry(store.country ?? '');
    setCurrencyDisplay(store.currencyDisplay ?? 'symbol');
    setDefaultLanguage(store.defaultLanguage ?? 'en');
  }, [store]);

  const handleSave = async () => {
    if (!storeId || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await apiUpdateStore({ storeId, name, description, tagline, contactEmail, contactPhone, mailingAddress, timezone: timezone || null, ...(country && country !== (store?.country ?? '') ? { country } : {}), currencyDisplay, defaultLanguage, reviewModerationEnabled, lowStockThreshold, logo, faviconUrl: faviconUrl || null });
      refetch();
      setSaveMsg({ ok: true, text: 'Store profile updated successfully.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update store profile.' });
    } finally {
      setSaving(false);
    }
  };

  const isDirty =
    !!store &&
    (name !== store.name ||
      logo !== (store.logo ?? '') ||
      faviconUrl !== (store.faviconUrl ?? '') ||
      description !== (store.description ?? '') ||
      tagline !== (store.tagline ?? '') ||
      contactEmail !== (store.contactEmail ?? '') ||
      contactPhone !== (store.contactPhone ?? '') ||
      mailingAddress !== (store.mailingAddress ?? '') ||
      timezone !== (store.timezone ?? '') ||
      country !== (store.country ?? '') ||
      currencyDisplay !== (store.currencyDisplay ?? 'symbol') ||
      defaultLanguage !== (store.defaultLanguage ?? 'en') ||
      reviewModerationEnabled !== !!store.reviewModerationEnabled ||
      lowStockThreshold !== (store.lowStockThreshold ?? 10));

  // The real storefront address: a verified custom domain (primary first), otherwise the store's subdomain.
  const verifiedDomains = (store?.customDomains ?? []).filter(d => d.status === 'verified');
  const liveDomain = verifiedDomains.find(d => d.isPrimary)?.domain ?? verifiedDomains[0]?.domain ?? (store?.customDomainStatus === 'verified' ? store.customDomain : null);
  const storeUrl = liveDomain ? `https://${liveDomain}` : store?.slug ? getStorefrontUrl(store.slug) : null;

  if (loading) return null;

  return (
    <div className="px-4 lg:px-7 py-6">
      {/* Full-width column of focused cards — the page already gets its
          readability limit from the tab panel beside it. */}
      <div className="flex flex-col gap-5">

        {/* ── Brand (was its own tab) ── */}
        <SettingsCard
          title="Logo & favicon"
          icon={<Palette size={14} />}
          description="Your mark on the storefront header, emails, invoices and the browser tab."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-bone bg-cream/50 p-4">
              <p className="text-[13px] font-semibold text-charcoal">Store logo</p>
              <p className="mb-3 mt-0.5 text-[11.5px] text-slate">Header, emails &amp; invoices</p>
              <ImageUpload value={logo ? [logo] : []} onChange={urls => setLogo(urls[0] ?? '')} maxFiles={1} storeId={storeId} />
              <p className="mt-3 text-[11px] leading-snug text-slate">PNG, JPG or WebP. A transparent background looks best.</p>
            </div>

            <div className="min-w-0 rounded-xl border border-bone bg-cream/50 p-4">
              <p className="text-[13px] font-semibold text-charcoal">Favicon</p>
              <p className="mb-3 mt-0.5 text-[11.5px] text-slate">Browser tab icon</p>
              <ImageUpload value={faviconUrl ? [faviconUrl] : []} onChange={urls => setFaviconUrl(urls[0] ?? '')} maxFiles={1} storeId={storeId} />
              <p className="mt-3 text-[11px] leading-snug text-slate">Square image, at least 32 × 32 px. Without one, your store's tab shows no icon.</p>
            </div>
          </div>
        </SettingsCard>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SettingsCard
          title="Store identity"
          icon={<Store size={14} />}
          description="What customers see first — your mark, your name, and the line beside it."
        >
          <Field label="Store Name *">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your store name" className={inputCls} />
          </Field>

          <Field label="Description">
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe your store…" rows={4} className={`${inputCls} resize-y min-h-[90px]`} />
          </Field>

          <Field label="Tagline">
            <input value={tagline} onChange={e => setTagline(e.target.value)} placeholder="e.g. Handmade with love since 2020" maxLength={100} className={inputCls} />
            <p className="text-[11px] text-slate mt-1">A short line shown next to your store name on your storefront.</p>
          </Field>
        </SettingsCard>

        <SettingsCard
          title="Contact &amp; location"
          icon={<MapPin size={14} />}
          description="Where buyers reach you, and the country that decides which payment providers you can connect."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Contact Email">
              <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="support@yourstore.com" className={inputCls} />
            </Field>
            <Field label="Contact Phone">
              <input value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="+1 555 123 4567" className={inputCls} />
            </Field>
          </div>

          <Field label="Mailing address">
            <input value={mailingAddress} onChange={e => setMailingAddress(e.target.value)} placeholder="Street, city, postal code, country" maxLength={300} className={inputCls} />
            <p className="text-[11px] text-slate mt-1">Printed at the bottom of your marketing emails — many countries' email rules ask for a postal address. This is not your private verification address.</p>
          </Field>

          <Field label="Store country">
            <Select value={country} onChange={e => setCountry(e.target.value)} disabled={isStaffSession()} aria-label="Store country">
              <option value="">Select your country</option>
              {COUNTRY_OPTIONS.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
            </Select>
            <p className="text-[11px] text-slate mt-1">Decides which payment providers you can connect (for example Stripe or local gateways). Disconnect your payment providers in Integrations before changing it. Only the store owner can change it.</p>
          </Field>

          <Field label="Time zone">
            <Select value={timezone} onChange={e => setTimezone(e.target.value)} aria-label="Store time zone">
              <option value="">{automaticTimeZoneLabel(country)}</option>
              {TIME_ZONES.map(z => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
            </Select>
            <p className="text-[11px] text-slate mt-1">Analytics days, "Today" and report dates use this time zone.</p>
          </Field>
        </SettingsCard>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SettingsCard
          title="Language &amp; prices"
          icon={<Languages size={14} />}
          description="The language you write your catalog in, and how a price reads for your customers."
        >
          <Field label="Store language">
            <Select value={defaultLanguage} onChange={e => setDefaultLanguage(e.target.value)} aria-label="Store language">
              {LANGUAGE_OPTIONS.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </Select>
            <p className="text-[11px] text-slate mt-1">The language you write your products, pages and menus in. Customers see it with no language folder in the web address; other languages come from Translate &amp; adapt. Changing it does not translate your content.</p>
          </Field>

          <Field label="Price format on your storefront">
            <Select value={currencyDisplay} onChange={e => setCurrencyDisplay(e.target.value as CurrencyDisplay)} aria-label="Price format">
              <option value="symbol">Symbol only — {moneyPreview('symbol', store?.baseCurrency)}</option>
              <option value="code">Currency code only — {moneyPreview('code', store?.baseCurrency)}</option>
              <option value="symbol_code">Symbol and code — {moneyPreview('symbol_code', store?.baseCurrency)}</option>
            </Select>
            <p className="text-[11px] text-slate mt-1">How prices read for your customers, in every currency they shop in.</p>
          </Field>
        </SettingsCard>

        {/* ── Inventory & reviews ── */}
        <SettingsCard
          title="Inventory &amp; reviews"
          icon={<Boxes size={14} />}
          description="When a product counts as running low, and whether a review publishes on its own."
        >
          <Field label="Low stock threshold">
            <input type="number" min={1} value={lowStockThreshold} onChange={e => setLowStockThreshold(Math.max(1, Number(e.target.value) || 1))} className={inputCls} />
            <p className="text-[11px] text-slate mt-1">Products at or below this stock count are flagged "Low Stock" in your Inventory page and dashboard alerts.</p>
          </Field>

          <SettingsRow
            label="Require review approval"
            description="New reviews stay hidden until you approve them. Off by default — reviews publish instantly."
            className="border-t border-fog"
          >
            <Toggle checked={reviewModerationEnabled} onChange={setReviewModerationEnabled} ariaLabel="Require review approval" />
          </SettingsRow>
        </SettingsCard>
        </div>

        {/* ── Read-only identity (was a pile of disabled inputs) ── */}
        <SettingsCard
          title="Plan &amp; status"
          icon={<Info size={14} />}
          divided
          description="Set by your subscription and store review — change them from Billing."
        >
          <div className="-my-1 divide-y divide-fog">
            {([
              { label: 'Store URL',   value: storeUrl ? storeUrl.replace(/^https?:\/\//, '') : '—', href: storeUrl ?? undefined, hint: 'The URL slug cannot be changed.' },
              { label: 'Plan',        value: store?.plan ?? '—',                   hint: 'Upgrade or switch it under Billing.' },
              { label: 'Status',      value: store?.status ?? '—' },
              { label: 'Seller type', value: store?.sellerType ? SELLER_TYPE_LABELS[store.sellerType] ?? store.sellerType : '—', hint: 'Change it under Product types.' },
            ] as { label: string; value: string; href?: string; hint?: string }[]).map(r => (
              <SettingsRow key={r.label} label={r.label} description={r.hint}>
                {r.href
                  ? <a href={r.href} target="_blank" rel="noopener noreferrer" className="text-[12.5px] font-semibold text-brand-deep-orange no-underline hover:underline break-all">{r.value}</a>
                  : <span className="text-[12.5px] font-semibold text-charcoal">{r.value}</span>}
              </SettingsRow>
            ))}
          </div>
        </SettingsCard>
      </div>

      <SaveBar isDirty={isDirty} saving={saving} onSave={handleSave} saveMsg={saveMsg} />
    </div>
  );
}

// ── Taxes — what is added on top of a price, and where (own Settings tab) ──
export function TaxesTab() {
  const { store, storeId, loading, refetch } = useStoreWorkspace();
  const [taxRate, setTaxRate] = useState(0);
  const [taxRegions, setTaxRegions] = useState<TaxRegion[]>([]);
  const [taxShipping, setTaxShipping] = useState(false);
  const [taxId, setTaxId] = useState('');
  const [taxRegistered, setTaxRegistered] = useState(true);
  const [taxPricesIncludeTax, setTaxPricesIncludeTax] = useState(false);
  const [digitalEuVat, setDigitalEuVat] = useState(false);
  const [taxOverrides, setTaxOverrides] = useState<TaxOverride[]>([]);
  const [showDutiesNotice, setShowDutiesNotice] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const country = store?.country ?? '';

  useEffect(() => {
    if (!store) return;
    setTaxRate(store.taxRate ?? 0);
    setTaxRegions(store.taxRegions ?? []);
    setTaxShipping(!!store.taxShipping);
    setTaxId(store.taxId ?? '');
    setTaxRegistered(store.taxRegistered !== false);
    setTaxPricesIncludeTax(!!store.taxPricesIncludeTax);
    setDigitalEuVat(!!store.digitalEuVat);
    setTaxOverrides(store.taxOverrides ?? []);
    setShowDutiesNotice(store.showDutiesNotice !== false);
  }, [store]);

  const handleSave = async () => {
    if (!storeId || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await apiUpdateStore({ storeId, taxRate, taxShipping, taxId, taxRegistered, taxPricesIncludeTax, digitalEuVat, taxOverrides: taxOverrides.filter(o => o.collectionIds.length + o.categoryIds.length > 0), showDutiesNotice, taxRegions: taxRegions.filter(r => r.country.trim()) });
      refetch();
      setSaveMsg({ ok: true, text: 'Tax settings updated successfully.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update tax settings.' });
    } finally {
      setSaving(false);
    }
  };

  const isDirty =
    !!store &&
    (taxRate !== (store.taxRate ?? 0) ||
      taxShipping !== !!store.taxShipping ||
      taxId !== (store.taxId ?? '') ||
      taxRegistered !== (store.taxRegistered !== false) ||
      taxPricesIncludeTax !== !!store.taxPricesIncludeTax ||
      digitalEuVat !== !!store.digitalEuVat ||
      JSON.stringify(taxOverrides) !== JSON.stringify(store.taxOverrides ?? []) ||
      showDutiesNotice !== (store.showDutiesNotice !== false) ||
      JSON.stringify(taxRegions) !== JSON.stringify(store.taxRegions ?? []));

  if (loading) return null;

  return (
    <div className="px-4 lg:px-7 py-6">
      <div className="flex flex-col gap-5">
        {/* ── Tax ── */}
        <SettingsCard
          title="Tax &amp; duties"
          icon={<Landmark size={14} />}
          description="What you add on top of a price, and where. Skip it all if you are not registered."
        >
          <StoreTaxIdentity
            country={country}
            taxId={taxId}
            taxRegistered={taxRegistered}
            regionCountries={taxRegions.map(r => r.country.trim().toUpperCase())}
            onTaxId={setTaxId}
            onTaxRegistered={setTaxRegistered}
            onAddRegion={(cc, rate) => setTaxRegions(rs => [...rs, { country: cc, state: null, rate }])}
          />

          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-[13px] font-semibold text-charcoal">EU and UK VAT on digital products</p>
              <p className="text-[11px] text-slate mt-0.5">Charges the buyer&apos;s country standard VAT rate on downloads sold into the EU or UK. A tax region you add yourself wins. You must register for and file this VAT yourself; check the rates with your accountant.</p>
            </div>
            <Toggle checked={digitalEuVat} onChange={setDigitalEuVat} ariaLabel="EU and UK VAT on digital products" />
          </div>

          {store?.country === 'PK' && storeId && <FbrInvoicingCard key={storeId} storeId={storeId} />}

          <Field label="Tax Rate (%)">
            <input type="number" min={0} max={100} step={0.01} value={taxRate} onChange={e => setTaxRate(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} className={inputCls} />
            <p className="text-[11px] text-slate mt-1">The default rate, used only when no tax region below matches the buyer's address (and no TaxJar connection is active — see Integrations).</p>
          </Field>

          <div className="mt-1 divide-y divide-fog border-t border-fog">
            <SettingsRow
              label="Prices include tax"
              description='Checkout then shows "Including $X in taxes" and extracts the tax from the price instead of adding it. You can change this per country in Tax Regions below. TaxJar quotes are always added on top.'
            >
              <Toggle checked={taxPricesIncludeTax} onChange={setTaxPricesIncludeTax} ariaLabel="Prices include tax" />
            </SettingsRow>

            <SettingsRow
              label="Charge tax on shipping rates"
              description="The same rate that applies to the items is charged on shipping. Off = shipping is never taxed."
            >
              <Toggle checked={taxShipping} onChange={setTaxShipping} ariaLabel="Charge tax on shipping rates" />
            </SettingsRow>

            <SettingsRow
              label="International duties notice"
              description="Shown at checkout under the shipping method when the buyer's country differs from your store country. Solvexo does not calculate duties — the carrier collects them on delivery."
            >
              <Toggle checked={showDutiesNotice} onChange={setShowDutiesNotice} ariaLabel="International duties notice" />
            </SettingsRow>
          </div>

          {/* Tax Regions — Shopify-"Tax regions"-style manual per-destination
             rates, checked before the flat Tax Rate above at checkout. */}
          <div className="mb-4 mt-4 border-t border-fog pt-4">
            <p className="text-[13px] font-semibold text-charcoal mb-1">Tax regions</p>
            <p className="text-[11.5px] text-slate mb-3">Charge a different rate for specific countries or states, instead of one flat rate for every buyer. Leave State blank to cover the whole country.</p>
            {taxRegions.map((r, i) => (
              <div key={i} className="mb-2 flex flex-wrap items-center gap-2">
                <input
                  value={r.country}
                  onChange={e => setTaxRegions(rs => rs.map((x, j) => j === i ? { ...x, country: e.target.value.toUpperCase() } : x))}
                  placeholder="US"
                  maxLength={2}
                  className={`${inputCls} w-16 text-center`}
                  title="2-letter country code (e.g. US, PK, GB)"
                />
                <input
                  value={r.state ?? ''}
                  onChange={e => setTaxRegions(rs => rs.map((x, j) => j === i ? { ...x, state: e.target.value || null } : x))}
                  placeholder="State (optional)"
                  className={`${inputCls} flex-1`}
                />
                <input
                  type="number" min={0} max={100} step={0.01}
                  value={r.rate}
                  onChange={e => setTaxRegions(rs => rs.map((x, j) => j === i ? { ...x, rate: Math.min(100, Math.max(0, Number(e.target.value) || 0)) } : x))}
                  className={`${inputCls} w-20`}
                />
                <Select value={r.pricesIncludeTax == null ? '' : r.pricesIncludeTax ? 'in' : 'ex'} onChange={e => setTaxRegions(rs => rs.map((x, j) => j === i ? { ...x, pricesIncludeTax: e.target.value === '' ? null : e.target.value === 'in' } : x))} aria-label="Prices include tax in this region">
                  <option value="">Store default</option>
                  <option value="in">Tax included</option>
                  <option value="ex">Tax added</option>
                </Select>
                <button
                  type="button"
                  onClick={() => setTaxRegions(rs => rs.filter((_, j) => j !== i))}
                  className="size-7 shrink-0 rounded-lg border-0 bg-transparent text-[16px] leading-none text-slate cursor-pointer hover:bg-error-bg hover:text-error"
                  aria-label="Remove tax region"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTaxRegions(rs => [...rs, { country: '', state: null, rate: 0 }])}
              className="text-[12px] font-medium text-brand-orange hover:underline"
            >
              + Add tax region
            </button>
            <div className="mt-3">
              <BulkImportButton
                entityLabel="tax regions"
                basePath={`/api/store/${storeId}/tax-regions`}
                onImported={refetch}
                notes={['Saved immediately (no need to press Save). An existing country + state gets its rate updated.']}
              />
            </div>
          </div>

          <TaxOverridesEditor storeId={storeId} value={taxOverrides} onChange={setTaxOverrides} />
        </SettingsCard>
      </div>

      <SaveBar isDirty={isDirty} saving={saving} onSave={handleSave} saveMsg={saveMsg} />
    </div>
  );
}

// ── Customer accounts — optional or required at checkout (own Settings tab) ──
export function CustomerAccountsTab() {
  const { store, storeId, loading, refetch } = useStoreWorkspace();
  const [customerAccounts, setCustomerAccounts] = useState<'optional' | 'required'>('optional');
  const [checkoutForm, setCheckoutForm] = useState<CheckoutFormValue>({});
  const [checkoutLabels, setCheckoutLabels] = useState<CheckoutLabels>({});
  const [checkoutFields, setCheckoutFields] = useState<CheckoutFieldDef[]>([]);
  const [thankYou, setThankYou] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!store) return;
    setCustomerAccounts(store.customerAccounts === 'required' ? 'required' : 'optional');
    setCheckoutForm(store.checkoutForm ?? {});
    setCheckoutLabels(store.checkoutLabels ?? {});
    setCheckoutFields(store.checkoutFields ?? []);
    setThankYou(store.checkoutThankYou ?? '');
  }, [store]);

  const handleSave = async () => {
    if (!storeId || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await apiUpdateStore({ storeId, customerAccounts, checkoutForm, checkoutLabels, checkoutFields, checkoutThankYou: thankYou });
      refetch();
      setSaveMsg({ ok: true, text: 'Checkout settings updated successfully.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update customer accounts.' });
    } finally {
      setSaving(false);
    }
  };

  const isDirty = !!store && (customerAccounts !== (store.customerAccounts === 'required' ? 'required' : 'optional')
    || JSON.stringify(checkoutForm) !== JSON.stringify(store.checkoutForm ?? {})
    || JSON.stringify(checkoutLabels) !== JSON.stringify(store.checkoutLabels ?? {})
    || JSON.stringify(checkoutFields) !== JSON.stringify(store.checkoutFields ?? [])
    || thankYou !== (store.checkoutThankYou ?? ''));

  if (loading) return null;

  return (
    <div className="px-4 lg:px-7 py-6">
      <div className="flex flex-col gap-5">
        {storeId && <CustomerAccountsSection storeId={storeId} mode={customerAccounts} onMode={setCustomerAccounts} />}
        <CheckoutFormSection value={checkoutForm} onChange={setCheckoutForm} labels={checkoutLabels} onLabels={setCheckoutLabels} fields={checkoutFields} onFields={setCheckoutFields} thankYou={thankYou} onThankYou={setThankYou} />
      </div>

      <SaveBar isDirty={isDirty} saving={saving} onSave={handleSave} saveMsg={saveMsg} />
    </div>
  );
}


// ── Product Types ────────────────────────────────────────────────────────────
export function ProductTypesTab() {
  const { store, storeId, loading, refetch } = useStoreWorkspace();
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [sellerType, setSellerType] = useState<SellerType | null>(null);
  const [digitalKinds, setDigitalKinds] = useState<DigitalKind[]>([]);
  const [saving,  setSaving]  = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!store) return;
    setProductTypes(store.productTypes ?? []);
    setSellerType(store.sellerType ?? null);
    setDigitalKinds(store.digitalKinds ?? []);
  }, [store]);

  const toggleType = (t: ProductType) =>
    setProductTypes(prev => prev.includes(t) ? prev.filter(p => p !== t) : [...prev, t]);

  const handleSave = async () => {
    if (!storeId || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      // Only what changed is sent. Existing products, settings and integrations are never touched by this.
      await apiUpdateStore({ storeId, productTypes, digitalKinds, ...(sellerType && sellerType !== store?.sellerType ? { sellerType } : {}) });
      refetch();
      setSaveMsg({ ok: true, text: 'Business profile updated. Your setup guide and suggestions follow it.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update your business profile.' });
    } finally {
      setSaving(false);
    }
  };

  const isDirty = !!store && (
    JSON.stringify(productTypes.slice().sort()) !== JSON.stringify((store.productTypes ?? []).slice().sort())
    || (sellerType ?? null) !== (store.sellerType ?? null)
    || JSON.stringify(digitalKinds.slice().sort()) !== JSON.stringify((store.digitalKinds ?? []).slice().sort())
  );

  if (loading) return null;

  return (
    <div className="px-4 lg:px-7 py-6">
      <div className="flex flex-col gap-5">
        <SettingsCard
          title="Seller type"
          icon={<Store size={14} />}
          description="Who you are as a seller. It shapes your setup checklist, theme and app suggestions — it never limits what you can sell."
        >
          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Seller type">
            {ALL_SELLER_TYPES.map(t => (
              <SettingsChoice
                key={t}
                type="radio"
                name="seller-type"
                checked={sellerType === t}
                label={SELLER_TYPE_LABELS[t]}
                description={SELLER_TYPE_HINTS[t]}
                onChange={() => setSellerType(t)}
              />
            ))}
          </div>
        </SettingsCard>

        <SettingsCard
          title="Product types"
          icon={<Boxes size={14} />}
          description="What you sell. Turning a type on prepares its tools; you can still add any product type later — creating one switches it on automatically."
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ALL_PRODUCT_TYPES.map(t => {
              const active = productTypes.includes(t);
              return (
                <SettingsChoice
                  key={t}
                  type="checkbox"
                  checked={active}
                  label={PRODUCT_TYPE_LABELS[t]}
                  description={PRODUCT_TYPE_HINTS[t]}
                  onChange={() => toggleType(t)}
                />
              );
            })}
          </div>
        </SettingsCard>

        {(productTypes.includes('digital_downloads' as ProductType) || productTypes.includes('educational_resources' as ProductType) || digitalKinds.length > 0) && (
          <SettingsCard
            title="Kinds of digital products"
            icon={<Boxes size={14} />}
            description="Which digital things you sell. It orders your setup checklist and the tabs on the Digital page. It never limits what you can sell."
          >
            <DigitalKindPicker value={digitalKinds} onChange={setDigitalKinds} />
          </SettingsCard>
        )}

        <SaveBar isDirty={isDirty} saving={saving} onSave={handleSave} saveMsg={saveMsg} />
      </div>
    </div>
  );
}

// ── Payment Methods (incl. "Markets" — which currencies checkout accepts) ──
export function PaymentMethodsTab() {
  const { store, storeId, loading, refetch, entitlements } = useStoreWorkspace();
  // Plan "markets" limit — how many checkout currencies this store may
  // accept, its own currency included (-1 = unlimited). Same rule the
  // backend enforces on save (StoreService.updateStore).
  const maxMarkets = typeof entitlements?.maxMarkets === 'number' ? entitlements.maxMarkets : -1;
  const [paymentCaptureMethod, setPaymentCaptureMethod] = useState<'automatic' | 'manual'>('automatic');
  // `null` is a real, distinct state here — "no restriction, every platform
  // currency is accepted" (the schema default) — never collapsed into an
  // array like `[baseCurrency]` just because nothing is set yet.
  const [enabledCurrencies, setEnabledCurrencies] = useState<SupportedCurrency[] | null>(null);
  const [platformCurrencies, setPlatformCurrencies] = useState<string[]>([]);
  const [saving,  setSaving]  = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    apiGetEnabledCurrencies().then(res => setPlatformCurrencies(res.data.map(c => c.code))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!store) return;
    setPaymentCaptureMethod(store.paymentCaptureMethod === 'manual' ? 'manual' : 'automatic');
    setEnabledCurrencies(store.enabledCurrencies && store.enabledCurrencies.length > 0 ? store.enabledCurrencies : null);
  }, [store]);

  const handleSave = async () => {
    if (!storeId || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await apiUpdateStore({ storeId, paymentCaptureMethod, enabledCurrencies });
      refetch();
      setSaveMsg({ ok: true, text: 'Payment methods updated successfully.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update payment methods.' });
    } finally {
      setSaving(false);
    }
  };

  const isDirty =
    !!store &&
    (paymentCaptureMethod !== (store.paymentCaptureMethod === 'manual' ? 'manual' : 'automatic') ||
      JSON.stringify(enabledCurrencies ? enabledCurrencies.slice().sort() : null) !==
        JSON.stringify(store.enabledCurrencies && store.enabledCurrencies.length > 0 ? store.enabledCurrencies.slice().sort() : null));

  if (loading) return null;

  return (
    <div className="px-4 lg:px-7 py-6">
      <div className="flex flex-col gap-5">
        {/* Cash on Delivery, bank transfer and custom providers live with the
           other manual payment methods on the Integrations tab (Shopify layout). */}
        <SettingsCard
          title="Payment capture"
          icon={<CreditCard size={14} />}
          description="Providers, Cash on Delivery, bank transfer and custom methods are managed on the Integrations tab."
        >
          <SettingsGroupLabel className="mb-2.5">When an online card payment is charged</SettingsGroupLabel>
          <div role="radiogroup" aria-label="When to capture payment" className="grid gap-2.5 sm:grid-cols-2">
            <SettingsChoice
              name="payment-capture-method"
              checked={paymentCaptureMethod === 'automatic'}
              label="Automatically at checkout"
              description="Charge the buyer the instant checkout succeeds."
              onChange={() => setPaymentCaptureMethod('automatic')}
            />
            <SettingsChoice
              name="payment-capture-method"
              checked={paymentCaptureMethod === 'manual'}
              label="Manually"
              description="Authorize the card, review the order, then capture it yourself before it ships."
              onChange={() => setPaymentCaptureMethod('manual')}
            />
          </div>
        </SettingsCard>

        {/* Markets — which currencies buyers may check out in on this store */}
        <SettingsCard
          title="Markets"
          icon={<Globe size={14} />}
          description="Which currencies buyers can pay in at checkout on your store."
        >
          {maxMarkets !== -1 && (
            <p className="mb-3 text-[11.5px] text-slate">
              Your plan allows up to <span className="font-semibold text-charcoal">{maxMarkets}</span> {maxMarkets === 1 ? 'currency' : 'currencies'}, your store currency included. Upgrade your plan for more.
            </p>
          )}

          <div className="border-y border-fog -mx-5 px-5">
            <SettingsRow
              label="Restrict to specific currencies"
              description={enabledCurrencies !== null
                ? 'On — buyers can only pay in the currencies switched on below.'
                : maxMarkets === -1
                  ? 'Off — buyers can pay in any currency this platform supports.'
                  : `Off — buyers can pay in your store currency plus the first ${Math.max(0, maxMarkets - 1)} other supported ${maxMarkets - 1 === 1 ? 'currency' : 'currencies'}.`}
            >
              <Toggle
                checked={enabledCurrencies !== null}
                ariaLabel="Restrict which currencies buyers can pay in"
                onChange={v => {
                  if (!v) { setEnabledCurrencies(null); return; }
                  // With a plan limit, seed only what fits — store currency first.
                  const base = store?.baseCurrency;
                  const ordered = base && platformCurrencies.includes(base)
                    ? [base, ...platformCurrencies.filter(c => c !== base)]
                    : [...platformCurrencies];
                  setEnabledCurrencies(maxMarkets === -1 ? ordered : ordered.slice(0, Math.max(1, maxMarkets)));
                }}
              />
            </SettingsRow>
          </div>

          {enabledCurrencies !== null && platformCurrencies.length > 0 && (
            <div className="mt-1">
              <SettingsGroupLabel className="mb-1">Accepted currencies · {enabledCurrencies.length}{maxMarkets !== -1 ? ` of ${maxMarkets}` : ''}</SettingsGroupLabel>
              <div className="divide-y divide-fog">
                {platformCurrencies.map(c => {
                  const isBase = c === store?.baseCurrency;
                  const checked = enabledCurrencies.includes(c);
                  const atLimit = maxMarkets !== -1 && enabledCurrencies.length >= maxMarkets;
                  return (
                    <SettingsRow
                      key={c}
                      label={c}
                      description={isBase ? 'Your store currency — always accepted.' : undefined}
                      className="py-2.5"
                    >
                      <Toggle
                        checked={checked}
                        disabled={isBase || (!checked && atLimit)}
                        ariaLabel={`Accept ${c} at checkout`}
                        onChange={v => {
                          if (isBase && !v) return; // can never disable your own store currency
                          setEnabledCurrencies(prev => (v ? [...(prev ?? []), c] : (prev ?? []).filter(x => x !== c)));
                        }}
                      />
                    </SettingsRow>
                  );
                })}
              </div>
            </div>
          )}
        </SettingsCard>

        <SaveBar isDirty={isDirty} saving={saving} onSave={handleSave} saveMsg={saveMsg} />
      </div>
    </div>
  );
}

// ── Custom domains live in `DomainsSection.tsx` ──
// (Stripe Connect's "Payment Gateway" card used to live here — moved to the
// Integrations page, where a seller now manages every payment gateway,
// Stripe included, in one place. See StripeConnectSection in
// `features/seller/store/Dashboard/Operations/integrations/Integrations.tsx`.)

/** Settings Hub's "Domains" tab — thin wrapper resolving `useStoreWorkspace()`
 *  for the card above (which stays store-agnostic/props-driven so it could
 *  in principle be reused elsewhere). */
export function DomainSettingsTab() {
  const { storeId, loading } = useStoreWorkspace();
  if (loading) return null;
  return (
    <div className="px-4 lg:px-7 py-6">
      {storeId && (
        <div className="flex flex-col gap-5">
          <DomainsSection storeId={storeId} />
        </div>
      )}
    </div>
  );
}

// ── Store Visibility (real Shopify-style password/coming-soon gate — this is
// Shopify's "Password protect your online store" feature, NOT its separate
// "Customer privacy" cookie-consent settings; see `PrivacyTab` further down
// for that real, different feature) ─────────────────────────────────────────
function StoreVisibilityCard({ storeId, store, refetch }: {
  storeId: string;
  store: { privacyMode: StorePrivacyMode } | null;
  refetch: () => void;
}) {
  const [mode, setMode] = useState<StorePrivacyMode>('public');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { setMode(store?.privacyMode ?? 'public'); setPassword(''); setMsg(null); }, [store?.privacyMode]);

  async function save() {
    setSaving(true); setMsg(null);
    try {
      await apiUpdateStorePrivacy(storeId, { privacyMode: mode, password: password.trim() || undefined });
      setPassword('');
      refetch();
      setMsg({ ok: true, text: 'Storefront visibility updated.' });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update storefront visibility.' });
    } finally {
      setSaving(false);
    }
  }

  const isDirty = mode !== (store?.privacyMode ?? 'public') || password.trim().length > 0;

  const OPTIONS: { value: StorePrivacyMode; label: string; description: string; icon: typeof Globe }[] = [
    { value: 'public', label: 'Public', description: 'Anyone can view this store.', icon: Globe },
    { value: 'password', label: 'Password protected', description: 'Visitors must enter a password to view the store.', icon: Lock },
    { value: 'coming_soon', label: 'Coming soon', description: 'Show a "coming soon" page — no password needed.', icon: Clock },
  ];

  return (
    <SettingsCard
      title="Storefront visibility"
      icon={<EyeOff size={14} />}
      description="Who can reach your store while you build it."
    >
      <div role="radiogroup" aria-label="Store visibility" className="flex flex-col gap-2.5">
        {OPTIONS.map(opt => (
          <SettingsChoice
            key={opt.value}
            name="store-privacy-mode"
            checked={mode === opt.value}
            label={opt.label}
            description={opt.description}
            icon={<opt.icon size={14} />}
            onChange={() => setMode(opt.value)}
          />
        ))}
      </div>

      {mode === 'password' && (
        <div className="mt-4">
          <Field label="Password">
            <input
              type="text"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={store?.privacyMode === 'password' ? 'Leave blank to keep current password' : 'Set a password'}
              className={inputCls}
            />
          </Field>
        </div>
      )}

      <SettingsSaveBar isDirty={isDirty} saving={saving} onSave={save} saveMsg={msg} />
    </SettingsCard>
  );
}

const DEFAULT_COOKIE_MESSAGE = 'We use cookies to improve your experience and for analytics. By continuing to browse, you agree to our use of cookies.';

function formatRequestDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, inStoreZone(iso, { year: 'numeric', month: 'short', day: 'numeric' }));
}

// ── Customer Privacy — the real Shopify-equivalent of Settings → Customer
// Privacy: cookie-consent banner (with real region scoping) + a real,
// submittable "Do Not Sell" request tool, not just a static disclosure.
// Deliberately does NOT build fake third-party app data-access permissions
// — this app has no third-party app marketplace, so there is nothing real
// to gate there (Shopify's own equivalent only exists because IT has one). ──
function CustomerPrivacyCard({ storeId, store, refetch }: {
  storeId: string;
  store: {
    cookieBannerEnabled: boolean; cookieBannerMessage: string | null; cookieBannerRegionMode: 'all' | 'eu_uk_only';
    cookieBannerPosition: 'bottom_bar' | 'bottom_corner'; cookieBannerColorMode: 'dark' | 'light' | 'brand';
    showDoNotSellLink: boolean; privacyRequests: StorePrivacyRequest[];
  } | null;
  refetch: () => void;
}) {
  const [cookieBannerEnabled, setCookieBannerEnabled] = useState(false);
  const [cookieBannerMessage, setCookieBannerMessage] = useState('');
  const [cookieBannerRegionMode, setCookieBannerRegionMode] = useState<'all' | 'eu_uk_only'>('all');
  const [cookieBannerPosition, setCookieBannerPosition] = useState<'bottom_bar' | 'bottom_corner'>('bottom_bar');
  const [cookieBannerColorMode, setCookieBannerColorMode] = useState<'dark' | 'light' | 'brand'>('dark');
  const [showDoNotSellLink, setShowDoNotSellLink] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!store) return;
    setCookieBannerEnabled(!!store.cookieBannerEnabled);
    setCookieBannerMessage(store.cookieBannerMessage ?? '');
    setCookieBannerRegionMode(store.cookieBannerRegionMode ?? 'all');
    setCookieBannerPosition(store.cookieBannerPosition ?? 'bottom_bar');
    setCookieBannerColorMode(store.cookieBannerColorMode ?? 'dark');
    setShowDoNotSellLink(!!store.showDoNotSellLink);
  }, [store]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await apiUpdateStore({ storeId, cookieBannerEnabled, cookieBannerMessage: cookieBannerMessage.trim() || null, cookieBannerRegionMode, cookieBannerPosition, cookieBannerColorMode, showDoNotSellLink });
      refetch();
      setSaveMsg({ ok: true, text: 'Privacy settings updated successfully.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed to update privacy settings.' });
    } finally {
      setSaving(false);
    }
  };

  const markComplete = async (requestId: string) => {
    setCompletingId(requestId);
    try {
      await apiCompletePrivacyRequest(storeId, requestId);
      refetch();
    } catch { /* the row's own "Mark Complete" button stays clickable to retry */ }
    finally { setCompletingId(null); }
  };

  const isDirty =
    !!store &&
    (cookieBannerEnabled !== !!store.cookieBannerEnabled ||
      cookieBannerMessage !== (store.cookieBannerMessage ?? '') ||
      cookieBannerRegionMode !== (store.cookieBannerRegionMode ?? 'all') ||
      cookieBannerPosition !== (store.cookieBannerPosition ?? 'bottom_bar') ||
      cookieBannerColorMode !== (store.cookieBannerColorMode ?? 'dark') ||
      showDoNotSellLink !== !!store.showDoNotSellLink);

  const requests = store?.privacyRequests ?? [];
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <SettingsCard
      title="Customer privacy"
      icon={<ShieldCheck size={14} />}
      description="Cookie consent and buyer data requests on your storefront."
    >
      <div className="-mx-5 border-y border-fog px-5">
        <SettingsRow
          label="Show a cookie consent banner"
          description='Visitors get a real banner with "Accept All" and "Manage Preferences" (Analytics/Marketing) — your tracking pixels only load for the categories they actually approve: Google Analytics under Analytics, Facebook/Google Ads/TikTok under Marketing.'
        >
          <Toggle checked={cookieBannerEnabled} onChange={setCookieBannerEnabled} ariaLabel="Show a cookie consent banner" />
        </SettingsRow>
      </div>

      {cookieBannerEnabled && (
        <>
          <div className="mt-4">
            <Field label="Banner message">
              <textarea
                value={cookieBannerMessage}
                onChange={e => setCookieBannerMessage(e.target.value)}
                placeholder={DEFAULT_COOKIE_MESSAGE}
                rows={3}
                maxLength={300}
                className={`${inputCls} resize-y min-h-[70px]`}
              />
              <p className="text-[11px] text-slate mt-1">Leave blank to use the default message shown above as a placeholder.</p>
            </Field>
          </div>

          <div className="mt-4">
            <SettingsGroupLabel className="mb-2">Who sees the banner</SettingsGroupLabel>
            <div role="radiogroup" aria-label="Who sees the banner" className="flex flex-col gap-2.5">
              <SettingsChoice
                name="cookie-region-mode"
                checked={cookieBannerRegionMode === 'all'}
                label="All visitors"
                description="Every visitor sees the banner, regardless of where they're browsing from."
                onChange={() => setCookieBannerRegionMode('all')}
              />
              <SettingsChoice
                name="cookie-region-mode"
                checked={cookieBannerRegionMode === 'eu_uk_only'}
                label="Only regions with consent laws (EU/UK)"
                description="Only shown to visitors whose location resolves to an EU country or the UK — everyone else browses with no banner."
                onChange={() => setCookieBannerRegionMode('eu_uk_only')}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <SettingsGroupLabel className="mb-2">Position</SettingsGroupLabel>
              <div role="radiogroup" aria-label="Banner position" className="flex flex-col gap-2">
                {([
                  { value: 'bottom_bar' as const, label: 'Bottom bar', desc: 'Full-width bar across the bottom.' },
                  { value: 'bottom_corner' as const, label: 'Bottom corner', desc: 'Compact floating card, bottom-right.' },
                ]).map(opt => (
                  <SettingsChoice
                    key={opt.value}
                    name="cookie-position"
                    checked={cookieBannerPosition === opt.value}
                    label={opt.label}
                    description={opt.desc}
                    onChange={() => setCookieBannerPosition(opt.value)}
                  />
                ))}
              </div>
            </div>
            <div>
              <SettingsGroupLabel className="mb-2">Color</SettingsGroupLabel>
              <div role="radiogroup" aria-label="Banner color" className="flex flex-col gap-2">
                {([
                  { value: 'dark' as const, label: 'Dark', desc: 'Black background, white text.' },
                  { value: 'light' as const, label: 'Light', desc: 'White background, dark text.' },
                  { value: 'brand' as const, label: 'Match my theme', desc: "Uses your storefront's brand color." },
                ]).map(opt => (
                  <SettingsChoice
                    key={opt.value}
                    name="cookie-color"
                    checked={cookieBannerColorMode === opt.value}
                    label={opt.label}
                    description={opt.desc}
                    onChange={() => setCookieBannerColorMode(opt.value)}
                  />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      <div className="mt-4 -mx-5 border-y border-fog px-5">
        <SettingsRow
          label='"Do Not Sell My Personal Information" link'
          description='Adds a real footer link (required in some regions, e.g. California/CCPA) — a visitor can submit a request, which shows up below for you to resolve.'
        >
          <Toggle checked={showDoNotSellLink} onChange={setShowDoNotSellLink} ariaLabel='Show a "Do Not Sell My Personal Information" footer link' />
        </SettingsRow>
      </div>

      {showDoNotSellLink && (
        <div className="mt-4">
          <SettingsGroupLabel className="mb-2">
            Data requests {pendingCount > 0 && <span className="text-brand-orange">({pendingCount} pending)</span>}
          </SettingsGroupLabel>
          {requests.length === 0 ? (
            <p className="text-[11.5px] text-slate">No requests submitted yet.</p>
          ) : (
            <div className="divide-y divide-fog">
              {requests.slice().reverse().map(r => (
                <SettingsRow
                  key={r._id}
                  label={r.email}
                  description={formatRequestDate(r.createdAt)}
                  className="py-2.5"
                >
                  {r.status === 'completed' ? (
                    <span className="text-[11px] font-semibold text-success">Resolved</span>
                  ) : (
                    <Button size="sm" variant="outline" loading={completingId === r._id} onClick={() => markComplete(r._id)}>Mark Complete</Button>
                  )}
                </SettingsRow>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="mt-4 text-[11.5px] text-slate leading-relaxed">
        Your Privacy Policy page's own content is written in <span className="font-semibold text-charcoal">Settings → Policies</span> (create it from a template, then edit it) — the footer link above points to it automatically once it is published.
      </p>

      <SettingsSaveBar isDirty={isDirty} saving={saving} onSave={handleSave} saveMsg={saveMsg} />
    </SettingsCard>
  );
}

/** Settings Hub's "Privacy" tab — both the storefront-access gate ("Store
 *  Visibility", Shopify's "Password protect your online store") and the
 *  real customer-privacy tools (cookie consent + data requests), merged
 *  into one tab since they're both genuinely "Privacy" from a seller's
 *  point of view even though they're two structurally distinct Shopify
 *  features under the hood. */
export function PrivacyTab() {
  const { store, storeId, loading, refetch } = useStoreWorkspace();
  if (loading) return null;
  return (
    <div className="px-4 lg:px-7 py-6">
      <div className="flex flex-col gap-5">
        {storeId && <StoreVisibilityCard storeId={storeId} store={store ? { privacyMode: store.privacyMode } : null} refetch={refetch} />}
        {storeId && (
          <CustomerPrivacyCard
            storeId={storeId}
            store={store ? {
              cookieBannerEnabled: store.cookieBannerEnabled,
              cookieBannerMessage: store.cookieBannerMessage,
              cookieBannerRegionMode: store.cookieBannerRegionMode,
              cookieBannerPosition: store.cookieBannerPosition,
              cookieBannerColorMode: store.cookieBannerColorMode,
              showDoNotSellLink: store.showDoNotSellLink,
              privacyRequests: store.privacyRequests,
            } : null}
            refetch={refetch}
          />
        )}
      </div>
    </div>
  );
}
