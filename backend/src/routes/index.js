'use strict';

const router = require('express').Router();
const events = require('../controllers/events');
const admin = require('../controllers/admin');
const reports = require('../controllers/reports');
const publicInfo = require('../controllers/public');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { asyncHandler, HttpError } = require('../utils/http');
const { supabase } = require('../config/supabase');

// Public GETs are briefly cacheable by browsers/CDNs. Express also sends
// weak ETags by default (app does not disable `etag`), so conditional
// requests with If-None-Match already get 304 responses.
const cachePublic = (req, res, next) => {
  res.set('Cache-Control', 'public, max-age=10, s-maxage=30, stale-while-revalidate=120');
  next();
};

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.get(
  '/auth/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id,full_name,role')
      .eq('id', req.user.id)
      .single();
    if (error || !data) throw new HttpError(404, 'Profile not found');
    res.json({ data });
  }),
);

// NOTE: /events/upcoming must be registered before /events/:id so that
// "upcoming" is not treated as an event id.
router.get('/events', cachePublic, events.list);
router.get('/events/upcoming', cachePublic, events.upcoming);
router.get('/events/:id', cachePublic, events.get);
router.get('/events/:id/ical', cachePublic, events.ical);
router.post('/events', authenticate, events.create);
router.get('/contributor/events', authenticate, events.mine);
router.post('/events/:id/reports', reports.create);

router.get('/calendar.ics', cachePublic, events.calendarFeed);
router.get('/stats/public', cachePublic, publicInfo.stats);
router.get('/categories', cachePublic, publicInfo.categories);
router.get('/cities', cachePublic, publicInfo.cities);

router.get('/admin/stats', authenticate, requireAdmin, admin.stats);
router.get('/admin/events', authenticate, requireAdmin, admin.events);
router.patch('/admin/events/:id/status', authenticate, requireAdmin, admin.moderate);
router.patch('/admin/events/:id', authenticate, requireAdmin, admin.editEvent);
router.delete('/admin/events/:id', authenticate, requireAdmin, admin.deleteEvent);
router.get('/admin/categories', authenticate, requireAdmin, admin.categories);
router.post('/admin/categories', authenticate, requireAdmin, admin.createCategory);
router.get('/admin/reports', authenticate, requireAdmin, admin.reports);
router.patch('/admin/reports/:id', authenticate, requireAdmin, admin.updateReport);

module.exports = router;
