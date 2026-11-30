-- D2P Academy | Migration 095
-- Purchase entitlement (paid store order) + strict box-code redeem.

-- ---------------------------------------------------------------------------
-- 1) Gift / workshop codes may bypass purchase check
-- ---------------------------------------------------------------------------
alter table public.activation_codes
  add column if not exists bypass_purchase boolean not null default false;

comment on column public.activation_codes.bypass_purchase is
  'True = demo/hediye/atölye kodu; paid store entitlement gerekmez.';

update public.activation_codes
set bypass_purchase = true
where upper(code) = 'D2P-DEMO-STEM';

-- ---------------------------------------------------------------------------
-- 2) Entitlements granted when education-kit order becomes paid
-- ---------------------------------------------------------------------------
create table if not exists public.kit_activation_entitlements (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  product_slug text not null,
  store_order_id uuid not null references public.store_orders (id) on delete cascade,
  seats integer not null default 1 check (seats > 0),
  seats_used integer not null default 0 check (seats_used >= 0),
  granted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint kit_activation_entitlements_seats_cap check (seats_used <= seats),
  constraint kit_activation_entitlements_order_slug_uidx unique (store_order_id, product_slug)
);

create index if not exists kit_activation_entitlements_profile_slug_idx
  on public.kit_activation_entitlements (profile_id, product_slug);

create index if not exists kit_activation_entitlements_available_idx
  on public.kit_activation_entitlements (profile_id, product_slug)
  where seats_used < seats;

drop trigger if exists kit_activation_entitlements_set_updated_at
  on public.kit_activation_entitlements;
create trigger kit_activation_entitlements_set_updated_at
before update on public.kit_activation_entitlements
for each row execute function public.set_updated_at();

comment on table public.kit_activation_entitlements is
  'Paid store order grants seats to unlock curriculum via physical box code.';

alter table public.kit_activation_entitlements enable row level security;

drop policy if exists kit_activation_entitlements_admin_all
  on public.kit_activation_entitlements;
create policy kit_activation_entitlements_admin_all
  on public.kit_activation_entitlements
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.is_active = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.is_active = true
    )
  );

drop policy if exists kit_activation_entitlements_owner_select
  on public.kit_activation_entitlements;
create policy kit_activation_entitlements_owner_select
  on public.kit_activation_entitlements
  for select
  to authenticated
  using (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 3) Replace redeem RPC with purchase gate + seat consume
-- ---------------------------------------------------------------------------
create or replace function public.redeem_activation_code(
  p_code text,
  p_profile_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(p_code));
  v_row public.activation_codes%rowtype;
  v_slug text;
  v_already boolean := false;
  v_primary text;
  v_unlocked text[] := '{}';
  v_new_redemption boolean := false;
  v_missing text[] := '{}';
  v_ent_id uuid;
  v_has_seat boolean;
begin
  if p_profile_id is null then
    return jsonb_build_object('ok', false, 'error', 'Oturum gerekli.');
  end if;

  if v_code is null or v_code = '' then
    return jsonb_build_object('ok', false, 'error', 'Aktivasyon kodu gerekli.');
  end if;

  select * into v_row
  from public.activation_codes
  where upper(code) = v_code
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'error', 'Bu aktivasyon kodu sistemde bulunamadı. Lütfen kutu içindeki kartta yer alan kodu kontrol edin.'
    );
  end if;

  if not v_row.is_active then
    return jsonb_build_object('ok', false, 'error', 'Bu aktivasyon kodu artık geçerli değil.');
  end if;

  if v_row.expires_at is not null and v_row.expires_at <= timezone('utc', now()) then
    return jsonb_build_object('ok', false, 'error', 'Bu aktivasyon kodunun süresi dolmuş.');
  end if;

  -- Slugs not yet unlocked for this profile
  select coalesce(array_agg(s.slug), '{}'::text[])
  into v_missing
  from unnest(v_row.product_slugs) as s(slug)
  where not exists (
    select 1 from public.user_kit_progress ukp
    where ukp.profile_id = p_profile_id and ukp.product_slug = s.slug
  );

  v_new_redemption := cardinality(v_missing) > 0;

  if v_new_redemption then
    if v_row.max_redemptions is not null
       and v_row.redemption_count >= v_row.max_redemptions then
      return jsonb_build_object(
        'ok', false,
        'error', 'Bu aktivasyon kodunun kullanım hakkı dolmuş.'
      );
    end if;

    -- Strict mode: physical codes require unused purchase seats
    if not coalesce(v_row.bypass_purchase, false) then
      foreach v_slug in array v_missing
      loop
        select exists (
          select 1
          from public.kit_activation_entitlements e
          where e.profile_id = p_profile_id
            and e.product_slug = v_slug
            and e.seats_used < e.seats
        ) into v_has_seat;

        if not v_has_seat then
          return jsonb_build_object(
            'ok', false,
            'error',
            'Bu kit için hesabınızda satın alma hakkı yok. Önce mağazadan giriş yaparak satın alın; kargo geldikten sonra kutudaki kodu girin. Hediye/atölye koduysa yöneticinize danışın.'
          );
        end if;
      end loop;
    end if;

    update public.activation_codes
    set redemption_count = redemption_count + 1
    where id = v_row.id;

    -- Consume one seat per newly unlocked slug (FIFO by granted_at)
    if not coalesce(v_row.bypass_purchase, false) then
      foreach v_slug in array v_missing
      loop
        v_ent_id := null;
        select e.id into v_ent_id
        from public.kit_activation_entitlements e
        where e.profile_id = p_profile_id
          and e.product_slug = v_slug
          and e.seats_used < e.seats
        order by e.granted_at asc
        for update of e
        limit 1;

        if v_ent_id is not null then
          update public.kit_activation_entitlements
          set seats_used = seats_used + 1
          where id = v_ent_id;
        end if;
      end loop;
    end if;
  else
    v_already := true;
  end if;

  foreach v_slug in array v_row.product_slugs
  loop
    insert into public.user_kit_progress (
      profile_id, product_slug, activation_code_id, activated_at, completed_steps
    ) values (
      p_profile_id, v_slug, v_row.id, timezone('utc', now()), '{}'::integer[]
    )
    on conflict (profile_id, product_slug) do update
      set activation_code_id = coalesce(
            public.user_kit_progress.activation_code_id,
            excluded.activation_code_id
          ),
          updated_at = timezone('utc', now());

    v_unlocked := array_append(v_unlocked, v_slug);
  end loop;

  v_primary := v_row.product_slugs[1];

  return jsonb_build_object(
    'ok', true,
    'code', v_row.code,
    'primarySlug', v_primary,
    'unlockedSlugs', to_jsonb(v_unlocked),
    'alreadyActivated', v_already,
    'unlockedBundleChildren', cardinality(v_unlocked) > 1,
    'bypassPurchase', coalesce(v_row.bypass_purchase, false)
  );
end;
$$;

revoke all on function public.redeem_activation_code(text, uuid) from public;
grant execute on function public.redeem_activation_code(text, uuid) to service_role;
