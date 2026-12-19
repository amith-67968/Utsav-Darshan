'use strict';

const { HttpError } = require('./http');

// Pure helpers for validating public list/upcoming query parameters.
// No Supabase imports here so these stay unit-testable offline.

const SORTS = {
  date_asc: { column: 'start_date', ascending: true },
  date_desc: { column: 'start_date', ascending: false },
  name_asc: { column: 'event_name', ascending: true },
  recently_added: { column: 'created_at', ascending: false },
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True only for a real calendar date in YYYY-MM-DD form. */
function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Escape LIKE/ILIKE wildcards so user input matches literally. */
function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Sanitize a free-text term for use inside a PostgREST `.or()` filter:
 * characters that break the or() grammar (parentheses, commas, quotes)
 * become spaces, then LIKE wildcards are escaped.
 */
function sanitizeSearchTerm(value) {
  return escapeLike(String(value).slice(0, 100).replace(/[(),"]/g, ' ').trim());
}

/** Today's date (YYYY-MM-DD) in India, where the listed events take place. */
function todayString(now = new Date()) {
  try {
    // en-CA formats as YYYY-MM-DD.
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

/** Add n days to a YYYY-MM-DD date string, returning YYYY-MM-DD. */
function addDays(dateString, n) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + n));
  return date.toISOString().slice(0, 10);
}

function parseDateParam(query, name) {
  const value = query[name];
  if (value === undefined || value === '') return undefined;
  if (!isValidDateString(value)) {
    throw new HttpError(400, `Invalid "${name}" date: expected a real date as YYYY-MM-DD`);
  }
  return value;
}

function clampInt(value, fallback, min, max) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function strictInt(query, name, fallback, min, max) {
  const value = query[name];
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new HttpError(400, `Invalid "${name}": expected an integer between ${min} and ${max}`);
  }
  return parsed;
}

/**
 * Validate GET /api/events query params.
 * Invalid dates or sort values are a 400 (the frontend sends valid values);
 * limit/page keep the historical clamping behaviour.
 */
function parseListParams(query = {}) {
  const sort = query.sort === undefined || query.sort === '' ? 'date_asc' : String(query.sort);
  if (!Object.prototype.hasOwnProperty.call(SORTS, sort)) {
    throw new HttpError(
      400,
      `Invalid "sort": expected one of ${Object.keys(SORTS).join(', ')}`,
    );
  }
  return {
    city: query.city ? String(query.city).slice(0, 100) : undefined,
    q: query.q ? String(query.q).slice(0, 100) : undefined,
    category: query.category ? String(query.category).slice(0, 80) : undefined,
    from: parseDateParam(query, 'from'),
    to: parseDateParam(query, 'to'),
    overlapFrom: parseDateParam(query, 'overlapFrom'),
    overlapTo: parseDateParam(query, 'overlapTo'),
    sort,
    limit: clampInt(query.limit, 24, 1, 200),
    page: Math.max(parseInt(query.page, 10) || 1, 1),
  };
}

/** Validate GET /api/events/upcoming query params (strict ranges). */
function parseUpcomingParams(query = {}) {
  return {
    days: strictInt(query, 'days', 7, 1, 60),
    limit: strictInt(query, 'limit', 12, 1, 50),
  };
}

/** Validate GET /api/calendar.ics query params. */
function parseFeedParams(query = {}) {
  return { limit: strictInt(query, 'limit', 100, 1, 500) };
}

module.exports = {
  SORTS,
  isValidDateString,
  escapeLike,
  sanitizeSearchTerm,
  todayString,
  addDays,
  parseListParams,
  parseUpcomingParams,
  parseFeedParams,
};
