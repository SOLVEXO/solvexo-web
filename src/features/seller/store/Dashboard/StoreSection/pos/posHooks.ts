import { useState } from 'react';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';

/** Loads one resource; keeps loading / error (with retry) state in one place. `key` says when the request really changes. */
export function useApi<T>(load: () => Promise<T>, key: string, enabled = true) {
  const r = useKeyedLoad<T>(load, key, enabled);
  return { data: r.data, error: r.error || null, loading: r.loading, reload: r.retry };
}

/** Server-paged list: a new filter starts again on page 1. */
export function usePage(filterKey: string) {
  const [pg, setPg] = useState({ key: filterKey, page: 1 });
  const page = pg.key === filterKey ? pg.page : 1;
  return { page, setPage: (p: number) => setPg({ key: filterKey, page: p }) };
}

