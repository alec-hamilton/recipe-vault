create table shopping_list_custom_items (
  id uuid primary key default gen_random_uuid(),
  shopping_list_id uuid not null references shopping_lists(id) on delete cascade,
  name text not null,
  aisle text not null default 'Other',
  is_ticked boolean not null default false,
  added_at timestamptz not null default now()
);

create index shopping_list_custom_items_shopping_list_id_idx
  on shopping_list_custom_items(shopping_list_id);

alter table shopping_list_custom_items enable row level security;

create policy "Users can manage custom items on their own shopping lists"
  on shopping_list_custom_items for all
  using (shopping_list_id in (select id from shopping_lists where user_id = auth.uid()))
  with check (shopping_list_id in (select id from shopping_lists where user_id = auth.uid()));
