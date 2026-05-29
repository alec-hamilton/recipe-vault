create or replace function unmapped_ingredient_names()
returns table(name text)
language sql
security definer
set search_path = ''
as $$
  select distinct lower(trim(i.name)) as name
  from public.ingredients i
  where i.name is not null
  and not exists (
    select 1 from public.ingredient_catalog c
    where lower(c.name) = lower(trim(i.name))
  )
  order by name;
$$;

revoke all on function unmapped_ingredient_names() from public, anon, authenticated;
grant execute on function unmapped_ingredient_names() to service_role;

create or replace function sync_ingredient_aisles()
returns bigint
language sql
security definer
set search_path = ''
as $$
  with updated as (
    update public.ingredients i
    set aisle = c.aisle
    from public.ingredient_catalog c
    where lower(trim(i.name)) = lower(c.name)
    and i.aisle is distinct from c.aisle
    returning i.id
  )
  select count(*) from updated;
$$;

revoke all on function sync_ingredient_aisles() from public, anon, authenticated;
grant execute on function sync_ingredient_aisles() to service_role;
