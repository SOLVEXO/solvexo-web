import { useCallback, useEffect } from 'react';
import { useKeepAliveTabs } from '@/hooks/useKeepAliveTabs';
import { useUrlTab } from '@/hooks/useUrlTab';

interface Options {
  param?: string;
  allowed?: readonly string[];
  clear?: readonly string[];
}

/** `useKeepAliveTabs` whose active tab lives in the URL (`?tab=...`): same return shape, so a hub that
 *  keeps visited panes mounted gets one address per tab. The URL is the single source of truth. */
export function useUrlKeepAliveTabs<T extends string = string>(fallback: NoInfer<T>, options: Options = {}) {
  const [urlTab, setUrlTab] = useUrlTab<T>(fallback, options);
  const api = useKeepAliveTabs(urlTab);
  const { setActiveTab: markVisited } = api;
  // Mark the pane as visited so it stays mounted once opened.
  useEffect(() => { markVisited(urlTab); }, [urlTab, markVisited]);
  const paneClassName = useCallback((id: string) => (urlTab === id ? '' : 'hidden'), [urlTab]);
  const isActive = useCallback((id: string) => urlTab === id, [urlTab]);
  return { ...api, activeTab: urlTab, setActiveTab: setUrlTab, paneClassName, isActive };
}
