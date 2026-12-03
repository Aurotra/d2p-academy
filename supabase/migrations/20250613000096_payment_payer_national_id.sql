-- D2P Academy | Migration 096
-- Parent T.C. kimlik for later invoicing. Collected at card checkout.

alter table public.payments
  add column if not exists payer_national_id text;

alter table public.profiles
  add column if not exists billing_national_id text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'payments_payer_national_id_format'
  ) then
    alter table public.payments
      add constraint payments_payer_national_id_format
      check (payer_national_id is null or payer_national_id ~ '^[1-9][0-9]{10}$');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_billing_national_id_format'
  ) then
    alter table public.profiles
      add constraint profiles_billing_national_id_format
      check (billing_national_id is null or billing_national_id ~ '^[1-9][0-9]{10}$');
  end if;
end $$;

comment on column public.payments.payer_national_id is
  'Payer T.C. kimlik no captured at checkout for invoicing. Not a card credential.';
comment on column public.profiles.billing_national_id is
  'Last T.C. kimlik no the parent provided for invoicing. Reused as checkout prefill.';
