import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Card } from '@/components/comman/ui/Card';
import { Select, Input } from '@/components/comman/ui/Input';
import { Field } from '@/components/comman/ui/Field';
import { SkeletonBox } from '@/components/comman/ui/SkeletonBox';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { SchemaPreview, SocialPreviewCard } from '@/components/comman/seo';
import { useSeoPagePreview } from '@/hooks/seller/seo/useSeoPreview';
import { useSeoProducts } from '@/hooks/seller/seo/useSeoProducts';
import { useStoreCollectionsSeo } from '@/hooks/seller/seo/useSeoContent';
import { pagePreviewNotes, previewPathFromInput } from './previewNotes';

interface PreviewsTabProps {
  storeId: string;
  storeSlug?: string;
}

const FIXED_PAGES: { label: string; path: string }[] = [
  { label: 'Home page', path: '/' },
  { label: 'All collections', path: '/collections' },
  { label: 'Blog', path: '/blog' },
  { label: 'FAQs', path: '/faqs' },
];
const CUSTOM = '__custom__';

const NOTE_STYLE = {
  error: { icon: XCircle, cls: 'text-red-600' },
  warning: { icon: AlertTriangle, cls: 'text-amber-600' },
  ok: { icon: CheckCircle2, cls: 'text-green-600' },
} as const;

/** Shows a page of the store exactly as a search engine and social networks receive it from the live storefront. */
export function PreviewsTab({ storeId, storeSlug }: PreviewsTabProps) {
  const [picked, setPicked] = useState('/');
  const [custom, setCustom] = useState('');
  const path = picked === CUSTOM ? previewPathFromInput(custom) : picked;

  const { data: productData } = useSeoProducts(storeId, { page: 1, limit: 50 });
  const { data: collections } = useStoreCollectionsSeo(storeId);
  const { data: page, loading, error } = useSeoPagePreview(storeId, path);
  const notes = useMemo(() => pagePreviewNotes(page), [page]);

  const fallbackUrl = storeSlug ? `https://${storeSlug}.solvexo.store${path === '/' ? '' : path}` : '';
  const shownUrl = page?.url || fallbackUrl;

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <p className="text-[13px] font-semibold text-carbon mb-3">Page to preview</p>
        <div className="flex gap-3 flex-wrap">
          <Field label="Page" className="mb-0 w-[280px] max-w-full">
            <Select value={picked} onChange={e => setPicked(e.target.value)}>
              {FIXED_PAGES.map(p => <option key={p.path} value={p.path}>{p.label}</option>)}
              {(collections?.length ?? 0) > 0 && (
                <optgroup label="Collections">
                  {collections!.map(c => <option key={c._id} value={`/collections/${c.slug}`}>{c.name}</option>)}
                </optgroup>
              )}
              {(productData?.items?.length ?? 0) > 0 && (
                <optgroup label="Products">
                  {productData!.items.map(p => <option key={p._id} value={`/product/${p.slug}`}>{p.name}</option>)}
                </optgroup>
              )}
              <option value={CUSTOM}>Another address…</option>
            </Select>
          </Field>
          {picked === CUSTOM && (
            <Field label="Address on your store" className="mb-0 flex-1 min-w-[220px]">
              <Input value={custom} onChange={e => setCustom(e.target.value)} placeholder="/about-us or /blog/my-post" />
            </Field>
          )}
        </div>
        <p className="text-[11px] text-slate mt-2">
          This is the page exactly as Google and social networks receive it from your live store: the same title, description, address and structured data.
        </p>
      </Card>

      {error && <AnalyticsErrorState message={error} />}

      {loading && !page ? (
        <Card><SkeletonBox height={70} width="100%" rounded="8px" /></Card>
      ) : page && (
        <>
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate mb-2">How it can look in Google</p>
            <div className="max-w-[600px]">
              <p className="text-[12px] text-[#188038] break-all">{shownUrl}</p>
              <p className="text-[18px] leading-snug text-[#1a0dab]">{page.title || 'No title'}</p>
              <p className="text-[13px] text-[#4d5156]">{page.description || 'No description.'}</p>
            </div>
            <ul className="mt-4 flex flex-col gap-1.5" aria-label="What to check">
              {notes.map((n, i) => {
                const { icon: Icon, cls } = NOTE_STYLE[n.level];
                return (
                  <li key={i} className="flex items-start gap-2 text-[12.5px] text-carbon">
                    <Icon size={15} className={`${cls} mt-[2px] shrink-0`} aria-hidden />
                    <span>{n.text}</span>
                  </li>
                );
              })}
            </ul>
            {page.canonicalUrl && page.canonicalUrl !== page.url && (
              <p className="text-[11px] text-slate mt-3 break-all">Search engines are told this page's main address is {page.canonicalUrl}</p>
            )}
          </Card>

          {page.found && !page.redirectTo && (
            <>
              <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
                <SocialPreviewCard variant="facebook" ogTitle={page.ogTitle} ogDescription={page.ogDescription} ogImage={page.ogImage} url={shownUrl} />
                <SocialPreviewCard variant="twitter" ogTitle={page.ogTitle} ogDescription={page.ogDescription} ogImage={page.ogImage} url={shownUrl} />
              </div>
              <SchemaPreview jsonLd={page.jsonLd} />
            </>
          )}
        </>
      )}
    </div>
  );
}
