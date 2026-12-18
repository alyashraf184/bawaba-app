-- =============================================================================
-- Compound settings page: admins edit the name, the longest pass and how long
-- visitor details are kept. The time zone is NOT editable: every pass's times
-- depend on it, and a compound does not move. Take back the update right the
-- first migration gave, so it cannot be changed through the API either.
-- =============================================================================
revoke update (time_zone) on public.compounds from authenticated;
