import type { DepartureManifest } from '@/api/services/bookings';

const cell = (v: unknown): string => {
  let s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`; // a spreadsheet must never run text a customer typed
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** One row per booking, then one row per extra traveller (with the details the customer entered for each person). */
export function manifestCsv(m: DepartureManifest): string {
  const peopleKeys = [...new Set(m.bookings.flatMap((b) => b.people.flatMap((p) => Object.keys(p))))].slice(0, 12);
  const head = ['Customer', 'Phone', 'Email', 'Travellers', 'Status', 'Price', 'Paid', 'Balance due', 'Note', ...peopleKeys.map((k) => `Traveller: ${k}`)];
  const lines = [head.map(cell).join(',')];
  for (const b of m.bookings) {
    const rows = b.people.length ? b.people : [{}];
    rows.forEach((p, i) => {
      const first = i === 0;
      lines.push([
        first ? b.customerName : '', first ? b.customerPhone : '', first ? b.customerEmail : '', first ? b.partySize : '', first ? b.status : '',
        first ? b.price : '', first ? b.amountPaid : '', first ? b.balanceDue : '', first ? b.note : '',
        ...peopleKeys.map((k) => (p as Record<string, string>)[k] ?? ''),
      ].map(cell).join(','));
    });
  }
  return lines.join('\r\n');
}
