alter table ingredients add column size text;
alter table ingredients add column comment text;
alter table ingredients add column purpose text;

create table ingredient_amounts (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  position smallint not null,
  quantity numeric not null,
  quantity_max numeric,
  unit text,
  is_approximate boolean not null default false,
  is_range boolean not null default false
);

create index ingredient_amounts_ingredient_id_idx
  on ingredient_amounts(ingredient_id);

alter table ingredient_amounts enable row level security;

create policy "users can manage amounts on their own ingredients"
  on ingredient_amounts for all
  using (ingredient_id in (
    select i.id from ingredients i
    join recipes r on r.id = i.recipe_id
    where r.user_id = auth.uid()
  ))
  with check (ingredient_id in (
    select i.id from ingredients i
    join recipes r on r.id = i.recipe_id
    where r.user_id = auth.uid()
  ));
