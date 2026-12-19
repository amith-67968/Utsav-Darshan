'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createCache } = require('../src/utils/cache');

test('cache returns values until TTL expiry', () => {
  let clock = 1_000;
  const cache = createCache({ ttlMs: 30_000, now: () => clock });
  cache.set('cities', ['Varanasi']);
  assert.deepEqual(cache.get('cities'), ['Varanasi']);
  clock += 29_999;
  assert.deepEqual(cache.get('cities'), ['Varanasi']);
  clock += 2; // past expiry
  assert.equal(cache.get('cities'), undefined);
  assert.equal(cache.size, 0); // expired entry evicted on read
});

test('cache supports per-entry TTL, delete, and clear', () => {
  let clock = 0;
  const cache = createCache({ ttlMs: 1_000, now: () => clock });
  cache.set('short', 1, 100);
  cache.set('long', 2);
  clock = 500;
  assert.equal(cache.get('short'), undefined);
  assert.equal(cache.get('long'), 2);
  cache.delete('long');
  assert.equal(cache.get('long'), undefined);
  cache.set('a', 1);
  cache.clear();
  assert.equal(cache.size, 0);
});

test('cache evicts oldest entries beyond maxEntries', () => {
  const cache = createCache({ ttlMs: 60_000, maxEntries: 2 });
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('a', 10); // refresh: a is now newest
  cache.set('c', 3); // evicts b
  assert.equal(cache.get('a'), 10);
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('c'), 3);
});
