-- =============================================================================
-- Speed: a typed 6-digit code is looked up among ALL of a compound's passes
-- (validate_pass prefers the active one but also finds old ones, so the guard
-- hears "expired" instead of "unknown"). The unique index covers active passes
-- only, so this lookup read every pass: 6 ms with a year of passes (50,000),
-- 0.07 ms with this index.
-- =============================================================================
create index visitor_passes_code_idx on public.visitor_passes (compound_id, short_code);
