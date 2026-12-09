-- KONTROL: atomic partial/full payment recording for debtor and creditor balances.
-- Run this once in the KONTROL Supabase SQL Editor before deploying the frontend update.

alter table public.payments
  add column if not exists balance_id uuid
  references public.business_balances(id) on delete restrict;

create index if not exists payments_balance_id_payment_date_idx
  on public.payments (balance_id, payment_date desc)
  where balance_id is not null;

create or replace function public.record_balance_payment(
  p_balance_id uuid,
  p_amount numeric,
  p_payment_date date default current_date,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_balance public.business_balances%rowtype;
  v_payment_id uuid;
  v_transaction_id uuid;
  v_remaining numeric;
  v_transaction_type text;
  v_title text;
  v_category text;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to record a payment.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  if p_payment_date is null or p_payment_date > current_date then
    raise exception 'Payment date cannot be in the future.';
  end if;

  select * into v_balance
  from public.business_balances
  where id = p_balance_id
  for update;

  if not found then
    raise exception 'The selected debtor or creditor balance could not be found.';
  end if;

  if not private.has_business_permission(v_balance.business_id, 'manage_balances') then
    raise exception 'You do not have permission to record payments for this business.';
  end if;

  if v_balance.status in ('settled', 'written_off') or v_balance.outstanding_amount <= 0 then
    raise exception 'This balance has already been settled.';
  end if;

  if p_amount > v_balance.outstanding_amount then
    raise exception 'Payment cannot be greater than the outstanding balance.';
  end if;

  v_remaining := round(v_balance.outstanding_amount - p_amount, 2);

  if v_balance.direction = 'they_owe_us' then
    v_transaction_type := 'income';
    v_title := 'Payment received from ' || v_balance.contact_name;
    v_category := 'Debt payment received';
  else
    v_transaction_type := 'expense';
    v_title := 'Payment made to ' || v_balance.contact_name;
    v_category := 'Creditor payment made';
  end if;

  insert into public.payments (
    business_id, balance_id, amount, currency, payment_method,
    payment_date, notes, received_by
  ) values (
    v_balance.business_id, v_balance.id, p_amount, v_balance.currency,
    'cash', p_payment_date, nullif(trim(coalesce(p_notes, '')), ''), auth.uid()
  ) returning id into v_payment_id;

  insert into public.transactions (
    business_id, transaction_type, title, category, reference,
    amount, currency, transaction_date, notes, created_by
  ) values (
    v_balance.business_id, v_transaction_type, v_title, v_category,
    'KONTROL_BALANCE_SETTLEMENT:' || v_payment_id::text,
    p_amount, v_balance.currency, p_payment_date,
    nullif(trim(coalesce(p_notes, '')), ''), auth.uid()
  ) returning id into v_transaction_id;

  update public.payments
  set transaction_id = v_transaction_id
  where id = v_payment_id;

  update public.business_balances
  set outstanding_amount = v_remaining,
      status = case
        when v_remaining = 0 then 'settled'
        when v_remaining < original_amount then 'part_paid'
        else 'open'
      end,
      updated_at = now()
  where id = v_balance.id;

  return jsonb_build_object(
    'payment_id', v_payment_id,
    'transaction_id', v_transaction_id,
    'remaining_amount', v_remaining,
    'status', case
      when v_remaining = 0 then 'settled'
      when v_remaining < v_balance.original_amount then 'part_paid'
      else 'open'
    end
  );
end;
$$;

revoke all on function public.record_balance_payment(uuid, numeric, date, text) from public;
revoke all on function public.record_balance_payment(uuid, numeric, date, text) from anon;
grant execute on function public.record_balance_payment(uuid, numeric, date, text) to authenticated;
