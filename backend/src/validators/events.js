'use strict';

const { z } = require('zod');

// Only http(s) poster URLs: zod's .url() alone would also accept
// ftp: and other schemes browsers won't render as images.
const httpUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value), {
    message: 'Poster URL must start with http:// or https://',
  });

const baseEventSchema = z.object({
  event_name: z.string().trim().min(3).max(140),
  city: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(220),
  category_id: z.string().uuid(),
  start_date: z.string().date(),
  end_date: z.string().date().optional().or(z.literal('')),
  description: z.string().trim().min(20).max(4000),
  cultural_significance: z.string().max(3000).optional().or(z.literal('')),
  poster_url: httpUrl.optional().or(z.literal('')),
  latitude: z.coerce.number().min(-90).max(90).optional().or(z.literal('')),
  longitude: z.coerce.number().min(-180).max(180).optional().or(z.literal('')),
});

const datesOrdered = (v) => !v.end_date || !v.start_date || v.end_date >= v.start_date;
const datesOrderedError = {
  message: 'End date must be on or after the start date',
  path: ['end_date'],
};

const eventSchema = baseEventSchema.refine(datesOrdered, datesOrderedError);

// Admin edit: every field optional, but anything present must satisfy the
// same type/length/date/coordinate/URL rules as event creation.
const eventPatchSchema = baseEventSchema.partial().refine(datesOrdered, datesOrderedError);

module.exports = { eventSchema, eventPatchSchema };
