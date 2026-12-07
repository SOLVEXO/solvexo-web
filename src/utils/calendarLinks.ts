/** "Add to calendar" for an appointment: a Google Calendar link and a downloadable .ics file (Apple, Outlook, any calendar app). */

export interface CalendarEvent {
  title: string;
  /** Calendar day in the STORE's time zone, YYYY-MM-DD. */
  date: string;
  /** Store-local clock times, HH:mm. */
  startTime: string;
  endTime: string;
  /** IANA name of the store's time zone, e.g. "Asia/Karachi". Without it the time is "floating" (the viewer's own zone). */
  timeZone?: string | null;
  location?: string;
  details?: string;
}

const stamp = (date: string, time: string) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

export function googleCalendarUrl(e: CalendarEvent): string {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${stamp(e.date, e.startTime)}/${stamp(e.date, e.endTime)}` });
  if (e.details) p.set('details', e.details);
  if (e.location) p.set('location', e.location);
  if (e.timeZone) p.set('ctz', e.timeZone);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

const BACKSLASH = String.fromCharCode(92);
/** RFC 5545 text escaping: backslash, semicolon, comma and line breaks. */
function icsText(v: string): string {
  return v
    .split(BACKSLASH).join(BACKSLASH + BACKSLASH)
    .split(';').join(BACKSLASH + ';')
    .split(',').join(BACKSLASH + ',')
    .split(/\r?\n/).join(BACKSLASH + 'n');
}

export function buildIcs(e: CalendarEvent, uid: string): string {
  const tz = e.timeZone ? `;TZID=${e.timeZone}` : '';
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Solvexo//Appointments//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${uid}@solvexo`, `DTSTAMP:${now}`,
    `DTSTART${tz}:${stamp(e.date, e.startTime)}`, `DTEND${tz}:${stamp(e.date, e.endTime)}`,
    `SUMMARY:${icsText(e.title)}`,
    ...(e.location ? [`LOCATION:${icsText(e.location)}`] : []),
    ...(e.details ? [`DESCRIPTION:${icsText(e.details)}`] : []),
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function downloadIcs(e: CalendarEvent, uid: string, fileName = 'appointment.ics'): void {
  const url = URL.createObjectURL(new Blob([buildIcs(e, uid)], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
