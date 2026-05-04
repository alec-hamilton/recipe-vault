create table shopping_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index shopping_lists_user_id_idx on shopping_lists(user_id);

create table shopping_list_recipes (
  id uuid primary key default gen_random_uuid(),
  shopping_list_id uuid not null references shopping_lists(id) on delete cascade,
  recipe_id uuid not null references recipes(id) on delete cascade,
  added_at timestamptz not null default now()
);

create unique index shopping_list_recipes_list_recipe_idx
  on shopping_list_recipes(shopping_list_id, recipe_id);
create index shopping_list_recipes_shopping_list_id_idx
  on shopping_list_recipes(shopping_list_id);

create table shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  shopping_list_id uuid not null references shopping_lists(id) on delete cascade,
  shopping_list_recipe_id uuid not null references shopping_list_recipes(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  is_ticked boolean not null default false
);

create index shopping_list_items_shopping_list_id_idx
  on shopping_list_items(shopping_list_id);
create index shopping_list_items_shopping_list_recipe_id_idx
  on shopping_list_items(shopping_list_recipe_id);
create index shopping_list_items_ingredient_id_idx
  on shopping_list_items(ingredient_id);

-- RLS
alter table shopping_lists enable row level security;
alter table shopping_list_recipes enable row level security;
alter table shopping_list_items enable row level security;

create policy "Users can manage their own shopping lists"
  on shopping_lists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage recipes on their own shopping lists"
  on shopping_list_recipes for all
  using (shopping_list_id in (select id from shopping_lists where user_id = auth.uid()))
  with check (shopping_list_id in (select id from shopping_lists where user_id = auth.uid()));

create policy "Users can manage items on their own shopping lists"
  on shopping_list_items for all
  using (shopping_list_id in (select id from shopping_lists where user_id = auth.uid()))
  with check (shopping_list_id in (select id from shopping_lists where user_id = auth.uid()));
