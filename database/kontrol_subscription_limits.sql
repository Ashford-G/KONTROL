-- KONTROL subscription and Free-plan enforcement.
-- Already applied to KONTROL project bdrdhjzwzrswbrglpxhu.
-- Reference backup only; do not run against MOVA or OreConnect.

create table if not exists public.business_subscriptions (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null unique references public.businesses(id) on delete cascade,
 plan text not null default 'free' check (plan in ('free','pro')),
 status text not null default 'active' check (status in ('active','pending','past_due','cancelled','expired')),
 billing_interval text not null default 'monthly' check (billing_interval in ('monthly','annual')),
 price_usd numeric(10,2) not null default 0,
 current_period_start timestamptz not null default now(),
 current_period_end timestamptz,
 provider text, provider_reference text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
insert into public.business_subscriptions(business_id,plan,status,price_usd)
select id,'free','active',0 from public.businesses on conflict(business_id) do nothing;

create or replace function public.kontrol_business_plan(p_business_id uuid)
returns text language sql stable security definer set search_path=public,pg_temp as $$
 select case when exists(select 1 from public.business_subscriptions s
 where s.business_id=p_business_id and s.plan='pro' and s.status='active'
 and (s.current_period_end is null or s.current_period_end>now()))
 then 'pro' else 'free' end;
$$;

create or replace function public.kontrol_enforce_resource_limit()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count integer;
begin
 if new.active is distinct from true then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,0));
 if public.kontrol_business_plan(new.business_id)='pro' then return new; end if;
 select count(*) into v_count from public.catalog_items where business_id=new.business_id and active=true and (tg_op='INSERT' or id<>new.id);
 if v_count>=15 then raise exception 'FREE_RESOURCE_LIMIT: Free businesses can have up to 15 active resources. KONTROL Pro is $3/month.' using errcode='P0001'; end if;
 return new;
end; $$;
drop trigger if exists kontrol_resource_limit on public.catalog_items;
create trigger kontrol_resource_limit before insert or update of active,business_id on public.catalog_items for each row execute function public.kontrol_enforce_resource_limit();

create or replace function public.kontrol_enforce_balance_limit()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count integer;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,0));
 if public.kontrol_business_plan(new.business_id)='pro' then return new; end if;
 select count(*) into v_count from public.business_balances where business_id=new.business_id and direction=new.direction and (tg_op='INSERT' or id<>new.id);
 if v_count>=7 then raise exception 'FREE_BALANCE_LIMIT: Free businesses can have up to 7 debtor records and 7 creditor records. KONTROL Pro is $3/month.' using errcode='P0001'; end if;
 return new;
end; $$;
drop trigger if exists kontrol_balance_limit on public.business_balances;
create trigger kontrol_balance_limit before insert or update of business_id,direction on public.business_balances for each row execute function public.kontrol_enforce_balance_limit();

create or replace function public.kontrol_enforce_invitation_limit()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count integer;
begin
 if new.status<>'pending' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.business_id::text,0));
 if public.kontrol_business_plan(new.business_id)='pro' then return new; end if;
 select (select count(*) from public.business_members m where m.business_id=new.business_id and m.status='active' and m.role<>'owner')
 + (select count(*) from public.business_invitations i where i.business_id=new.business_id and i.status='pending' and i.expires_at>now() and (tg_op='INSERT' or i.id<>new.id))
 into v_count;
 if v_count>=3 then raise exception 'FREE_WORKER_LIMIT: Free businesses can invite up to 3 workers. KONTROL Pro is $3/month.' using errcode='P0001'; end if;
 return new;
end; $$;
drop trigger if exists kontrol_invitation_limit on public.business_invitations;
create trigger kontrol_invitation_limit before insert or update of business_id,status on public.business_invitations for each row execute function public.kontrol_enforce_invitation_limit();

alter table public.business_subscriptions enable row level security;
drop policy if exists kontrol_subscriptions_read on public.business_subscriptions;
create policy kontrol_subscriptions_read on public.business_subscriptions for select to authenticated using (private.is_business_member(business_id));
grant select on public.business_subscriptions to authenticated;
grant execute on function public.kontrol_business_plan(uuid) to authenticated;

create or replace function public.kontrol_create_business_subscription()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.business_subscriptions(business_id,plan,status,price_usd) values(new.id,'free','active',0) on conflict(business_id) do nothing;
 return new;
end; $$;
drop trigger if exists kontrol_new_business_subscription on public.businesses;
create trigger kontrol_new_business_subscription after insert on public.businesses for each row execute function public.kontrol_create_business_subscription();
