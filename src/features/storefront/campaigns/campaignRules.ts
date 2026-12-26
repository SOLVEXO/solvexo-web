import type { CampaignKind, CampaignRules, PublicCampaign } from './campaignTypes';
import { KIND_INFO } from './campaignTypes';

/** Pure "should this campaign be on screen now?" logic, plus the small browser memory (frequency, visits). */

export interface RuleContext {
  pathname: string; now: Date; isMobile: boolean; loggedIn: boolean; cartCount: number; cartValue: number;
  language: string; country: string | null; visitor: 'new' | 'returning'; pageViews: number; timeZone?: string | null;
}

const LANG_PREFIX = /^\/[a-z]{2,3}(-[A-Za-z]{2,4})?(?=\/|$)/;
/** Paths where a blocking popup would only get in the way (the same list the email-signup popup uses). */
const QUIET_PATHS = /^\/(checkout|login|register|verify-otp|forgot-password|reset-password|account|orders|order-status|cod-confirm|offline-catalog)(\/|$)/;

/** The page path without a language folder (`/ur/product/x` -> `/product/x`). */
export function bare(pathname: string, languages: string[] = []): string {
  const m = LANG_PREFIX.exec(pathname);
  if (!m) return pathname || '/';
  const code = m[0].slice(1).toLowerCase();
  // strip only a language folder the store serves, or a plain 2-letter code (a 3-letter page like /faq stays a page)
  const known = languages.some(l => l.toLowerCase() === code) || /^[a-z]{2}(-[a-z]{2,4})?$/.test(code);
  return known ? pathname.slice(m[0].length) || '/' : pathname || '/';
}

