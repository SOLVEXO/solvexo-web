import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRightLeft } from 'lucide-react';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import { WordPressMovePanel } from '@/features/wordpress-move/WordPressMovePanel';
import { adminWooMoveApi } from '@/api/services/wooMigration';

/** Super Admin → Clients → a store → "Move from WordPress": the onboarding team runs the move for the seller, with their go-ahead. */
export function AdminWordPressMove() {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const api = useMemo(() => adminWooMoveApi(storeId), [storeId]);
  const navigate = useNavigate();
  return (
    <>
      <AdminPageHeader title="Move from WordPress" subtitle="Bring a seller's WooCommerce shop into their Solvexo store. Get the seller's go-ahead first: it adds products, customers and order history to their store." icon={<ArrowRightLeft size={18} />} />
      <div className="px-4 sm:px-7 py-5 flex flex-col gap-4 max-w-[920px]">
        <button type="button" onClick={() => navigate(-1)} className="self-start inline-flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer text-[12.5px] font-semibold text-slate hover:text-brand-orange"><ArrowLeft size={13} /> Back</button>
        <WordPressMovePanel key={storeId} api={api} forSeller={false} />
      </div>
    </>
  );
}
