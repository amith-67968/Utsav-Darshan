'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  isValidDateString,
  escapeLike,
  sanitizeSearchTerm,
  todayString,
  addDays,
  parseListParams,
  parseUpcomingParams,
  parseFeedParams,
} = require('../src/utils/query');

test('isValidDateString accepts real dates only', () => {
  assert.equal(isValidDateString('2026-11-08'), true);
  assert.equal(isValidDateString('2028-02-29'), true);
  assert.equal(isValidDateString('2026-02-29'), false); // not a leap year
  assert.equal(isValidDateString('2026-13-01'), false);
  assert.equal(isValidDateString('08-11-2026'), false);
  assert.equal(isValidDateString('2026-11-8'), false);
  assert.equal(isValidDateString(20261108), false);
});

test('escapeLike escapes LIKE wildcards', () => {
  assert.equal(escapeLike('100%_sure\\'), '100\\%\\_sure\\\\');
  assert.equal(escapeLike('Varanasi'), 'Varanasi');
});

test('sanitizeSearchTerm strips or() grammar breakers and escapes wildcards', () => {
  assert.equal(sanitizeSearchTerm('mela,(main)'), 'mela  main');
  assert.equal(sanitizeSearchTerm('100%'), '100\\%');
  assert.equal(sanitizeSearchTerm('a_b'), 'a\\_b');
});

test('todayString uses the Asia/Kolkata calendar date', () => {
  // 20:00 UTC is already 01:30 next day in India.
  assert.equal(todayString(new Date('2026-01-01T20:00:00Z')), '2026-01-02');
  assert.equal(todayString(new Date('2026-01-01T10:00:00Z')), '2026-01-01');
  assert.equal(addDays('2026-01-01', 7), '2026-01-08');
});

test('parseListParams applies defaults and clamps pagination', () => {
  const params = parseListParams({});
  assert.equal(params.sort, 'date_asc');
  assert.equal(params.limit, 24);
  assert.equal(params.page, 1);
  assert.equal(parseListParams({ limit: '9999' }).limit, 200);
  assert.equal(parseListParams({ limit: '0' }).limit, 1);
  assert.equal(parseListParams({ page: '-3' }).page, 1);
});

test('parseListParams accepts every allowlisted sort', () => {
  for (const sort of ['date_asc', 'date_desc', 'name_asc', 'recently_added']) {
    assert.equal(parseListParams({ sort }).sort, sort);
  }
});

test('parseListParams rejects invalid sort and dates with 400', () => {
  assert.throws(() => parseListParams({ sort: 'price' }), (e) => e.status === 400);
  assert.throws(() => parseListParams({ from: 'next week' }), (e) => e.status === 400);
  assert.throws(() => parseListParams({ overlapTo: '2026-02-30' }), (e) => e.status === 400);
  const ok = parseListParams({ from: '2026-11-01', overlapTo: '2026-11-30' });
  assert.equal(ok.from, '2026-11-01');
  assert.equal(ok.overlapTo, '2026-11-30');
});

test('parseUpcomingParams validates ranges strictly', () => {
  assert.deepEqual(parseUpcomingParams({}), { days: 7, limit: 12 });
  assert.deepEqual(parseUpcomingParams({ days: '30', limit: '50' }), { days: 30, limit: 50 });
  assert.throws(() => parseUpcomingParams({ days: '0' }), (e) => e.status === 400);
  assert.throws(() => parseUpcomingParams({ days: '61' }), (e) => e.status === 400);
  assert.throws(() => parseUpcomingParams({ limit: 'abc' }), (e) => e.status === 400);
  assert.throws(() => parseUpcomingParams({ limit: '51' }), (e) => e.status === 400);
});

test('parseFeedParams defaults and bounds the limit', () => {
  assert.deepEqual(parseFeedParams({}), { limit: 100 });
  assert.throws(() => parseFeedParams({ limit: '501' }), (e) => e.status === 400);
});
