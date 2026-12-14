/** Calendar files for events and webinars. No dependency: an .ics file is plain text. */

type CalendarItem = {
  uid?: string;
  title: string;
  /** Stored values look like "2026-12-19 14:00:00" and are UTC. */
  startsAt?: string | null;
  endsAt?: string | null;
  durationMin?: number | null;
  location?: string | null;
  description?: string | null;
  url?: string | null;
};

/** Stored timestamps have no timezone marker; the API writes them in UTC. */
export function parseStoredTime(value?: string | null): Date | null {
  if (!value) return null;
  const text = String(value).trim();
  const iso = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(text) ? `${text.replace(' ', 'T')}Z` : text;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

const stamp = (date: Date) =>
  `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}T` +
  `${String(date.getUTCHours()).padStart(2, '0')}${String(date.getUTCMinutes()).padStart(2, '0')}00Z`;

const escape = (value = '') =>
  String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

const slug = (value: string) => String(value || 'risylab-event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'risylab-event';

/** Builds the .ics text. Returns null when the start time is missing. */
export function buildIcs(item: CalendarItem): { name: string; body: string } | null {
  const start = parseStoredTime(item.startsAt);
  if (!start) return null;
  const end = parseStoredTime(item.endsAt) || new Date(start.getTime() + Math.max(15, Number(item.durationMin) || 60) * 60_000);
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'PRODID:-//RisyLab//Events//EN',
    'BEGIN:VEVENT',
    `UID:${escape(item.uid || slug(item.title))}-${start.getTime()}@risylab.org`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(item.title)}`,
    item.location ? `LOCATION:${escape(item.location)}` : '',
    `DESCRIPTION:${escape([item.description, item.url].filter(Boolean).join('\n\n'))}`,
    item.url ? `URL:${item.url}` : '',
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
  return { name: `${slug(item.title)}.ics`, body };
}

/** Downloads the calendar file; opens Google Calendar, Apple Calendar or Outlook. */
export function downloadIcs(item: CalendarItem): boolean {
  const file = buildIcs(item);
  if (!file) return false;
  const url = URL.createObjectURL(new Blob([file.body], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Google Calendar link, for people who prefer the browser. */
export function googleCalendarUrl(item: CalendarItem): string | null {
  const start = parseStoredTime(item.startsAt);
  if (!start) return null;
  const end = parseStoredTime(item.endsAt) || new Date(start.getTime() + Math.max(15, Number(item.durationMin) || 60) * 60_000);
  const dates = `${stamp(start).replace('Z', '')}/${stamp(end).replace('Z', '')}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: item.title,
    dates,
    details: [item.description, item.url].filter(Boolean).join('\n\n'),
    location: item.location || '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
