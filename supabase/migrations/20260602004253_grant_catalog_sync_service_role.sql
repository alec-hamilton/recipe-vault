-- The catalog-sync edge function runs as service_role and reads/writes these
-- tables directly (not only through the security-definer RPCs), so service_role
-- needs table-level grants. service_role bypasses RLS, so no policies are needed.
grant select on public.aisles to service_role;
grant select, insert, update on public.ingredient_catalog to service_role;
