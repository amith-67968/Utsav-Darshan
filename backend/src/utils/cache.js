'use strict';

/**
 * Tiny in-memory TTL cache for public, non-personalized GET responses
 * (cities, categories, public stats). Never use for auth/admin data.
 * Per-process only: each server instance has its own copy.
 */
function createCache({ ttlMs = 30_000, maxEntries = 100, now = Date.now } = {}) {
  const entries = new Map(); // key -> { value, expiresAt }

  function get(key) {
    const entry = entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now()) {
      entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  function set(key, value, ttl = ttlMs) {
    if (entries.has(key)) entries.delete(key); // refresh insertion order
    entries.set(key, { value, expiresAt: now() + ttl });
    while (entries.size > maxEntries) {
      entries.delete(entries.keys().next().value); // evict oldest
    }
  }

  return {
    get,
    set,
    has: (key) => get(key) !== undefined,
    delete: (key) => entries.delete(key),
    clear: () => entries.clear(),
    get size() {
      return entries.size;
    },
  };
}

// Shared instance for public endpoints; admin mutations clear it.
const publicCache = createCache({ ttlMs: 30_000, maxEntries: 100 });

module.exports = { createCache, publicCache };
