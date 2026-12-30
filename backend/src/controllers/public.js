'use strict';

const { HttpError, asyncHandler } = require('../utils/http');
const { listCities, listCategories, publicStats } = require('../services/events');
const { publicCache } = require('../utils/cache');

// Public, non-personalized responses only. Cached in memory for 30s
// (see utils/cache); admin mutations clear the cache. Auth/admin
// responses are never cached here.
async function cached(key, loader) {
  const hit = publicCache.get(key);
  if (hit !== undefined) return hit;
  const data = await loader();
  publicCache.set(key, data);
  return data;
}

const stats = asyncHandler(async (req, res) => {
  const data = await cached('stats:public', publicStats);
  res.json({ data });
});

const cities = asyncHandler(async (req, res) => {
  try {
    const data = await cached('cities', listCities);
    res.json({ data });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('[Supabase] cities query failed', { code: error.code || null, message: error.message || 'Unknown database error' });
    throw new HttpError(500, 'Unable to load cities');
  }
});

const categories = asyncHandler(async (req, res) => {
  const activeOnly = req.query.active === 'true';
  try {
    const data = await cached(`categories:${activeOnly ? 'active' : 'all'}`, () =>
      listCategories({ activeOnly }),
    );
    res.json({ data });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('[Supabase] categories query failed', { code: error.code || null, message: error.message || 'Unknown database error' });
    throw new HttpError(500, 'Unable to load categories');
  }
});

module.exports = { stats, cities, categories };
