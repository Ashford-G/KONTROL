-- Keep stock and transaction history intact when a catalog resource is deleted.
-- Resources with linked history must be archived, not permanently deleted.
alter table public.stock_movements
  drop constraint if exists stock_movements_catalog_item_id_fkey;
alter table public.stock_movements
  add constraint stock_movements_catalog_item_id_fkey
  foreign key (catalog_item_id) references public.catalog_items(id)
  on delete restrict;

alter table public.transaction_items
  drop constraint if exists transaction_items_catalog_item_id_fkey;
alter table public.transaction_items
  add constraint transaction_items_catalog_item_id_fkey
  foreign key (catalog_item_id) references public.catalog_items(id)
  on delete restrict;
