import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

interface Options {
  /** Query parameter that carries the tab. Main tabs use `tab`, tabs inside a tab use `view`. */
  param?: string;
  /** Only these ids are valid; anything else in the URL falls back to the default. */
  allowed?: readonly string[];
  /** Parameters removed when this tab changes (e.g. a nested `view` or a page number). */
  clear?: readonly string[];
}

/** A tab that lives in the URL (`?tab=settings`), so every tab has its own address:
 *  reload keeps it, Back/Forward move between tabs and a copied link opens the same tab.
 *  Drop-in for `useState(default)`: returns `[tab, setTab]`. Other query parameters are kept. */
export function useUrlTab<T extends string = string>(
  fallback: NoInfer<T>,
  { param = 'tab', allowed, clear }: Options = {},
): [T, (id: T) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get(param);
  const tab = (raw && (!allowed || allowed.includes(raw)) ? raw : fallback) as T;

  const clearKey = (clear ?? []).join('|');
  const setTab = useCallback((id: T) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(param, id);
      if (clearKey) clearKey.split('|').forEach((k) => next.delete(k));
      return next;
    });
  }, [setParams, param, clearKey]);

  return [tab, setTab];
}
