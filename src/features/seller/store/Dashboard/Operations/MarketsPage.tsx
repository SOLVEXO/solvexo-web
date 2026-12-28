import { StorePageHeader } from '@/components/layouts/StoreLayout';
import { MarketsSettings } from './MarketsSettings';

/** Markets as its own page, like Shopify (the same screen is also a tab in Settings). */
export default function MarketsPage() {
  return (
    <>
      <StorePageHeader title="Markets" subtitle="Countries you sell to, with their currency, languages and pricing." />
      <MarketsSettings hideTitle />
    </>
  );
}
