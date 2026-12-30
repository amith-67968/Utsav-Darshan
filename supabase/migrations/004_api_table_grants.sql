-- The Express API uses the server-only service_role key. Give that role
-- explicit table privileges; public and authenticated privileges stay as
-- they are, and no new direct client access is introduced.
grant usage on schema public to service_role;

grant all privileges on table
  public.profiles,
  public.event_categories,
  public.events,
  public.event_reports
  to service_role;
