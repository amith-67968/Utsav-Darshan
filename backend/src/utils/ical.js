'use strict';

/**
 * Minimal RFC 5545 iCalendar builder for all-day events.
 * Pure functions only (no Supabase/config imports) so it is unit-testable.
 */

const CRLF = '\r\n';

/** Escape a TEXT value: backslash, semicolon, comma, and newlines. */
function escapeText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * Fold a content line so no physical line exceeds 75 octets (RFC 5545
 * section 3.1). Continuation lines start with a single space, which counts
 * toward the 75. Folding is UTF-8 aware and never splits a character.
 */
function foldLine(line) {
  if (Buffer.byteLength(line, 'utf8') <= 75) return line;
  const chunks = [];
  let current = '';
  let currentBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const chBytes = Buffer.byteLength(ch, 'utf8');
    if (currentBytes + chBytes > limit) {
      chunks.push(current);
      current = ' ';
      currentBytes = 1;
      limit = 75;
    }
    current += ch;
    currentBytes += chBytes;
  }
  chunks.push(current);
  return chunks.join(CRLF);
}

/** 'YYYY-MM-DD' -> 'YYYYMMDD' (DATE value). Returns null if malformed. */
function formatDate(dateString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateString || ''));
  return match ? `${match[1]}${match[2]}${match[3]}` : null;
}

/** Add n days to a YYYY-MM-DD string, returning YYYY-MM-DD. */
function addDays(dateString, n) {
  const [year, month, day] = String(dateString).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + n)).toISOString().slice(0, 10);
}

/** Date -> UTC timestamp 'YYYYMMDDTHHMMSSZ' for DTSTAMP. */
function formatTimestamp(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function eventLines(event, now) {
  const start = String(event.start_date).slice(0, 10);
  const end = String(event.end_date || event.start_date).slice(0, 10);
  const description = [event.description, event.cultural_significance]
    .filter((part) => part && String(part).trim())
    .join('\n\n');
  const location = [event.location, event.city]
    .filter((part) => part && String(part).trim())
    .join(', ');

  const lines = [
    'BEGIN:VEVENT',
    `UID:${event.id}@utsav-darshan`,
    `DTSTAMP:${formatTimestamp(now)}`,
    `DTSTART;VALUE=DATE:${formatDate(start)}`,
    // DTEND is exclusive for all-day events: the day after the last day.
    `DTEND;VALUE=DATE:${formatDate(addDays(end, 1))}`,
    `SUMMARY:${escapeText(event.event_name)}`,
  ];
  if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
  if (location) lines.push(`LOCATION:${escapeText(location)}`);
  if (event.category && event.category.name) {
    lines.push(`CATEGORIES:${escapeText(event.category.name)}`);
  }
  lines.push('END:VEVENT');
  return lines;
}

/** Build a VCALENDAR document containing the given events. */
function buildCalendarIcs(events, { now = new Date(), name = 'Utsav Darshan' } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Utsav Darshan//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
  ];
  for (const event of events) lines.push(...eventLines(event, now));
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join(CRLF) + CRLF;
}

/** Build a single-event .ics document. */
function buildEventIcs(event, options = {}) {
  return buildCalendarIcs([event], options);
}

module.exports = {
  escapeText,
  foldLine,
  formatDate,
  addDays,
  formatTimestamp,
  buildEventIcs,
  buildCalendarIcs,
};
