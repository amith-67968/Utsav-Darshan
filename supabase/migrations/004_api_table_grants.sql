-- Ensure the PostgREST roles have table privileges in addition to the
-- row-level security policies defined in 001 and 002.
-- RLS remains enabled and continues to restrict public reads to approved
-- events and category rows.

grant usage on schema public to anon, authenticated, service_role;

grant select on table public.events, public.event_categories
  to anon, authenticated;

grant select, insert, update on table public.profiles
  to authenticated;
grant select, insert, update on table public.events
  to authenticated;
grant select on table public.event_categories
  to authenticated;
grant select, insert on table public.event_reports
  to authenticated;

grant all privileges on table
  public.profiles,
  public.event_categories,
  public.events,
  public.event_reports
  to service_role;
