-- 1. Create aisles reference table
create table aisles (
  id integer primary key,
  name text unique not null,
  sort_order integer not null unique
);

-- 2. Seed rows (IDs 1–13, sort_order matches frontend AISLES array)
insert into aisles (id, name, sort_order) values
  (1,  'Fresh Fruit & Vegetables', 0),
  (2,  'Meat & Fish',              1),
  (3,  'Dairy, Eggs & Chilled',    2),
  (4,  'Bakery',                   3),
  (5,  'Tins, Cans & Packets',     4),
  (6,  'Oils & Spices',            5),
  (7,  'Condiments & Sauces',      6),
  (8,  'Frozen',                   7),
  (9,  'Household',                8),
  (10, 'Alcohol',                  9),
  (11, 'Baking',                  10),
  (12, 'Pasta, Rice & Grains',    11),
  (13, 'Other',                   12);

-- 3. Add aisle_id columns (nullable for backfill)
alter table ingredients
  add column aisle_id integer;

alter table ingredient_catalog
  add column aisle_id integer;

alter table shopping_list_custom_items
  add column aisle_id integer;

-- 4. Backfill from existing aisle text
update ingredients i
  set aisle_id = a.id
  from aisles a
  where i.aisle = a.name;

update ingredient_catalog ic
  set aisle_id = a.id
  from aisles a
  where ic.aisle = a.name;

update shopping_list_custom_items sci
  set aisle_id = a.id
  from aisles a
  where sci.aisle = a.name;

-- 4b. Default any rows whose old aisle text didn't match a known aisle to 'Other' (id 13),
-- so the NOT NULL constraint below can't abort the migration on unexpected text.
update ingredients set aisle_id = 13 where aisle_id is null;
update ingredient_catalog set aisle_id = 13 where aisle_id is null;
update shopping_list_custom_items set aisle_id = 13 where aisle_id is null;

-- 5. Make NOT NULL, add FK constraints, set defaults
alter table ingredients
  alter column aisle_id set not null,
  alter column aisle_id set default 13,
  add constraint ingredients_aisle_id_fkey
    foreign key (aisle_id) references aisles(id);

alter table ingredient_catalog
  alter column aisle_id set not null,
  add constraint ingredient_catalog_aisle_id_fkey
    foreign key (aisle_id) references aisles(id);

alter table shopping_list_custom_items
  alter column aisle_id set not null,
  alter column aisle_id set default 13,
  add constraint shopping_list_custom_items_aisle_id_fkey
    foreign key (aisle_id) references aisles(id);

-- 6. Drop old aisle text columns
alter table ingredients drop column aisle;
alter table ingredient_catalog drop column aisle;
alter table shopping_list_custom_items drop column aisle;

-- 7. Update sync function to use aisle_id
create or replace function sync_ingredient_aisles()
returns bigint
language sql
security definer
set search_path = ''
as $$
  with updated as (
    update public.ingredients i
    set aisle_id = c.aisle_id
    from public.ingredient_catalog c
    where lower(trim(i.name)) = lower(c.name)
    and i.aisle_id is distinct from c.aisle_id
    returning i.id
  )
  select count(*) from updated;
$$;

revoke all on function sync_ingredient_aisles() from public, anon, authenticated;
grant execute on function sync_ingredient_aisles() to service_role;

-- 8. RLS
alter table aisles enable row level security;

create policy "Authenticated users can read aisles"
  on aisles for select
  using (auth.role() = 'authenticated');

grant select on aisles to authenticated;
