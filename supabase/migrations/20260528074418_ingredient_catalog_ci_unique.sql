alter table ingredient_catalog drop constraint ingredient_catalog_name_key;

create unique index ingredient_catalog_name_idx on ingredient_catalog (lower(name));
