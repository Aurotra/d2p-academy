-- D2P Academy | Migration 094
-- Physical kit activation codes + per-profile curriculum progress.

-- ---------------------------------------------------------------------------
-- 1) activation_codes
-- ---------------------------------------------------------------------------
create table if not exists public.activation_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  product_slugs text[] not null
    check (cardinality(product_slugs) >= 1),
  max_redemptions integer
    check (max_redemptions is null or max_redemptions > 0),
  redemption_count integer not null default 0
    check (redemption_count >= 0),
  is_active boolean not null default true,
  expires_at timestamptz,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint activation_codes_redemption_cap check (
    max_redemptions is null or redemption_count <= max_redemptions
  )
);

create unique index if not exists activation_codes_code_upper_uidx
  on public.activation_codes (upper(code));

create index if not exists activation_codes_is_active_idx
  on public.activation_codes (is_active)
  where is_active = true;

drop trigger if exists activation_codes_set_updated_at on public.activation_codes;
create trigger activation_codes_set_updated_at
before update on public.activation_codes
for each row execute function public.set_updated_at();

comment on table public.activation_codes is
  'Physical/DIY kit codes; product_slugs unlocks matching store curriculum.';
comment on column public.activation_codes.max_redemptions is
  'Null = unlimited (demo). Physical kits typically 1.';

-- ---------------------------------------------------------------------------
-- 2) user_kit_progress
-- ---------------------------------------------------------------------------
create table if not exists public.user_kit_progress (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  product_slug text not null,
  activation_code_id uuid references public.activation_codes (id) on delete set null,
  activated_at timestamptz not null default timezone('utc', now()),
  completed_steps integer[] not null default '{}'::integer[],
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint user_kit_progress_profile_slug_uidx unique (profile_id, product_slug)
);

create index if not exists user_kit_progress_profile_id_idx
  on public.user_kit_progress (profile_id);

create index if not exists user_kit_progress_product_slug_idx
  on public.user_kit_progress (product_slug);

drop trigger if exists user_kit_progress_set_updated_at on public.user_kit_progress;
create trigger user_kit_progress_set_updated_at
before update on public.user_kit_progress
for each row execute function public.set_updated_at();

comment on table public.user_kit_progress is
  'Account-bound kit unlock + curriculum step completion (1-based step numbers).';

-- ---------------------------------------------------------------------------
-- 3) RLS
-- ---------------------------------------------------------------------------
alter table public.activation_codes enable row level security;
alter table public.user_kit_progress enable row level security;

drop policy if exists activation_codes_admin_all on public.activation_codes;
create policy activation_codes_admin_all
  on public.activation_codes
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

-- Codes are validated via service role API; no public select of full code list.

drop policy if exists user_kit_progress_admin_all on public.user_kit_progress;
create policy user_kit_progress_admin_all
  on public.user_kit_progress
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

drop policy if exists user_kit_progress_owner_select on public.user_kit_progress;
create policy user_kit_progress_owner_select
  on public.user_kit_progress
  for select
  to authenticated
  using (profile_id = auth.uid());

drop policy if exists user_kit_progress_owner_update on public.user_kit_progress;
create policy user_kit_progress_owner_update
  on public.user_kit_progress
  for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- Inserts go through service role (activation API) so redemption_count stays consistent.

-- ---------------------------------------------------------------------------
-- 4) Atomic redeem RPC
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

  -- Already unlocked all slugs for this profile? Re-open without burning another redemption.
  select exists (
    select 1
    from unnest(v_row.product_slugs) as s(slug)
    where not exists (
      select 1 from public.user_kit_progress ukp
      where ukp.profile_id = p_profile_id and ukp.product_slug = s.slug
    )
  ) into v_new_redemption;

  -- v_new_redemption true means at least one slug still missing → this is a fresh unlock
  if v_new_redemption then
    if v_row.max_redemptions is not null
       and v_row.redemption_count >= v_row.max_redemptions then
      return jsonb_build_object(
        'ok', false,
        'error', 'Bu aktivasyon kodunun kullanım hakkı dolmuş.'
      );
    end if;

    update public.activation_codes
    set redemption_count = redemption_count + 1
    where id = v_row.id;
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
    'unlockedBundleChildren', cardinality(v_unlocked) > 1
  );
end;
$$;

revoke all on function public.redeem_activation_code(text, uuid) from public;
grant execute on function public.redeem_activation_code(text, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 5) Demo seed (unlimited redemptions for classroom / QA)
-- ---------------------------------------------------------------------------
insert into public.activation_codes (code, product_slugs, max_redemptions, note)
select
  'D2P-DEMO-STEM',
  array['d2p-stem-kesif-kiti'],
  null,
  'Demo / QA — sınırsız kullanım'
where not exists (
  select 1 from public.activation_codes where upper(code) = 'D2P-DEMO-STEM'
);
