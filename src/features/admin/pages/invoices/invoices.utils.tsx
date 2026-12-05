import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { errMsg, useStableToast } from '../sales/sales.utils';

export { errMsg, useStableToast };
/** Loads on mount and when `deps` change. A failure shows once and leaves `failed` set (never an endless skeleton). */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[], failMsg: string): [T | null, () => void, boolean] {
  const toast = useStableToast();
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(r => { if (live) { setData(r); setFailed(false); } }).catch(e => { if (live) { setFailed(true); toast.error(errMsg(e, failMsg)); } });
    return () => { live = false; };
    // The loader is rebuilt every render; the listed deps decide when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, toast]);
  return [data, () => setTick(t => t + 1), failed];
}

/** The table empty state after a failed load: says so, with Try again (never "nothing here"). */
export const loadErrorState = (onRetry: () => void) => ({ icon: <FileText size={28} className="text-slate/50" />, title: 'Could not load this', description: 'Check your connection and try again.', action: { label: 'Try again', onClick: onRetry } });
export const SKELETON = <div className="h-48 rounded-xl bg-cream animate-pulse" />;
export const digits = (s: string) => s.replace(/[^\d.]/g, '');
