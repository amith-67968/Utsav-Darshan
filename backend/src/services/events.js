'use strict';

const { supabase } = require('../config/supabase');
const { HttpError } = require('../utils/http');
const { SORTS, escapeLike, sanitizeSearchTerm, todayString, addDays } = require('../utils/query');

// Every events column the public API exposes (all except created_by),
// listed explicitly instead of `*` so the payload stays stable.
const PUBLIC_COLUMNS = [
  'id',
  'event_name',
  'city',
  'location',
  'category_id',
  'start_date',
  'end_date',
  'description',
  'cultural_significance',
  'poster_url',
  'latitude',
  'longitude',
  'status',
  'created_at',
  'updated_at',
].join(',');

function requireSupabase() {
  if (!supabase) throw new HttpError(503, 'Database is not configured');
  return supabase;
}

function publicQuery({ count = false } = {}) {
  const options = count ? { count: 'exact' } : undefined;
  return requireSupabase()
    .from('events')
    .select(`${PUBLIC_COLUMNS}, category:event_categories!inner(id,name,slug)`, options);
}

/**
 * List approved events. `params` must come from parseListParams()
 * (utils/query) so dates/sort are already validated.
 */
async function listPublic(params) {
  const sort = SORTS[params.sort] || SORTS.date_asc;
  let q = publicQuery({ count: true })
    .eq('status', 'approved')
    .order(sort.column, { ascending: sort.ascending })
    .order('id', { ascending: true }); // stable tie-breaker for pagination

  if (params.city) q = q.ilike('city', `%${escapeLike(params.city)}%`);
  if (params.q) {
    const term = sanitizeSearchTerm(params.q);
    if (term) {
      q = q.or(
        `event_name.ilike.%${term}%,city.ilike.%${term}%,` +
          `location.ilike.%${term}%,description.ilike.%${term}%`,
      );
    }
  }
  if (params.category) q = q.eq('category.name', params.category);
  if (params.overlapFrom) q = q.gte('end_date', params.overlapFrom);
  if (params.overlapTo) q = q.lte('start_date', params.overlapTo);
  if (params.from) q = q.gte('start_date', params.from);
  if (params.to) q = q.lte('start_date', params.to);

  return q.range((params.page - 1) * params.limit, params.page * params.limit - 1);
}

/**
 * Approved events starting in the next `days` days, today included:
 * start_date in [today, today + days). Ordered by start date.
 */
async function listUpcoming({ days, limit }) {
  const today = todayString();
  return publicQuery()
    .eq('status', 'approved')
    .gte('start_date', today)
    .lt('start_date', addDays(today, days))
    .order('start_date', { ascending: true })
    .order('event_name', { ascending: true })
    .limit(limit);
}

/**
 * Upcoming approved events for the calendar feed. Includes events that
 * already started but have not ended yet (end_date >= today).
 */
async function listCalendarFeed({ limit }) {
  return publicQuery()
    .eq('status', 'approved')
    .gte('end_date', todayString())
    .order('start_date', { ascending: true })
    .limit(limit);
}

async function getApprovedById(id) {
  return requireSupabase()
    .from('events')
    .select(`${PUBLIC_COLUMNS}, category:event_categories(id,name,slug)`)
    .eq('id', id)
    .eq('status', 'approved')
    .maybeSingle();
}

async function listCities() {
  const { data, error } = await requireSupabase()
    .from('events')
    .select('city')
    .eq('status', 'approved')
    .order('city')
    .limit(1000);
  if (error) throw error;
  return [...new Set((data || []).map((event) => event.city))];
}

async function listCategories({ activeOnly = false } = {}) {
  const db = requireSupabase();
  let query = db.from('event_categories').select('id,name,slug').order('name');
  if (activeOnly) {
    const { data: events, error: eventsError } = await db
      .from('events')
      .select('category_id')
      .eq('status', 'approved');
    if (eventsError) throw eventsError;
    const ids = [...new Set((events || []).map((event) => event.category_id))];
    if (!ids.length) return [];
    query = query.in('id', ids);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/** Aggregate counts for the public stats endpoint. */
async function publicStats() {
  const db = requireSupabase();
  const today = todayString();
  const [events, categories, cities, upcoming] = await Promise.all([
    db.from('events').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    db.from('event_categories').select('id', { count: 'exact', head: true }),
    // Distinct cities via the same capped fetch as GET /api/cities.
    db.from('events').select('city').eq('status', 'approved').order('city').limit(1000),
    db
      .from('events')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'approved')
      .gte('start_date', today)
      .lt('start_date', addDays(today, 7)),
  ]);
  if (events.error || categories.error || cities.error || upcoming.error) {
    throw new HttpError(500, 'Unable to load public statistics');
  }
  return {
    totalEvents: events.count || 0,
    totalCities: new Set((cities.data || []).map((event) => event.city)).size,
    totalCategories: categories.count || 0,
    upcomingThisWeek: upcoming.count || 0,
  };
}

module.exports = {
  PUBLIC_COLUMNS,
  publicQuery,
  listPublic,
  listUpcoming,
  listCalendarFeed,
  getApprovedById,
  listCities,
  listCategories,
  publicStats,
};
