create table ingredient_catalog (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  aisle text not null check (aisle in (
    'Fresh Fruit & Vegetables',
    'Meat & Fish',
    'Dairy, Eggs & Chilled',
    'Bakery',
    'Tins, Cans & Packets',
    'Oils & Spices',
    'Condiments & Sauces',
    'Frozen',
    'Household',
    'Alcohol',
    'Baking',
    'Pasta, Rice & Grains',
    'Other'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index ingredient_catalog_aisle_idx on ingredient_catalog(aisle);

create trigger ingredient_catalog_updated_at
  before update on ingredient_catalog
  for each row execute function update_updated_at();

alter table ingredient_catalog enable row level security;

create policy "Authenticated users can read ingredient catalog"
  on ingredient_catalog for select
  using (auth.role() = 'authenticated');

grant select on ingredient_catalog to authenticated;