export function pageKind(path: string): 'home' | 'product' | 'collection' | 'cart' | 'blog' | 'other' {
  if (path === '/' || path === '') return 'home';
  if (/^\/product(s)?\//.test(path)) return 'product';
  if (/^\/(collections?|category)(\/|$)/.test(path)) return 'collection';
  if (/^\/cart(\/|$)/.test(path)) return 'cart';
  if (/^\/(blog|blogs)(\/|$)/.test(path)) return 'blog';
  return 'other';
}

/** `/collections/*` style match ( `*` = anything ). */
export function matchPath(pattern: string, path: string): boolean {
  const re = new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}/?$`, 'i');
  return re.test(path) || re.test(`${path}/`);
}

function zonedParts(now: Date, timeZone?: string | null): { day: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: timeZone || undefined, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const get = (t: string) => parts.find(p => p.type === t)?.value ?? '';
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')), minutes: Number(get('hour')) * 60 + Number(get('minute')) };
  } catch { return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() }; }
}

export function scheduleOk(s: CampaignRules['schedule'], now: Date, timeZone?: string | null): boolean {
  if (!s) return true;
  if (s.startAt && now.getTime() < Date.parse(s.startAt)) return false;
  if (s.endAt && now.getTime() > Date.parse(s.endAt)) return false;
  const z = zonedParts(now, timeZone);
  if (s.days && s.days.length && !s.days.includes(z.day)) return false;
  if (s.fromTime || s.toTime) {
    const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const from = s.fromTime ? toMin(s.fromTime) : 0;
    const to = s.toTime ? toMin(s.toTime) : 24 * 60;
    if (!(from <= to ? z.minutes >= from && z.minutes < to : z.minutes >= from || z.minutes < to)) return false; // an overnight window ends after midnight
  }
  return true;
}

export function pagesOk(c: PublicCampaign, ctx: RuleContext, languages: string[]): boolean {
  const r = c.rules;
  const path = bare(ctx.pathname, languages);
  if (r.excludePaths?.some(p => matchPath(p, path))) return false;
  const mode = r.pages ?? 'all';
  if (mode === 'custom') return !!r.pageList?.some(p => matchPath(p, path));
  // blocking kinds stay away from checkout / sign-in pages unless the seller listed that page by hand
  if (KIND_INFO[c.kind].slot === 'overlay' && c.kind !== 'age_gate' && QUIET_PATHS.test(path)) return false;
  if (mode === 'all') return true;
  return pageKind(path) === mode;
}

export function audienceOk(a: CampaignRules['audience'], ctx: RuleContext): boolean {
  if (!a) return true;
  if (a.devices === 'desktop' && ctx.isMobile) return false;
  if (a.devices === 'mobile' && !ctx.isMobile) return false;
  if (a.visitor === 'new' && ctx.visitor !== 'new') return false;
  if (a.visitor === 'returning' && ctx.visitor !== 'returning') return false;
  if (a.auth === 'guest' && ctx.loggedIn) return false;
  if (a.auth === 'logged_in' && !ctx.loggedIn) return false;
  if (a.cart === 'empty' && ctx.cartCount > 0) return false;
  if (a.cart === 'has_items' && ctx.cartCount === 0) return false;
  if (a.cartMinValue && ctx.cartValue < a.cartMinValue) return false;
  if (a.languages?.length && !a.languages.some(l => ctx.language.toLowerCase().startsWith(l.toLowerCase()))) return false;
  // `countries` is judged by the server (it only sends a country-targeted popup to visitors from those countries)
  return true;
}

/** Everything except the frequency memory and the trigger. */
export function eligible(c: PublicCampaign, ctx: RuleContext, languages: string[]): boolean {
  const r = c.rules;
  if (!scheduleOk(r.schedule, ctx.now, ctx.timeZone)) return false;
  if (!pagesOk(c, ctx, languages)) return false;
  if (!audienceOk(r.audience, ctx)) return false;
  if (r.minPageViews && ctx.pageViews < r.minPageViews) return false;
  return true;
}

// ── browser memory ─────────────────────────────────────────────────────────────
interface Memory { seen?: number; closed?: number; converted?: number; n?: number }
const memKey = (storeId: string, id: string) => `sx:cp:${storeId}:${id}`;
const sesKey = (storeId: string, id: string) => `sx:cps:${storeId}:${id}`;

export function readMemory(storeId: string, id: string): Memory {
  try { return JSON.parse(localStorage.getItem(memKey(storeId, id)) || '{}') as Memory; } catch { return {}; }
}
function writeMemory(storeId: string, id: string, m: Memory) { try { localStorage.setItem(memKey(storeId, id), JSON.stringify(m)); } catch { /* it may just show again */ } }
export function markSeen(storeId: string, id: string) {
  const m = readMemory(storeId, id);
  writeMemory(storeId, id, { ...m, seen: Date.now(), n: (m.n ?? 0) + 1 });
  try { sessionStorage.setItem(sesKey(storeId, id), '1'); } catch { /* ignore */ }
}
export function markClosed(storeId: string, id: string, forever = false) {
  const m = readMemory(storeId, id);
  writeMemory(storeId, id, { ...m, closed: Date.now(), ...(forever ? { converted: m.converted ?? Date.now() } : {}) });
}
export function markConverted(storeId: string, id: string) { writeMemory(storeId, id, { ...readMemory(storeId, id), converted: Date.now() }); }
export function seenThisSession(storeId: string, id: string): boolean { try { return sessionStorage.getItem(sesKey(storeId, id)) === '1'; } catch { return false; } }

const DAY = 86_400_000;
export function frequencyOk(kind: CampaignKind, f: CampaignRules['frequency'], mem: Memory, sessionSeen: boolean, now = Date.now()): boolean {
  // a gate must never lock the shopper out forever: "converted" there just means they confirmed, and the days rule below applies
  const mode = f?.mode ?? (kind === 'age_gate' ? 'days' : KIND_INFO[kind].slot === 'overlay' ? 'session' : 'always');
  if ((f?.afterConvert ?? 'never') === 'never' && mem.converted && kind !== 'age_gate') return false;
  switch (mode) {
    case 'always': return true;
    case 'once': return !mem.seen;
    case 'session': return !sessionSeen;
    case 'days': {
      const last = Math.max(mem.seen ?? 0, mem.closed ?? 0);
      return !last || now - last >= Math.max(1, f?.days ?? (kind === 'age_gate' ? 30 : 7)) * DAY;
    }
    default: return true;
  }
}

/** First visit in this browser = new; counts one visit per browser session. */
export function visitorKind(): { visitor: 'new' | 'returning'; pageViews: number } {
  let visits = 0;
  try {
    visits = Number(localStorage.getItem('sx:cp:visits')) || 0;
    if (!sessionStorage.getItem('sx:cp:visit-counted')) { visits += 1; localStorage.setItem('sx:cp:visits', String(visits)); sessionStorage.setItem('sx:cp:visit-counted', '1'); }
  } catch { visits = 1; }
  return { visitor: visits <= 1 ? 'new' : 'returning', pageViews: 0 };
}
export function bumpPageViews(): number {
  try { const n = (Number(sessionStorage.getItem('sx:cp:pv')) || 0) + 1; sessionStorage.setItem('sx:cp:pv', String(n)); return n; } catch { return 1; }
}

/**
 * Campaigns that target a saved customer segment: kept only for a signed-in customer who is in that segment.
 * `matched` = the segment ids the server said this customer is in, or null when it is not known (guest, lookup failed): then every
 * segment-targeted campaign is dropped (it is never shown to a person we cannot place in the segment).
 */
export function filterBySegments(list: PublicCampaign[], matched: string[] | null): PublicCampaign[] {
  return list.filter((c) => { const id = c.rules.audience?.segmentId; return !id || (!!matched && matched.includes(id)); });
}

/**
 * The small "teaser" tab left on the page after a visitor closes a popup that has it switched on (design.minimizable): the visitor can open the
 * popup again. Gone for good once they converted (signed up / copied the code). Banners, bars and gates never get one.
 */
export function teaserVisible(c: PublicCampaign, mem: { closed?: number; converted?: number }): boolean {
  if (!c.design.minimizable) return false;
  if (KIND_INFO[c.kind].slot === 'top' || c.kind === 'age_gate' || c.kind === 'floating_button' || c.kind === 'sticky_bar') return false;
  return !!mem.closed && !mem.converted;
}
