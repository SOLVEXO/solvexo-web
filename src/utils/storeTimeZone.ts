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

/** Text of the "Automatic" choice: names the zone reports will really run in for this country. */
export function automaticTimeZoneLabel(country: string | null | undefined): string {
  const code = String(country ?? '').trim().toUpperCase();
  if (!code) return 'Automatic: UTC (choose your store country or a time zone)';
  const zone = SINGLE_ZONE_COUNTRIES[code];
  return zone ? `Automatic: ${zone.replace(/_/g, ' ')}` : 'Automatic: UTC (your country has several time zones, choose yours)';
}
