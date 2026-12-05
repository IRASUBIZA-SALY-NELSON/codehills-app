/**
 * Event date formatting and calendar links. Rwanda is UTC+2 all year (no
 * daylight saving), so Kigali times are computed with a fixed offset rather
 * than relying on Intl time-zone support in the JS engine.
 */

/** Same rule as listFilters.parseEventDate (kept here so this file has no imports). */
function parseEventDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00+02:00` : value;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

const OFFSET_MS = 2 * 3600 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const isDateOnly = (v?: string | null) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Kigali wall-clock parts of an instant. */
function kigali(d: Date) {
  const k = new Date(d.getTime() + OFFSET_MS);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth(), day: k.getUTCDate(), wd: k.getUTCDay(), h: k.getUTCHours(), min: k.getUTCMinutes() };
}

interface Datable {
  startsAt?: string | null;
  endsAt?: string | null;
  typicalMonth?: string | null;
  recurrence?: string | null;
}

/** e.g. "Sat 20 Dec 2026, 18:00", "19 – 28 Feb 2027", "Date to be announced (usually September)". */
export function formatEventDateLabel(e: Datable): string {
  const start = parseEventDate(e.startsAt);
  if (!start) {
    if (e.recurrence) return e.recurrence;
    return e.typicalMonth ? `Date to be announced (usually ${e.typicalMonth})` : 'Date to be announced';
  }
  const s = kigali(start);
  const end = parseEventDate(e.endsAt);
  const en = end ? kigali(end) : null;
  const time = isDateOnly(e.startsAt) ? '' : `, ${String(s.h).padStart(2, '0')}:${String(s.min).padStart(2, '0')}`;

  if (en && (en.y !== s.y || en.m !== s.m || en.day !== s.day)) {
    if (en.y !== s.y) return `${s.day} ${MONTHS[s.m]} ${s.y} – ${en.day} ${MONTHS[en.m]} ${en.y}`;
    if (en.m !== s.m) return `${s.day} ${MONTHS[s.m]} – ${en.day} ${MONTHS[en.m]} ${en.y}`;
    return `${s.day} – ${en.day} ${MONTHS[s.m]} ${s.y}`;
  }
  return `${WEEKDAYS[s.wd]} ${s.day} ${MONTHS[s.m]} ${s.y}${time}`;
}

/** "December 2026" for a "YYYY-MM" key. */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]} ${y}`;
}

/** Day and short month for a date badge, e.g. { day: '20', month: 'DEC' }. */
export function dateBadge(startsAt?: string | null): { day: string; month: string } | null {
  const d = parseEventDate(startsAt);
  if (!d) return null;
  const k = kigali(d);
  return { day: String(k.day), month: MONTHS[k.m].toUpperCase() };
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => { const k = kigali(d); return `${k.y}${pad(k.m + 1)}${pad(k.day)}`; };
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

interface CalendarEvent extends Datable {
  title: string;
  location: string;
  summary: string;
  officialUrl?: string | null;
}

/**
 * Google Calendar "add event" link. Opens the Calendar app on Android (or the
 * browser elsewhere) with the event filled in, so no calendar permission is needed.
 * Returns null for events without a date.
 */
export function googleCalendarUrl(e: CalendarEvent): string | null {
  const start = parseEventDate(e.startsAt);
  if (!start) return null;
  const end = parseEventDate(e.endsAt);
  let dates: string;
  if (isDateOnly(e.startsAt)) {
    // All-day: the end date is exclusive, so add one day.
    const last = end ?? start;
    dates = `${ymd(start)}/${ymd(new Date(last.getTime() + 24 * 3600 * 1000))}`;
  } else {
    dates = `${utcStamp(start)}/${utcStamp(end ?? new Date(start.getTime() + 2 * 3600 * 1000))}`;
  }
  const details = [e.summary, e.officialUrl ? `More: ${e.officialUrl}` : ''].filter(Boolean).join('\n\n');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates, details, location: e.location, ctz: 'Africa/Kigali' });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
