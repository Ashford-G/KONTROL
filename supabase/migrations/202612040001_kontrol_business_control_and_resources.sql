-- KONTROL: Business Control records and flexible resource register.
-- Safe additive migration: existing catalog, stock and transaction records are retained.

alter table public.catalog_items
  add column if not exists resource_type text not null default 'product',
  add column if not exists resource_status text not null default 'active',
  add column if not exists location text,
  add column if not exists purchase_date date,
  add column if not exists purchase_value numeric(14,2),
  add column if not exists estimated_value numeric(14,2),
  add column if not exists details jsonb not null default '{}'::jsonb;

alter table public.catalog_items
  drop constraint if exists catalog_items_resource_type_check;
alter table public.catalog_items
  add constraint catalog_items_resource_type_check
  check (resource_type in ('product','vehicle','equipment','property','livestock','crop','supplies','service','other'));

alter table public.catalog_items
  drop constraint if exists catalog_items_resource_status_check;
alter table public.catalog_items
  add constraint catalog_items_resource_status_check
  check (resource_status in ('active','in_use','for_sale','maintenance','sold','inactive'));

alter table public.catalog_items
  drop constraint if exists catalog_items_purchase_value_check;
alter table public.catalog_items
  add constraint catalog_items_purchase_value_check
  check (purchase_value is null or purchase_value >= 0);

alter table public.catalog_items
  drop constraint if exists catalog_items_estimated_value_check;
alter table public.catalog_items
  add constraint catalog_items_estimated_value_check
  check (estimated_value is null or estimated_value >= 0);

-- Keep pre-existing records visible in the new register using their former type.
update public.catalog_items
set resource_type = case
  when item_type = 'service' then 'service'
  when item_type = 'material' then 'supplies'
  when item_type = 'other' then 'other'
  else 'product'
end
where resource_type = 'product'
  and item_type in ('service','material','other');

create index if not exists catalog_items_resource_type_idx
  on public.catalog_items (business_id, resource_type, resource_status);

create table if not exists public.business_actions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  action_type text not null default 'task'
    check (action_type in ('task','reminder','follow_up','commitment','activity')),
  title text not null check (length(trim(title)) between 1 and 180),
  description text,
  status text not null default 'open'
    check (status in ('open','in_progress','completed','cancelled')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  due_date date,
  reminder_at timestamptz,
  contact_name text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists business_actions_business_due_idx
  on public.business_actions (business_id, due_date, status);
create index if not exists business_actions_business_created_idx
  on public.business_actions (business_id, created_at desc);

alter table public.business_actions enable row level security;

drop policy if exists business_actions_select_member on public.business_actions;
create policy business_actions_select_member
  on public.business_actions for select to authenticated
  using (private.is_business_member(business_id));

drop policy if exists business_actions_insert_permission on public.business_actions;
create policy business_actions_insert_permission
  on public.business_actions for insert to authenticated
  with check (
    private.has_business_permission(business_id, 'manage_transactions')
    and created_by = (select auth.uid())
  );

drop policy if exists business_actions_update_permission on public.business_actions;
create policy business_actions_update_permission
  on public.business_actions for update to authenticated
  using (private.has_business_permission(business_id, 'manage_transactions'))
  with check (private.has_business_permission(business_id, 'manage_transactions'));

drop policy if exists business_actions_delete_permission on public.business_actions;
create policy business_actions_delete_permission
  on public.business_actions for delete to authenticated
  using (private.has_business_permission(business_id, 'manage_transactions'));

grant select, insert, update, delete on public.business_actions to authenticated;

-- Keep updated_at current without changing the existing permission model.
create or replace function public.set_kontrol_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists business_actions_updated_at on public.business_actions;
create trigger business_actions_updated_at
before update on public.business_actions
for each row execute function public.set_kontrol_updated_at();
