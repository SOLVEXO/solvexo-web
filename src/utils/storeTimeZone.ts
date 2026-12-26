// Mirror of solvexo-api/src/common/store-timezone.util.ts (SINGLE_ZONE_COUNTRIES): keep the two lists equal.
// Only countries with exactly one zone are listed; any other country runs on UTC until the seller picks a zone.
const SINGLE_ZONE_COUNTRIES: Record<string, string> = {
  PK: 'Asia/Karachi', IN: 'Asia/Kolkata', BD: 'Asia/Dhaka', LK: 'Asia/Colombo', NP: 'Asia/Kathmandu', AF: 'Asia/Kabul',
  AE: 'Asia/Dubai', SA: 'Asia/Riyadh', QA: 'Asia/Qatar', KW: 'Asia/Kuwait', BH: 'Asia/Bahrain', OM: 'Asia/Muscat',
  TR: 'Europe/Istanbul', EG: 'Africa/Cairo', JO: 'Asia/Amman', MY: 'Asia/Kuala_Lumpur', SG: 'Asia/Singapore',
  CN: 'Asia/Shanghai', JP: 'Asia/Tokyo', KR: 'Asia/Seoul', HK: 'Asia/Hong_Kong', TH: 'Asia/Bangkok', PH: 'Asia/Manila',
  GB: 'Europe/London', IE: 'Europe/Dublin', FR: 'Europe/Paris', DE: 'Europe/Berlin', IT: 'Europe/Rome', ES: 'Europe/Madrid',
  NL: 'Europe/Amsterdam', BE: 'Europe/Brussels', CH: 'Europe/Zurich', AT: 'Europe/Vienna', SE: 'Europe/Stockholm',
  NO: 'Europe/Oslo', DK: 'Europe/Copenhagen', FI: 'Europe/Helsinki', PL: 'Europe/Warsaw', NG: 'Africa/Lagos',
  KE: 'Africa/Nairobi', ZA: 'Africa/Johannesburg', NZ: 'Pacific/Auckland',
};

/** The zone a store's own dates are shown in: its setting, else its country's only zone, else UTC (same rule as the API). */
export function resolveStoreZone(timezone: string | null | undefined, country: string | null | undefined): string {
  if (timezone) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }); return timezone; } catch { /* unknown zone: fall through */ }
  }
  return SINGLE_ZONE_COUNTRIES[String(country ?? '').trim().toUpperCase()] ?? 'UTC';
}

// Set while the seller workspace is open (StoreWorkspaceProvider). Unset everywhere else, so dates stay in the browser's zone.
let dashboardZone: string | undefined;
export function setDashboardTimeZone(zone: string | undefined) { dashboardZone = zone; }

/** Format options for a date that came from the server, as the store sees it. A value at exactly UTC midnight was
 *  picked in a date field and stays that calendar day in every zone. Options that already name a zone win. */
export function inStoreZone(value: Date | string | number, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions | undefined {
  if (!dashboardZone) return options;
  const time = new Date(value).getTime();
  return { timeZone: time % 86_400_000 === 0 ? 'UTC' : dashboardZone, ...options };
}

const two = (n: number) => String(n).padStart(2, '0');

/** Minutes the zone is ahead of UTC at that instant. */
function zoneOffsetMs(at: number, zone: string): number {
  const p: Record<string, number> = {};
  for (const x of new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(at)) p[x.type] = Number(x.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at / 1000) * 1000;
}

/** A saved moment as the value of a date-time input ("YYYY-MM-DDTHH:mm"), on the store's clock (the browser's outside a workspace). */
export function toStoreInput(iso: string | number | Date | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  if (dashboardZone) return new Date(d.getTime() + zoneOffsetMs(d.getTime(), dashboardZone)).toISOString().slice(0, 16);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** The other way: what was typed on the store's clock, as an ISO instant. Empty or unreadable gives ''. */
export function fromStoreInput(value: string | null | undefined): string {
  if (!value) return '';
  if (!dashboardZone) { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); }
  const wall = new Date(`${value.slice(0, 16)}:00Z`).getTime();
  if (Number.isNaN(wall)) return '';
  // twice: the first guess can land on the other side of a daylight-saving change
  let at = wall - zoneOffsetMs(wall, dashboardZone);
  at = wall - zoneOffsetMs(at, dashboardZone);
  return new Date(at).toISOString();
}

/** Text of the "Automatic" choice: names the zone reports will really run in for this country. */
export function automaticTimeZoneLabel(country: string | null | undefined): string {
  const code = String(country ?? '').trim().toUpperCase();
  if (!code) return 'Automatic: UTC (choose your store country or a time zone)';
  const zone = SINGLE_ZONE_COUNTRIES[code];
  return zone ? `Automatic: ${zone.replace(/_/g, ' ')}` : 'Automatic: UTC (your country has several time zones, choose yours)';
}
