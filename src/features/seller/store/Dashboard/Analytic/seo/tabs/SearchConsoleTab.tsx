import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { savePendingSeoConnect } from '@/utils/seoConnectPending';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { IntegrationCard, type IntegrationProvider } from '@/components/comman/seo';
import { useSeoIntegrations, useSeoIntegrationMutations } from '@/hooks/seller/seo/useSeoIntegrations';

interface SearchConsoleTabProps {
  storeId: string;
}

const PROVIDERS: IntegrationProvider[] = ['gsc', 'ga4', 'merchant_center', 'bing'];
const REDIRECT_URI = typeof window !== 'undefined' ? `${window.location.origin}/seo/integrations/callback` : '';

export function SearchConsoleTab({ storeId }: SearchConsoleTabProps) {
  const { data, loading, error, refetch } = useSeoIntegrations(storeId);
  const { getAuthUrl, disconnect, submitting } = useSeoIntegrationMutations();
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const navigate = useNavigate();
  const workspaceStore = useStoreWorkspaceOptional()?.store;
  const defaultSite = workspaceStore?.slug ? `https://${workspaceStore.slug}.solvexo.store/` : '';

  if (error) return <AnalyticsErrorState message={error} onRetry={refetch} />;

  const rowFor = (provider: IntegrationProvider) => data?.find(r => r.provider === provider);

  const handleConnect = async (provider: IntegrationProvider) => {
    setBusyProvider(provider);
    const url = await getAuthUrl(storeId, provider, REDIRECT_URI);
    setBusyProvider(null);
    if (!url) return;
    // Google answers with only a one-time code: remember which store and service this was for (see utils/seoConnectPending).
    savePendingSeoConnect({ scope: 'store', storeId, provider, redirectUri: REDIRECT_URI, defaultSite: provider === 'gsc' || provider === 'bing' ? defaultSite : undefined });
    window.open(url, '_blank', 'noopener,noreferrer');
    // Bing has no sign-in step: the person pastes its API key on the same page Google would have returned to.
    if (provider === 'bing') navigate('/seo/integrations/callback');
  };

  const handleDisconnect = async (provider: IntegrationProvider) => {
    setBusyProvider(provider);
    if (await disconnect(storeId, provider)) refetch();
    setBusyProvider(null);
  };

  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
      {PROVIDERS.map(provider => {
        const row = rowFor(provider);
        return (
          <IntegrationCard
            key={provider}
            provider={provider}
            status={row?.status ?? 'disconnected'}
            lastSyncedAt={row?.lastSyncedAt}
            lastError={row?.lastError}
            loading={loading}
            busy={submitting && busyProvider === provider}
            onConnect={() => handleConnect(provider)}
            onDisconnect={() => handleDisconnect(provider)}
          />
        );
      })}
    </div>
  );
}
