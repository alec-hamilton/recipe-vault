-- Rename "Fresh Fruit, Veg & Flowers" → "Fresh Fruit & Vegetables"
update ingredients
  set aisle = 'Fresh Fruit & Vegetables'
  where aisle = 'Fresh Fruit, Veg & Flowers';

update shopping_list_custom_items
  set aisle = 'Fresh Fruit & Vegetables'
  where aisle = 'Fresh Fruit, Veg & Flowers';

-- Map "Spices & Condiments" → "Oils & Spices" as the closest match;
-- the daily catalog sync job will re-assign condiments/sauces later
update ingredients
  set aisle = 'Oils & Spices'
  where aisle = 'Spices & Condiments';

update shopping_list_custom_items
  set aisle = 'Oils & Spices'
  where aisle = 'Spices & Condiments';

-- Fix the lowercase default on ingredients.aisle
alter table ingredients
  alter column aisle set default 'Other';

-- Normalise any existing lowercase 'other' values
update ingredients
  set aisle = 'Other'
  where aisle = 'other';
