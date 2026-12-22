-- KONTROL Profit Protection: persist owner decisions for generated alerts.
-- Alerts are derived from existing business records; this table stores only
-- dismissed/resolved state and never duplicates financial or resource data.
create table if not exists public.profit_protection_alerts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  alert_key text not null,
  status text not null default 'dismissed' check (status in ('dismissed','resolved')),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, alert_key)
);
create index if not exists profit_protection_alerts_business_idx
  on public.profit_protection_alerts (business_id, updated_at desc);
alter table public.profit_protection_alerts enable row level security;
drop policy if exists profit_protection_alerts_select_member on public.profit_protection_alerts;
create policy profit_protection_alerts_select_member on public.profit_protection_alerts
  for select to authenticated using (private.is_business_member(business_id));
drop policy if exists profit_protection_alerts_insert_permission on public.profit_protection_alerts;
create policy profit_protection_alerts_insert_permission on public.profit_protection_alerts
  for insert to authenticated with check (
    private.has_business_permission(business_id,'manage_transactions') and updated_by = auth.uid()
  );
drop policy if exists profit_protection_alerts_update_permission on public.profit_protection_alerts;
create policy profit_protection_alerts_update_permission on public.profit_protection_alerts
  for update to authenticated using (private.has_business_permission(business_id,'manage_transactions'))
  with check (private.has_business_permission(business_id,'manage_transactions'));
grant select, insert, update on public.profit_protection_alerts to authenticated;
