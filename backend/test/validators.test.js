'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { eventSchema, eventPatchSchema } = require('../src/validators/events');

const validEvent = {
  event_name: 'Diwali Mela',
  city: 'Varanasi',
  location: 'Assi Ghat',
  category_id: '11111111-2222-3333-4444-555555555555',
  start_date: '2026-11-08',
  end_date: '2026-11-10',
  description: 'A festival of lights with lamps, music and food stalls.',
  poster_url: 'https://example.com/poster.jpg',
  latitude: 25.28,
  longitude: 82.99,
};

test('eventSchema accepts a valid event', () => {
  assert.equal(eventSchema.safeParse(validEvent).success, true);
});

test('eventSchema rejects non-http(s) poster URLs', () => {
  for (const poster_url of ['ftp://example.com/p.jpg', 'javascript:alert(1)', 'not a url']) {
    assert.equal(eventSchema.safeParse({ ...validEvent, poster_url }).success, false, poster_url);
  }
  assert.equal(eventSchema.safeParse({ ...validEvent, poster_url: '' }).success, true);
});

test('eventSchema rejects end_date before start_date', () => {
  const result = eventSchema.safeParse({ ...validEvent, end_date: '2026-11-01' });
  assert.equal(result.success, false);
});

test('eventPatchSchema validates only the fields present', () => {
  assert.equal(eventPatchSchema.safeParse({ city: 'Ayodhya' }).success, true);
  assert.equal(eventPatchSchema.safeParse({}).success, true); // emptiness checked by controller
  assert.equal(eventPatchSchema.safeParse({ latitude: 999 }).success, false);
  assert.equal(eventPatchSchema.safeParse({ poster_url: 'ftp://x/y.jpg' }).success, false);
  assert.equal(eventPatchSchema.safeParse({ start_date: '08/11/2026' }).success, false);
  assert.equal(eventPatchSchema.safeParse({ event_name: 'ab' }).success, false);
  assert.equal(
    eventPatchSchema.safeParse({ start_date: '2026-11-10', end_date: '2026-11-08' }).success,
    false,
  );
  // Clearing nullable fields with empty strings stays allowed.
  assert.equal(eventPatchSchema.safeParse({ poster_url: '', latitude: '' }).success, true);
});
