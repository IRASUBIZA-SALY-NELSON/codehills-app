/**
 * Event dates are stored as instants. Date-only events (allDay) are stored as
 * midnight in Kigali (UTC+2, no daylight saving) and sent to the app as
 * "YYYY-MM-DD" so they never shift a day in another time zone.
 */
const KIGALI_OFFSET_MS = 2 * 3600 * 1000;

/** "YYYY-MM-DD" for the Kigali calendar day of an instant. */
export function kigaliDay(date) {
  return new Date(new Date(date).getTime() + KIGALI_OFFSET_MS).toISOString().slice(0, 10);
}

/** Parses "YYYY-MM-DD" (Kigali day) or a full ISO date-time. */
export function parseEventInput(value) {
  if (!value) return { date: null, dateOnly: false };
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T00:00:00+02:00` : value);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid event date: ${value}`);
  return { date, dateOnly };
}

/** API value: Kigali day for all-day events, ISO date-time otherwise. */
export function eventDateOut(date, allDay) {
  if (!date) return null;
  return allDay ? kigaliDay(date) : new Date(date).toISOString();
}

const fmt = (date, opts) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Kigali', ...opts }).format(new Date(date));

/** Human label kept in `dateLabel` (older app versions display it as-is). */
export function makeDateLabel({ startsAt, endsAt, allDay, typicalMonth, recurrence }) {
  if (!startsAt) {
    if (recurrence) return recurrence;
    return typicalMonth ? `Date to be announced (usually ${typicalMonth})` : 'Date to be announced';
  }
  const day = { day: 'numeric', month: 'short', year: 'numeric' };
  const start = fmt(startsAt, day);
  let label = start;
  if (endsAt && kigaliDay(endsAt) !== kigaliDay(startsAt)) label = `${fmt(startsAt, { day: 'numeric', month: 'short' })} – ${fmt(endsAt, day)}`;
  if (!allDay) label += `, ${fmt(startsAt, { hour: '2-digit', minute: '2-digit', hour12: false })}`;
  return label;
}
