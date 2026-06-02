-- Custom shopping-list items are no longer categorised into aisles. They render
-- in a dedicated "Added by you" section, so the aisle reference is redundant.
alter table shopping_list_custom_items
  drop constraint shopping_list_custom_items_aisle_id_fkey;

alter table shopping_list_custom_items
  drop column aisle_id;
