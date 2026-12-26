import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiCampaignEvent, apiGetMyCampaignSegments, apiGetPublicCampaigns } from '@/api/services/storePopups';
import { useCartContext } from '@/contexts/CartContext';
import { getAuthCookie } from '@/utils/authCookie';
import { CampaignFrame } from './CampaignView';
import { bumpPageViews, eligible, frequencyOk, markClosed, markConverted, markSeen, readMemory, seenThisSession, visitorKind, filterBySegments, teaserVisible, pagesOk, type RuleContext } from './campaignRules';
import { KIND_INFO, type CampaignAction, type PublicCampaign, type ThemeTokens } from './campaignTypes';

/**
 * Mounted once by StorefrontLayout, so every theme shows the same popups / banners / bars.
 * Fetches the store's live campaigns, keeps the ones that fit this visitor and page, arms each one's trigger
 * (load, delay, scroll, exit intent, cart add, click), shows blocking kinds one at a time (highest priority first),
 * remembers closes and views in the browser and reports views / clicks / closes for the seller's stats.
 */

const DEFAULT_DELAY: Partial<Record<string, number>> = { popup: 4, fullscreen: 3, slide_in: 6, side_drawer: 4 };

export function CampaignHost({ storeId, tokens, timeZone: tzProp, languages, language }: { storeId: string; tokens: ThemeTokens; timeZone?: string | null; languages: string[]; language: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { cartCount, cart } = useCartContext();
  const [list, setList] = useState<PublicCampaign[]>([]);
  const [storeTz, setStoreTz] = useState<string | null>(null);
  const timeZone = storeTz ?? tzProp ?? null; // the store's clock decides schedules; the visitor's browser is only the fallback
  const [open, setOpen] = useState<string[]>([]);       // ids on screen (also while their closing animation runs)
  const [closing, setClosing] = useState<string[]>([]); // ids that are animating out
  const firedRef = useRef(new Set<string>());
  const dismissedRef = useRef(new Set<string>());
  const freqRef = useRef(new Map<string, boolean>());
  const queueRef = useRef<string[]>([]);
  const pageViewsRef = useRef(0);
  const prevCartRef = useRef<number | null>(null);
  const loggedIn = !!getAuthCookie('accessToken');
  const inFrame = typeof window !== 'undefined' && window.self !== window.top;
  const byId = useMemo(() => new Map(list.map(c => [c.id, c])), [list]);
  const openRef = useRef<string[]>([]);
  openRef.current = open;

  useEffect(() => {
    if (inFrame) return; // the theme editor preview never shows the store's live popups
    let alive = true;
    apiGetPublicCampaigns(storeId).then(async r => {
      const all = Array.isArray(r.data) ? r.data : [];
      // segment-targeted campaigns need to know who the customer is: only a signed-in customer in the segment ever sees them
      let matched: string[] | null = null;
      if (loggedIn && all.some(c => c.rules.audience?.segmentId)) matched = await apiGetMyCampaignSegments(storeId).then(m => (Array.isArray(m.segmentIds) ? m.segmentIds : null)).catch(() => null);
      if (!alive) return;
      setList(filterBySegments(all, matched));
      setStoreTz(typeof r.timeZone === 'string' && r.timeZone ? r.timeZone : null);
    }).catch(() => { /* a failed lookup just means no popups */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, inFrame, loggedIn]);

  const visit = useMemo(() => visitorKind(), []);
  const cartValue = Number((cart as { totalPrice?: number } | null)?.totalPrice ?? 0);

  const overlayOpen = () => openRef.current.some(id => { const c = byId.get(id); return c && KIND_INFO[c.kind].slot === 'overlay'; });

  const show = useCallback((id: string) => {
    const c = byId.get(id);
    if (!c) return;
    const slot = KIND_INFO[c.kind].slot;
    if (openRef.current.includes(id) || dismissedRef.current.has(id)) return;
    if (slot === 'overlay') {
      if (firedRef.current.has(id)) return;
      if (overlayOpen()) { if (!queueRef.current.includes(id)) queueRef.current.push(id); return; }
    }
    // the frequency rule is judged once, when the campaign first wants to appear in this page load
    if (!freqRef.current.has(id)) freqRef.current.set(id, frequencyOk(c.kind, c.rules.frequency, readMemory(storeId, id), seenThisSession(storeId, id)));
    if (!freqRef.current.get(id)) { firedRef.current.add(id); return; }
    firedRef.current.add(id);
    openRef.current = [...openRef.current, id];
    setOpen(o => (o.includes(id) ? o : [...o, id]));
    if (c.kind !== 'age_gate') markSeen(storeId, id); // a gate counts only once it was answered
    apiCampaignEvent(storeId, id, 'view').catch(() => undefined);
    const auto = c.design.autoCloseSec;
    if (auto && auto > 0) window.setTimeout(() => requestClose(id, 'auto'), auto * 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byId, storeId]);

  const requestClose = useCallback((id: string, reason: 'x' | 'backdrop' | 'esc' | 'auto' | 'route' | 'action') => {
    setClosing(cs => (cs.includes(id) ? cs : [...cs, id]));
    const c = byId.get(id);
    if (!c) return;
    if (reason !== 'route') {
      dismissedRef.current.add(id);
      markClosed(storeId, id);
      if (c.kind === 'age_gate') markSeen(storeId, id);
      apiCampaignEvent(storeId, id, 'close').catch(() => undefined);
    }
  }, [byId, storeId]);

  // A theme whose header is position:fixed would sit on top of a top bar / notice banner. Whatever the theme, push that header down by
  // the part of the banner still on screen (0 once the banner has scrolled away), and put it back when the banner is gone.
  const hasTopBar = open.some(id => { const c = byId.get(id); return c && KIND_INFO[c.kind].slot === 'top'; });
  useEffect(() => {
    if (inFrame || !hasTopBar) return;
    let header: HTMLElement | null = null;
    let base = 0;
    let had = '';
    const restore = () => { if (header) { if (had) header.style.setProperty('top', had); else header.style.removeProperty('top'); } header = null; };
    const tick = () => {
      const bars = Array.from(document.querySelectorAll<HTMLElement>('[data-cp-top]'));
      const offset = Math.max(0, ...bars.map(b => b.getBoundingClientRect().bottom));
      const h = document.querySelector<HTMLElement>('header');
      if (!h || getComputedStyle(h).position !== 'fixed') { restore(); return; }
      if (h !== header) { restore(); header = h; had = h.style.getPropertyValue('top'); h.style.removeProperty('top'); base = parseFloat(getComputedStyle(h).top) || 0; }
      header.style.setProperty('top', `${base + offset}px`, 'important');
    };
    tick();
    const t = window.setInterval(tick, 250);
    document.addEventListener('scroll', tick, true);
    window.addEventListener('resize', tick);
    return () => { window.clearInterval(t); document.removeEventListener('scroll', tick, true); window.removeEventListener('resize', tick); restore(); };
  }, [hasTopBar, inFrame]);

  const afterClosed = useCallback((id: string) => {
    openRef.current = openRef.current.filter(x => x !== id);
    setOpen(o => o.filter(x => x !== id));
    setClosing(cs => cs.filter(x => x !== id));
    // next blocking campaign in the queue (highest priority first)
    const next = queueRef.current
      .map(q => byId.get(q)).filter((c): c is PublicCampaign => !!c)
      .sort((a, b) => (b.rules.priority ?? 0) - (a.rules.priority ?? 0))[0];
    if (next && !overlayOpen()) { queueRef.current = queueRef.current.filter(q => q !== next.id); window.setTimeout(() => show(next.id), 500); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byId, show]);

  // page changes: count the view, close what no longer fits, arm the triggers of what does
  useEffect(() => {
    if (inFrame || !list.length) return;
    pageViewsRef.current = bumpPageViews();
    const ctx: RuleContext = {
      pathname, now: new Date(), isMobile: typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches, loggedIn, cartCount, cartValue, language, country: null,
      visitor: visit.visitor, pageViews: pageViewsRef.current, timeZone,
    };
    const fits = list.filter(c => eligible(c, ctx, languages)).sort((a, b) => (b.rules.priority ?? 0) - (a.rules.priority ?? 0));
    const fitIds = new Set(fits.map(c => c.id));
    openRef.current.forEach(id => { if (!fitIds.has(id) && !closing.includes(id)) requestClose(id, 'route'); });
    queueRef.current = queueRef.current.filter(id => fitIds.has(id));

    const cleanups: Array<() => void> = [];
    const hasHover = typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover)').matches;
    for (const c of fits) {
      const slot = KIND_INFO[c.kind].slot;
      const trigger = c.rules.trigger ?? (DEFAULT_DELAY[c.kind] ? 'delay' : 'load');
      if (slot !== 'overlay' && trigger === 'load') {
        const id = window.setTimeout(() => show(c.id), 0);
        cleanups.push(() => window.clearTimeout(id));
        continue;
      }
      if (slot === 'overlay' && firedRef.current.has(c.id)) continue;
      if (trigger === 'load') { const id = window.setTimeout(() => show(c.id), 0); cleanups.push(() => window.clearTimeout(id)); }
      else if (trigger === 'delay') { const id = window.setTimeout(() => show(c.id), Math.max(0, c.rules.delaySec ?? DEFAULT_DELAY[c.kind] ?? 3) * 1000); cleanups.push(() => window.clearTimeout(id)); }
      else if (trigger === 'scroll') {
        const need = Math.max(1, c.rules.scrollPct ?? 50);
        const onScroll = (e: Event) => {
          const t = e.target as Element | Document;
          const el = (t === document ? document.scrollingElement : t) as HTMLElement | null;
          if (!el || !el.scrollHeight || el.scrollHeight <= el.clientHeight) return;
          if ((el.scrollTop / (el.scrollHeight - el.clientHeight)) * 100 >= need) { show(c.id); document.removeEventListener('scroll', onScroll, true); }
        };
        document.addEventListener('scroll', onScroll, true);
        cleanups.push(() => document.removeEventListener('scroll', onScroll, true));
      } else if (trigger === 'exit') {
        if (hasHover) {
          const onLeave = (e: MouseEvent) => { if (e.clientY <= 0 && !e.relatedTarget) show(c.id); };
          document.addEventListener('mouseout', onLeave);
          cleanups.push(() => document.removeEventListener('mouseout', onLeave));
        } else {
          // touch screens have no "leaving": a quick scroll back up is the closest signal
          let lastTop = 0; let lastAt = 0;
          const onScroll = (e: Event) => {
            const el = (e.target === document ? document.scrollingElement : e.target) as HTMLElement | null;
            if (!el || typeof el.scrollTop !== 'number') return;
            const now = Date.now();
            if (lastAt && lastTop - el.scrollTop > 160 && now - lastAt < 200) show(c.id);
            lastTop = el.scrollTop; lastAt = now;
          };
          document.addEventListener('scroll', onScroll, true);
          cleanups.push(() => document.removeEventListener('scroll', onScroll, true));
        }
      } else if (trigger === 'click' && c.rules.clickId) {
        const sel = `[data-popup-open="${c.rules.clickId}"], a[href="#popup-${c.rules.clickId}"]`;
        const onClick = (e: MouseEvent) => {
          const hit = (e.target as Element | null)?.closest?.(sel);
          if (!hit) return;
          e.preventDefault();
          firedRef.current.delete(c.id); dismissedRef.current.delete(c.id); freqRef.current.set(c.id, true);
          show(c.id);
        };
        document.addEventListener('click', onClick);
        cleanups.push(() => document.removeEventListener('click', onClick));
      }
      // cart_add is armed by the cart effect below
    }
    return () => cleanups.forEach(f => f());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, pathname, loggedIn, language, timeZone, inFrame]);

  // "when something is added to the cart" campaigns
  useEffect(() => {
    if (inFrame) return;
    const prev = prevCartRef.current;
    prevCartRef.current = cartCount;
    if (prev === null || cartCount <= prev) return;
    const ctx: RuleContext = { pathname, now: new Date(), isMobile: window.matchMedia('(max-width: 767px)').matches, loggedIn, cartCount, cartValue, language, country: null, visitor: visit.visitor, pageViews: pageViewsRef.current, timeZone };
    list.filter(c => c.rules.trigger === 'cart_add' && eligible(c, ctx, languages)).sort((a, b) => (b.rules.priority ?? 0) - (a.rules.priority ?? 0)).forEach(c => show(c.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartCount]);

  const act = useCallback((id: string, a: CampaignAction) => {
    if (a.type === 'link') {
      apiCampaignEvent(storeId, id, 'click').catch(() => undefined);
      const c = byId.get(id);
      if (c && c.kind !== 'floating_button' && c.kind !== 'top_bar' && c.kind !== 'sticky_bar') { /* the popup closes with the click unless it opens a new tab */ }
      if (a.href.startsWith('/') && !a.newTab) { navigate(a.href); if (c && KIND_INFO[c.kind].slot === 'overlay') requestClose(id, 'action'); }
      else if (a.newTab) window.open(a.href, '_blank', 'noopener,noreferrer');
      else window.location.href = a.href;
    } else if (a.type === 'close' || a.type === 'dismiss') {
      requestClose(id, 'action');
    } else if (a.type === 'copy' || a.type === 'subscribed') {
      markConverted(storeId, id);
      apiCampaignEvent(storeId, id, 'convert').catch(() => undefined);
    }
  }, [byId, navigate, requestClose, storeId]);

  // the small "open it again" tab of popups the visitor closed (only on pages where the popup itself may appear)
  const teasers = inFrame ? [] : list.filter(c => !open.includes(c.id) && teaserVisible(c, readMemory(storeId, c.id)) && pagesOk(c, { pathname } as RuleContext, languages));
  const reopen = (id: string) => {
    dismissedRef.current.delete(id); firedRef.current.delete(id); freqRef.current.set(id, true); // the visitor asked for it: no frequency rule applies
    queueRef.current = queueRef.current.filter(x => x !== id);
    show(id);
  };

  if (inFrame || (!open.length && !teasers.length)) return null;
  return (
    <>
      {!overlayOpen() && teasers.slice(0, 1).map(c => (
        <button
          key={`teaser-${c.id}`} type="button" onClick={() => reopen(c.id)} aria-label={c.design.teaserText || 'Open offer'}
          style={{ position: 'fixed', insetInlineEnd: 16, bottom: 16, zIndex: 2147483000, background: tokens.primary, color: '#fff', border: 0, borderRadius: 999, padding: '10px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 6px 20px rgba(0,0,0,.22)', fontFamily: 'inherit', maxWidth: 'calc(100vw - 32px)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >{c.design.teaserText || 'Open offer'}</button>
      ))}
      {open.map(id => {
        const c = byId.get(id);
        if (!c) return null;
        return (
          <CampaignFrame
            key={id} campaign={{ id: c.id, kind: c.kind, design: c.design }} tokens={tokens} storeId={storeId} preview={false}
            open={!closing.includes(id)} onClose={reason => requestClose(id, reason)} onClosed={() => afterClosed(id)} onAction={a => act(id, a)}
          />
        );
      })}
    </>
  );
}
