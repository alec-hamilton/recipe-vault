-- Assign an aisle to a new ingredient from the catalog at insert time, so
-- recipes don't sit in "Other" until the daily catalog-sync job runs.
-- Mirrors the match rule in sync_ingredient_aisles() so the two never diverge.
-- On no match, new.aisle_id is left untouched and the column default (13/Other)
-- applies. LLM classification of brand-new names stays in the daily batch.
create or replace function assign_ingredient_aisle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  matched_aisle integer;
begin
  if new.name is not null then
    select c.aisle_id into matched_aisle
    from public.ingredient_catalog c
    where lower(c.name) = lower(trim(new.name));
    -- Only override when matched; a no-match SELECT INTO yields NULL, which
    -- would clobber the column default (13/Other) and break NOT NULL.
    if matched_aisle is not null then
      new.aisle_id := matched_aisle;
    end if;
  end if;
  return new;
end;
$$;

-- Trigger execution does not check EXECUTE privilege, so revoking it blocks
-- direct calls without preventing the trigger from firing.
revoke all on function assign_ingredient_aisle() from public, anon, authenticated;

create trigger ingredients_assign_aisle
  before insert on ingredients
  for each row execute function assign_ingredient_aisle();
