create table recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  source_url text,
  source_name text,
  image_url text,
  servings integer,
  prep_time_minutes integer,
  cook_time_minutes integer,
  rating smallint check (rating between 1 and 5),
  notes text,
  is_favourite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  name text not null,
  quantity numeric,
  unit text,
  preparation text,
  aisle text not null default 'other',
  position smallint not null
);

create table steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  position smallint not null,
  instruction text not null
);

-- Indexes
create index ingredients_recipe_id_idx on ingredients(recipe_id);
create index steps_recipe_id_idx on steps(recipe_id);
create index recipes_user_id_idx on recipes(user_id);

-- RLS
alter table recipes enable row level security;
alter table ingredients enable row level security;
alter table steps enable row level security;

create policy "Users can manage their own recipes"
  on recipes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage ingredients on their own recipes"
  on ingredients for all
  using (recipe_id in (select id from recipes where user_id = auth.uid()))
  with check (recipe_id in (select id from recipes where user_id = auth.uid()));

create policy "Users can manage steps on their own recipes"
  on steps for all
  using (recipe_id in (select id from recipes where user_id = auth.uid()))
  with check (recipe_id in (select id from recipes where user_id = auth.uid()));

-- Auto-update updated_at on recipes
create or replace function update_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger recipes_updated_at
  before update on recipes
  for each row execute function update_updated_at();

-- Bump recipe updated_at when child rows change
create or replace function bump_recipe_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.recipes set updated_at = now() where id = coalesce(new.recipe_id, old.recipe_id);
  return coalesce(new, old);
end;
$$;

create trigger ingredients_bump_recipe_updated_at
  after insert or update or delete on ingredients
  for each row execute function bump_recipe_updated_at();

create trigger steps_bump_recipe_updated_at
  after insert or update or delete on steps
  for each row execute function bump_recipe_updated_at();
