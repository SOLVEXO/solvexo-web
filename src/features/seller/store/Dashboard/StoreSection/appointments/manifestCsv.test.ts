import { describe, expect, it } from 'vitest';
import { manifestCsv } from './manifestCsv';
import type { DepartureManifest } from '@/api/services/bookings';

const base = { _id: 'd', label: '', date: '2027-02-01', endDate: null, startTime: '08:00', capacity: 10, minSeats: 4, runDecision: 'pending' as const, guide: '', vehicle: '', status: 'open' };

describe('manifestCsv', () => {
  it('lists each traveller under their booking and keeps the group together', () => {
    const csv = manifestCsv({ departure: base, bookings: [{ _id: '1', customerName: 'Ali', customerPhone: '0300', customerEmail: 'a@x.com', partySize: 2, status: 'confirmed', price: 100, amountPaid: 50, balanceDue: 50, note: '', people: [{ Name: 'Ali', CNIC: '1' }, { Name: 'Sara', CNIC: '2' }], answers: {} }] } as unknown as DepartureManifest).split('\r\n');
    expect(lines(csv)).toBe(3);
    expect(csv[0]).toContain('Traveller: Name');
    expect(csv[1].startsWith('Ali,0300,a@x.com,2,confirmed,100,50,50,')).toBe(true);
    expect(csv[2].startsWith(',,,,,,,,')).toBe(true);
    expect(csv[2]).toContain('Sara');
  });
  it('defuses formulas and quotes commas', () => {
    const csv = manifestCsv({ departure: base, bookings: [{ _id: '1', customerName: '=HYPERLINK("x")', customerPhone: '', customerEmail: '', partySize: 1, status: 'confirmed', price: 0, amountPaid: 0, balanceDue: 0, note: 'a, b', people: [], answers: {} }] } as unknown as unknown as DepartureManifest);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"a, b"');
  });
});
function lines(a: string[]) { return a.length; }
