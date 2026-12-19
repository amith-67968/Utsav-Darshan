'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  escapeText,
  foldLine,
  formatDate,
  addDays,
  buildEventIcs,
  buildCalendarIcs,
} = require('../src/utils/ical');

const event = {
  id: '11111111-2222-3333-4444-555555555555',
  event_name: 'Diwali Mela, Day 1; Main Ground',
  city: 'Varanasi',
  location: 'Assi Ghat, Riverfront',
  start_date: '2026-11-08',
  end_date: '2026-11-10',
  description: 'Lamps and music.\nSecond line with \\ backslash',
  cultural_significance: 'Festival of lights',
  category: { name: 'Festival' },
};
const now = new Date('2026-12-19T12:00:00Z');

test('escapeText escapes commas, semicolons, backslashes, newlines', () => {
  assert.equal(escapeText('a,b;c\\d\ne\r\nf'), 'a\\,b\\;c\\\\d\\ne\\nf');
  assert.equal(escapeText(null), '');
  assert.equal(escapeText(undefined), '');
});

test('formatDate and addDays handle month/year boundaries', () => {
  assert.equal(formatDate('2026-11-08'), '20261108');
  assert.equal(formatDate('garbage'), null);
  assert.equal(addDays('2026-11-10', 1), '2026-11-11');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29'); // leap year
});

test('buildEventIcs produces an all-day VEVENT with exclusive DTEND', () => {
  const ics = buildEventIcs(event, { now });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.match(ics, /UID:11111111-2222-3333-4444-555555555555@utsav-darshan/);
  assert.match(ics, /DTSTAMP:20261219T120000Z/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261108/);
  assert.match(ics, /DTEND;VALUE=DATE:20261111/); // end_date + 1 day
  assert.match(ics, /SUMMARY:Diwali Mela\\, Day 1\\; Main Ground/);
  assert.match(ics, /LOCATION:Assi Ghat\\, Riverfront\\, Varanasi/);
  assert.match(ics, /CATEGORIES:Festival/);
  // No bare LF line endings anywhere.
  assert.equal(ics.replace(/\r\n/g, '').includes('\n'), false);
});

test('single-day event without end_date ends the next day', () => {
  const ics = buildEventIcs({ ...event, end_date: null }, { now });
  assert.match(ics, /DTSTART;VALUE=DATE:20261108/);
  assert.match(ics, /DTEND;VALUE=DATE:20261109/);
});

test('foldLine keeps every physical line within 75 octets', () => {
  const long = `DESCRIPTION:${'उत्सव '.repeat(60)}end`;
  const folded = foldLine(long);
  for (const line of folded.split('\r\n')) {
    assert.ok(Buffer.byteLength(line, 'utf8') <= 75, `line too long: ${line}`);
  }
  // Unfolding (removing CRLF + single space) restores the original.
  assert.equal(folded.replace(/\r\n /g, ''), long);
  assert.equal(foldLine('SHORT:line'), 'SHORT:line');
});

test('buildCalendarIcs includes every event', () => {
  const ics = buildCalendarIcs([event, { ...event, id: 'other-id', event_name: 'Holi' }], {
    now,
  });
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.match(ics, /SUMMARY:Holi/);
  assert.match(ics, /X-WR-CALNAME:Utsav Darshan/);
});
