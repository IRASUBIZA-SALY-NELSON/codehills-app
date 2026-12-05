import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEventDateLabel, googleCalendarUrl, monthLabel, dateBadge } from '../eventDates.ts';

test('labels: single day, timed, ranges and undated', () => {
  assert.equal(formatEventDateLabel({ startsAt: '2027-07-01', endsAt: '2027-07-01' }), 'Thu 1 Jul 2027');
  assert.equal(formatEventDateLabel({ startsAt: '2026-12-20T18:00:00+02:00' }), 'Sun 20 Dec 2026, 18:00');
  assert.equal(formatEventDateLabel({ startsAt: '2027-02-19', endsAt: '2027-02-28' }), '19 – 28 Feb 2027');
  assert.equal(formatEventDateLabel({ startsAt: '2027-04-07', endsAt: '2027-07-04' }), '7 Apr – 4 Jul 2027');
  assert.equal(formatEventDateLabel({ startsAt: '2026-12-30', endsAt: '2027-01-02' }), '30 Dec 2026 – 2 Jan 2027');
  assert.equal(formatEventDateLabel({ startsAt: null, typicalMonth: 'September' }), 'Date to be announced (usually September)');
  assert.equal(formatEventDateLabel({ startsAt: null, recurrence: 'First and third Sunday of each month' }), 'First and third Sunday of each month');
});

test('a late-evening UTC time shows on the Kigali day', () => {
  assert.equal(formatEventDateLabel({ startsAt: '2027-01-31T23:30:00Z' }), 'Mon 1 Feb 2027, 01:30');
});

test('calendar link: all-day end is exclusive; timed events use UTC', () => {
  const allDay = new URL(googleCalendarUrl({ title: 'Heroes’ Day', startsAt: '2027-02-01', endsAt: '2027-02-01', location: 'Nationwide', summary: 'x' }));
  assert.equal(allDay.searchParams.get('dates'), '20270201/20270202');
  const timed = new URL(googleCalendarUrl({ title: 'Carols', startsAt: '2026-12-20T18:00:00+02:00', location: 'Kigali', summary: 'x' }));
  assert.equal(timed.searchParams.get('dates'), '20261220T160000Z/20261220T180000Z');
  assert.equal(googleCalendarUrl({ title: 'TBA', startsAt: null, location: '', summary: '' }), null);
});

test('month label and date badge', () => {
  assert.equal(monthLabel('2027-02'), 'February 2027');
  assert.deepEqual(dateBadge('2026-12-25'), { day: '25', month: 'DEC' });
  assert.equal(dateBadge(null), null);
});
