'use strict';

const { supabase } = require('../config/supabase');
const { HttpError, asyncHandler } = require('../utils/http');
const { eventPatchSchema } = require('../validators/events');
const { publicCache } = require('../utils/cache');

const stats = asyncHandler(async (req, res) => {
  const [all, pending, approved, reports] = await Promise.all([
    supabase.from('events').select('id', { count: 'exact', head: true }),
    supabase.from('events').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('events').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    supabase.from('event_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);
  if (all.error || pending.error || approved.error || reports.error) {
    throw new HttpError(500, 'Unable to load platform statistics');
  }
  res.json({
    data: {
      total: all.count || 0,
      pending: pending.count || 0,
      approved: approved.count || 0,
      reports: reports.count || 0,
    },
  });
});

const events = asyncHandler(async (req, res) => {
  let q = supabase
    .from('events')
    .select('*,category:event_categories(name)')
    .order('created_at', { ascending: false });
  if (req.query.status && req.query.status !== 'all') q = q.eq('status', req.query.status);
  const { data, error } = await q.limit(200);
  if (error) throw new HttpError(500, 'Unable to load event queue');
  res.json({ data });
});

const moderate = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    throw new HttpError(400, 'Invalid event status');
  }
  const { data, error } = await supabase
    .from('events')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select()
    .single();
  if (error) throw new HttpError(404, 'Event not found');
  publicCache.clear();
  res.json({ data });
});

const categories = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('event_categories').select('*').order('name');
  if (error) throw new HttpError(500, 'Unable to load categories');
  res.json({ data });
});

const createCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (name.length < 2 || name.length > 80) {
    throw new HttpError(400, 'Category name must be 2 to 80 characters');
  }
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (!slug) {
    throw new HttpError(400, 'Category name must contain at least one letter or number');
  }
  const { data, error } = await supabase
    .from('event_categories')
    .insert({ name, slug })
    .select()
    .single();
  if (error) throw new HttpError(400, 'Could not create category');
  publicCache.clear();
  res.status(201).json({ data });
});

const reports = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('event_reports')
    .select('*,event:events(event_name,city)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new HttpError(500, 'Unable to load reports');
  res.json({ data });
});

const EDITABLE_FIELDS = [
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
];

const editEvent = asyncHandler(async (req, res) => {
  const candidate = Object.fromEntries(
    Object.entries(req.body || {}).filter(([key]) => EDITABLE_FIELDS.includes(key)),
  );
  if (!Object.keys(candidate).length) {
    throw new HttpError(400, 'No editable event fields provided');
  }
  // Same type/length/date/coordinate/URL rules as event creation.
  const parsed = eventPatchSchema.safeParse(candidate);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);

  const patch = { ...parsed.data };
  // Empty strings clear nullable fields; end_date is NOT NULL, so an
  // empty end_date simply leaves the stored value unchanged.
  if (patch.end_date === '') delete patch.end_date;
  if (patch.poster_url === '') patch.poster_url = null;
  if (patch.cultural_significance === '') patch.cultural_significance = null;
  if (patch.latitude === '') patch.latitude = null;
  if (patch.longitude === '') patch.longitude = null;
  if (!Object.keys(patch).length) {
    throw new HttpError(400, 'No editable event fields provided');
  }
  patch.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('events')
    .update(patch)
    .eq('id', req.params.id)
    .select()
    .single();
  if (error) throw new HttpError(400, 'Could not update event');
  publicCache.clear();
  res.json({ data });
});

const deleteEvent = asyncHandler(async (req, res) => {
  const { error } = await supabase.from('events').delete().eq('id', req.params.id);
  if (error) throw new HttpError(400, 'Could not delete event');
  publicCache.clear();
  res.status(204).end();
});

const updateReport = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['resolved', 'dismissed', 'open'].includes(status)) {
    throw new HttpError(400, 'Invalid report status');
  }
  const { data, error } = await supabase
    .from('event_reports')
    .update({ status })
    .eq('id', req.params.id)
    .select()
    .single();
  if (error) throw new HttpError(404, 'Report not found');
  res.json({ data });
});

module.exports = {
  stats,
  events,
  moderate,
  categories,
  createCategory,
  reports,
  editEvent,
  deleteEvent,
  updateReport,
};
