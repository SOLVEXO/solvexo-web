import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const TitleCtx = createContext<string | null>(null);
const SetCtx = createContext<(t: string | null) => void>(() => {});

/** Holds the title the page banner shows; a page sets it with `useGravityPageTitle`. */
export function GravityPageTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState<string | null>(null);
  return <SetCtx.Provider value={setTitle}><TitleCtx.Provider value={title}>{children}</TitleCtx.Provider></SetCtx.Provider>;
}

/** Call from a page with its own title (a collection name, an article title...). Pass nothing while it is still loading. */
export function useGravityPageTitle(title?: string | null) {
  const set = useContext(SetCtx);
  useEffect(() => {
    set(title ?? null);
    return () => set(null);
  }, [title, set]);
}

export const useCurrentGravityTitle = () => useContext(TitleCtx);
