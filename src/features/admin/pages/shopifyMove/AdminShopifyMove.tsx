import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRightLeft } from 'lucide-react';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import { ShopifyMovePanel } from '@/features/shopify-move/ShopifyMovePanel';
import { adminShopifyMoveApi } from '@/api/services/shopifyMigration';

/** Super Admin → Clients → a store → "Move from Shopify": the onboarding team runs the move for the seller, with their go-ahead. */
export function AdminShopifyMove() {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const api = useMemo(() => adminShopifyMoveApi(storeId), [storeId]);
  return (
    <>
      <AdminPageHeader title="Move from Shopify" subtitle="Bring a seller's Shopify store into their Solvexo store. Get the seller's go-ahead first: it adds products, customers and order history to their store." icon={<ArrowRightLeft size={18} />} />
      <div className="px-4 sm:px-7 py-5 flex flex-col gap-4 max-w-[920px]">
        <Link to="/admin/clients" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-slate no-underline hover:text-brand-orange"><ArrowLeft size={13} /> Clients</Link>
        <ShopifyMovePanel key={storeId} api={api} />
      </div>
    </>
  );
}
