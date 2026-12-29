import { useNavigate } from 'react-router-dom';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { StatusScreen } from '@/components/comman/status/StatusScreen';

// Catch-all for an unmapped `/store/:storeId/*` sub-route (bookmark, stale
// link, typo) — a real not-found screen inside the workspace, with a way back.
export default function StoreNotFound() {
  const navigate = useNavigate();
  const { storeId } = useStoreWorkspace();
  return (
    <>
      <StorePageHeader title="Page not found" />
      <StatusScreen
        variant="inline"
        kind="notFound"
        primary={{ label: 'Go to dashboard', onClick: () => navigate(`/store/${storeId}/dashboard`) }}
        secondary={{ label: 'Go back', onClick: () => navigate(-1) }}
      />
    </>
  );
}
