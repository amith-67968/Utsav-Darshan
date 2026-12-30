'use strict';

const { supabase } = require('../config/supabase');
const { HttpError, asyncHandler } = require('../utils/http');
const { eventSchema } = require('../validators/events');
const {
  listPublic,
  listUpcoming,
  listCalendarFeed,
  getApprovedById,
} = require('../services/events');
const { parseListParams, parseUpcomingParams, parseFeedParams } = require('../utils/query');
const { buildEventIcs, buildCalendarIcs } = require('../utils/ical');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const list = asyncHandler(async (req, res) => {
  const params = parseListParams(req.query); // 400 on invalid date/sort
  const { data, error, count } = await listPublic(params);
  if (error) {
    console.error('[Supabase] events query failed', { code: error.code || null, message: error.message || 'Unknown database error' });
    throw new HttpError(500, 'Unable to load events');
  }
  res.json({ data: data || [], count: count ?? 0, page: params.page, limit: params.limit });
});

const upcoming = asyncHandler(async (req, res) => {
  const params = parseUpcomingParams(req.query); // days 1..60, limit 1..50
  const { data, error } = await listUpcoming(params);
  if (error) throw new HttpError(500, 'Unable to load upcoming events');
  res.json({ data: data || [] });
});

const get = asyncHandler(async (req, res) => {
  if (!UUID_RE.test(req.params.id)) throw new HttpError(404, 'Event not found');
  const { data, error } = await getApprovedById(req.params.id);
  if (error) throw new HttpError(500, 'Unable to load event');
  if (!data) throw new HttpError(404, 'Event not found');
  res.json({ data });
});

function sendIcs(res, filename, body) {
  res.set({
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
  res.send(body);
}

const ical = asyncHandler(async (req, res) => {
  if (!UUID_RE.test(req.params.id)) throw new HttpError(404, 'Event not found');
  const { data, error } = await getApprovedById(req.params.id);
  if (error) throw new HttpError(500, 'Unable to load event');
  if (!data) throw new HttpError(404, 'Event not found');
  const slug =
    String(data.event_name || 'event')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60) || 'event';
  sendIcs(res, `${slug}.ics`, buildEventIcs(data));
});

const calendarFeed = asyncHandler(async (req, res) => {
  const params = parseFeedParams(req.query); // limit 1..500, default 100
  const { data, error } = await listCalendarFeed(params);
  if (error) throw new HttpError(500, 'Unable to load calendar feed');
  sendIcs(res, 'utsav-darshan.ics', buildCalendarIcs(data || []));
});

const create = asyncHandler(async (req, res) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const values = {
    ...parsed.data,
    created_by: req.user.id,
    status: 'pending',
    end_date: parsed.data.end_date || parsed.data.start_date,
    latitude: parsed.data.latitude === '' ? null : parsed.data.latitude,
    longitude: parsed.data.longitude === '' ? null : parsed.data.longitude,
    poster_url: parsed.data.poster_url || null,
    cultural_significance: parsed.data.cultural_significance || null,
  };
  const { data, error } = await supabase.from('events').insert(values).select().single();
  if (error) {
    throw new HttpError(400, 'Could not submit event. Check that the selected category is active.');
  }
  res.status(201).json({ data });
});

const mine = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('events')
    .select('*,category:event_categories(name)')
    .eq('created_by', req.user.id)
    .order('created_at', { ascending: false });
  if (error) throw new HttpError(500, 'Unable to load submissions');
  res.json({ data });
});

module.exports = { list, upcoming, get, ical, calendarFeed, create, mine };
