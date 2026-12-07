import { describe, expect, it } from 'vitest';
import { buildIcs, googleCalendarUrl } from './calendarLinks';

const event = { title: 'Haircut, with Sam; "VIP"', date: '2026-12-10', startTime: '14:30', endTime: '15:30', timeZone: 'Asia/Karachi', location: 'At the store', details: 'Line one\nLine two' };

describe('calendarLinks', () => {
  it('builds a Google link in the store time zone', () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.searchParams.get('dates')).toBe('20261210T143000/20261210T153000');
    expect(url.searchParams.get('ctz')).toBe('Asia/Karachi');
    expect(url.searchParams.get('text')).toBe(event.title);
  });

  it('builds an .ics with the zone and escaped text', () => {
    const ics = buildIcs(event, 'b1');
    expect(ics).toContain('DTSTART;TZID=Asia/Karachi:20261210T143000');
    expect(ics).toContain('DTEND;TZID=Asia/Karachi:20261210T153000');
    expect(ics).toContain('SUMMARY:Haircut\\, with Sam\\; "VIP"');
    expect(ics).toContain('DESCRIPTION:Line one\\nLine two');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });

  it('uses a floating time when the zone is unknown', () => {
    const ics = buildIcs({ ...event, timeZone: null }, 'b1');
    expect(ics).toContain('DTSTART:20261210T143000');
    expect(ics).not.toContain('TZID');
  });
});
