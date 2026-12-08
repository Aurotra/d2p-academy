-- D2P Academy | Migration 097
-- Fennec Duko Hybrid STEM Academy: orders, curriculum, week locks, RLS,
-- shadow FNK event isolation, auto-certificate RPC (service_role only).

-- ---------------------------------------------------------------------------
-- 0) Programs + shadow event flag
-- ---------------------------------------------------------------------------
insert into public.programs (program_code, name, duration_weeks, duration_hours, is_active)
values ('FNK', 'Fennec Duko Hibrit Atölye', 4, 8, true)
on conflict (program_code) do update
set
  name = excluded.name,
  duration_weeks = excluded.duration_weeks,
  duration_hours = excluded.duration_hours,
  is_active = true;

alter table public.events
  add column if not exists is_hybrid_kit_shadow boolean not null default false;

comment on column public.events.is_hybrid_kit_shadow is
  'Internal kit/course shadow event; hidden from public listings; enroll only via FNK payment finalize.';

create index if not exists events_hybrid_kit_shadow_idx
  on public.events (is_hybrid_kit_shadow)
  where is_hybrid_kit_shadow = true;

drop policy if exists "events_select_published_public" on public.events;
create policy "events_select_published_public"
on public.events
for select
to anon, authenticated
using (
  status = 'published'::public.event_status
  and is_hybrid_kit_shadow = false
);

-- ---------------------------------------------------------------------------
-- 1) Curriculum tables
-- ---------------------------------------------------------------------------
create table if not exists public.fennec_courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  shadow_event_id uuid references public.events (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint fennec_courses_slug_not_blank check (char_length(trim(slug)) > 0),
  constraint fennec_courses_title_not_blank check (char_length(trim(title)) > 0)
);

create table if not exists public.fennec_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.fennec_courses (id) on delete cascade,
  week_number integer not null check (week_number between 1 and 4),
  sort_order integer not null check (sort_order > 0),
  title text not null,
  booklet_pages text not null default '',
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint fennec_lessons_title_not_blank check (char_length(trim(title)) > 0),
  constraint fennec_lessons_course_week_sort_uidx unique (course_id, week_number, sort_order)
);

create index if not exists fennec_lessons_course_week_idx
  on public.fennec_lessons (course_id, week_number, sort_order);

create table if not exists public.lesson_videos (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null unique references public.fennec_lessons (id) on delete cascade,
  youtube_video_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint lesson_videos_youtube_id_not_blank check (char_length(trim(youtube_video_id)) > 0)
);

create table if not exists public.lesson_checklist_items (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.fennec_lessons (id) on delete cascade,
  sort_order integer not null check (sort_order > 0),
  label text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint lesson_checklist_items_label_not_blank check (char_length(trim(label)) > 0),
  constraint lesson_checklist_items_lesson_sort_uidx unique (lesson_id, sort_order)
);

-- ---------------------------------------------------------------------------
-- 2) Orders
-- ---------------------------------------------------------------------------
create table if not exists public.fennec_kit_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete restrict,
  enrollment_id uuid references public.enrollments (id) on delete set null,
  course_id uuid not null references public.fennec_courses (id) on delete restrict,
  kit_variant text not null
    check (kit_variant in ('standard', 'pro_3d_pen')),
  amount_try_cents integer not null check (amount_try_cents > 0),
  currency text not null default 'TRY',
  payment_status text not null default 'pending'
    check (
      payment_status in (
        'pending',
        'paid',
        'failed',
        'refunded',
        'cancelled',
        'admin_review'
      )
    ),
  access_granted boolean not null default false,
  shipping_status text not null default 'preparing'
    check (shipping_status in ('preparing', 'shipped', 'delivered')),
  shipping_recipient_name text not null default '',
  shipping_phone text not null default '',
  shipping_city text not null default '',
  shipping_district text not null default '',
  shipping_address text not null default '',
  shipping_postal_code text,
  billing_full_name text not null default '',
  billing_address text not null default '',
  billing_tc_no text not null default '11111111111',
  cargo_company text,
  cargo_tracking_code text,
  provider text not null default 'paytr',
  provider_conversation_id text,
  provider_token text,
  provider_payment_id text,
  provider_raw jsonb,
  paid_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  refunded_at timestamptz,
  admin_note text,
  -- consent audit (mesafeli / ön bilgilendirme / KVKK) — filled at checkout
  distance_sales_accepted_at timestamptz,
  distance_sales_ip text,
  distance_sales_version text,
  pre_information_accepted_at timestamptz,
  pre_information_ip text,
  pre_information_version text,
  kvkk_accepted_at timestamptz,
  kvkk_ip text,
  kvkk_version text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint fennec_kit_orders_order_number_not_blank check (char_length(trim(order_number)) > 0)
);

create unique index if not exists fennec_kit_orders_order_number_uidx
  on public.fennec_kit_orders (order_number);

create unique index if not exists fennec_kit_orders_provider_conversation_uidx
  on public.fennec_kit_orders (provider, provider_conversation_id)
  where provider_conversation_id is not null;

-- Single active paid+access seat per student for this course line of business
create unique index if not exists fennec_kit_orders_one_active_per_student_uidx
  on public.fennec_kit_orders (student_id)
  where payment_status = 'paid' and access_granted = true;

create index if not exists fennec_kit_orders_buyer_idx on public.fennec_kit_orders (buyer_id);
create index if not exists fennec_kit_orders_student_idx on public.fennec_kit_orders (student_id);
create index if not exists fennec_kit_orders_payment_status_idx on public.fennec_kit_orders (payment_status);

comment on table public.fennec_kit_orders is
  'Fennec Duko kit + hybrid academy orders; separate from store_orders.';

-- ---------------------------------------------------------------------------
-- 3) Progress tables
-- ---------------------------------------------------------------------------
create table if not exists public.fennec_course_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.fennec_courses (id) on delete cascade,
  order_id uuid not null references public.fennec_kit_orders (id) on delete cascade,
  enrollment_id uuid references public.enrollments (id) on delete set null,
  pre_test_completed_at timestamptz,
  post_test_completed_at timestamptz,
  certificate_issued_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint fennec_course_progress_student_course_uidx unique (student_id, course_id),
  constraint fennec_course_progress_order_uidx unique (order_id)
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.fennec_lessons (id) on delete cascade,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint lesson_progress_student_lesson_uidx unique (student_id, lesson_id),
  constraint lesson_progress_completed_at_check check (
    is_completed = false or completed_at is not null
  )
);

create table if not exists public.lesson_checklist_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  checklist_item_id uuid not null references public.lesson_checklist_items (id) on delete cascade,
  checked_at timestamptz not null default timezone('utc', now()),
  constraint lesson_checklist_progress_student_item_uidx unique (student_id, checklist_item_id)
);

-- ---------------------------------------------------------------------------
-- 4) Access + unlock helpers
-- ---------------------------------------------------------------------------
create or replace function public.fennec_student_has_active_access(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.fennec_kit_orders o
    where o.student_id = p_student_id
      and o.payment_status = 'paid'
      and o.access_granted = true
  );
$$;

create or replace function public.fennec_auth_can_access_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin()
    or auth.uid() = p_student_id
    or exists (
      select 1
      from public.profiles p
      where p.id = p_student_id
        and p.parent_id = auth.uid()
    )
    or exists (
      select 1
      from public.fennec_kit_orders o
      where o.student_id = p_student_id
        and o.buyer_id = auth.uid()
        and o.payment_status = 'paid'
        and o.access_granted = true
    );
$$;

create or replace function public.is_lesson_checklists_complete(
  p_student_id uuid,
  p_lesson_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1 from public.lesson_checklist_items i where i.lesson_id = p_lesson_id
    )
    and not exists (
      select 1
      from public.lesson_checklist_items i
      left join public.lesson_checklist_progress p
        on p.checklist_item_id = i.id
       and p.student_id = p_student_id
      where i.lesson_id = p_lesson_id
        and p.id is null
    );
$$;

create or replace function public.is_fennec_week_complete(
  p_student_id uuid,
  p_course_id uuid,
  p_week_number integer
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.fennec_lessons l
      where l.course_id = p_course_id
        and l.week_number = p_week_number
    )
    and not exists (
      select 1
      from public.fennec_lessons l
      left join public.lesson_progress lp
        on lp.lesson_id = l.id
       and lp.student_id = p_student_id
       and lp.is_completed = true
      where l.course_id = p_course_id
        and l.week_number = p_week_number
        and (
          lp.id is null
          or not public.is_lesson_checklists_complete(p_student_id, l.id)
        )
    );
$$;

create or replace function public.is_week_unlocked(
  p_student_id uuid,
  p_course_id uuid,
  p_week_number integer
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_pre_done boolean;
begin
  if p_week_number < 1 or p_week_number > 4 then
    return false;
  end if;

  if not public.fennec_student_has_active_access(p_student_id) then
    return false;
  end if;

  select (cp.pre_test_completed_at is not null)
  into v_pre_done
  from public.fennec_course_progress cp
  where cp.student_id = p_student_id
    and cp.course_id = p_course_id;

  if not coalesce(v_pre_done, false) then
    return false;
  end if;

  if p_week_number = 1 then
    return true;
  end if;

  return public.is_fennec_week_complete(p_student_id, p_course_id, p_week_number - 1);
end;
$$;

revoke all on function public.fennec_student_has_active_access(uuid) from public;
revoke all on function public.fennec_auth_can_access_student(uuid) from public;
revoke all on function public.is_lesson_checklists_complete(uuid, uuid) from public;
revoke all on function public.is_fennec_week_complete(uuid, uuid, integer) from public;
revoke all on function public.is_week_unlocked(uuid, uuid, integer) from public;

grant execute on function public.fennec_student_has_active_access(uuid) to authenticated, service_role;
grant execute on function public.fennec_auth_can_access_student(uuid) to authenticated, service_role;
grant execute on function public.is_lesson_checklists_complete(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_fennec_week_complete(uuid, uuid, integer) to authenticated, service_role;
grant execute on function public.is_week_unlocked(uuid, uuid, integer) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5) Write-protection triggers
-- ---------------------------------------------------------------------------
create or replace function public.trg_lesson_checklist_progress_week_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lesson_id uuid;
  v_course_id uuid;
  v_week integer;
begin
  select i.lesson_id, l.course_id, l.week_number
  into v_lesson_id, v_course_id, v_week
  from public.lesson_checklist_items i
  join public.fennec_lessons l on l.id = i.lesson_id
  where i.id = new.checklist_item_id;

  if v_lesson_id is null then
    raise exception 'Kontrol listesi maddesi bulunamadı.';
  end if;

  if not public.is_week_unlocked(new.student_id, v_course_id, v_week) then
    raise exception 'Bu haftanın kontrol listesi henüz kilitli.';
  end if;

  return new;
end;
$$;

drop trigger if exists lesson_checklist_progress_week_guard on public.lesson_checklist_progress;
create trigger lesson_checklist_progress_week_guard
before insert or update on public.lesson_checklist_progress
for each row
execute function public.trg_lesson_checklist_progress_week_guard();

create or replace function public.trg_lesson_progress_complete_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_course_id uuid;
  v_week integer;
begin
  select l.course_id, l.week_number
  into v_course_id, v_week
  from public.fennec_lessons l
  where l.id = new.lesson_id;

  if v_course_id is null then
    raise exception 'Ders bulunamadı.';
  end if;

  if not public.is_week_unlocked(new.student_id, v_course_id, v_week) then
    raise exception 'Bu haftanın dersi henüz kilitli.';
  end if;

  if new.is_completed = true
     and not public.is_lesson_checklists_complete(new.student_id, new.lesson_id) then
    raise exception 'Tüm kontrol listesi maddeleri işaretlenmeden ders tamamlanamaz.';
  end if;

  if new.is_completed = true and new.completed_at is null then
    new.completed_at := timezone('utc', now());
  end if;

  if new.is_completed = false then
    new.completed_at := null;
  end if;

  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists lesson_progress_complete_guard on public.lesson_progress;
create trigger lesson_progress_complete_guard
before insert or update on public.lesson_progress
for each row
execute function public.trg_lesson_progress_complete_guard();

-- Pre/post test stamps: block direct client updates (service_role bypasses via GUC)
create or replace function public.trg_fennec_course_progress_test_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
     and (
       new.pre_test_completed_at is distinct from old.pre_test_completed_at
       or new.post_test_completed_at is distinct from old.post_test_completed_at
       or new.certificate_issued_at is distinct from old.certificate_issued_at
     )
     and coalesce(current_setting('fennec.allow_progress_test_write', true), '') is distinct from 'on'
  then
    raise exception 'Ön/Son test veya sertifika alanları yalnızca sunucu tarafından güncellenebilir.';
  end if;

  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists fennec_course_progress_test_guard on public.fennec_course_progress;
create trigger fennec_course_progress_test_guard
before update on public.fennec_course_progress
for each row
execute function public.trg_fennec_course_progress_test_guard();

-- ---------------------------------------------------------------------------
-- 6) Shadow enrollment helpers (service_role only)
-- ---------------------------------------------------------------------------
create or replace function public.ensure_fennec_kit_enrollment(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.fennec_kit_orders%rowtype;
  v_event_id uuid;
  v_enrollment_id uuid;
  v_existing_status public.enrollment_status;
begin
  select * into v_order
  from public.fennec_kit_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'FNK siparişi bulunamadı.';
  end if;

  if v_order.payment_status is distinct from 'paid' or v_order.access_granted is not true then
    raise exception 'FNK kaydı yalnızca ödenmiş ve erişimi açık sipariş için açılır.';
  end if;

  select c.shadow_event_id
  into v_event_id
  from public.fennec_courses c
  where c.id = v_order.course_id;

  if v_event_id is null then
    raise exception 'FNK gölge etkinliği tanımlı değil.';
  end if;

  perform set_config('fennec.allow_shadow_enroll', 'on', true);

  select en.id, en.status
  into v_enrollment_id, v_existing_status
  from public.enrollments en
  where en.user_id = v_order.student_id
    and en.event_id = v_event_id
  for update;

  if v_enrollment_id is null then
    insert into public.enrollments (user_id, event_id, status, enrollment_source)
    values (
      v_order.student_id,
      v_event_id,
      'registered'::public.enrollment_status,
      'parent'
    )
    returning id into v_enrollment_id;
  elsif v_existing_status in (
    'cancelled'::public.enrollment_status,
    'no_show'::public.enrollment_status,
    'pending_payment'::public.enrollment_status
  ) then
    update public.enrollments
    set status = 'registered'::public.enrollment_status,
        enrollment_source = 'parent',
        completed_at = null,
        updated_at = timezone('utc', now())
    where id = v_enrollment_id;
  end if;

  update public.fennec_kit_orders
  set enrollment_id = v_enrollment_id,
      updated_at = timezone('utc', now())
  where id = p_order_id;

  insert into public.fennec_course_progress (
    student_id, course_id, order_id, enrollment_id
  )
  values (
    v_order.student_id, v_order.course_id, p_order_id, v_enrollment_id
  )
  on conflict (student_id, course_id) do update
  set order_id = excluded.order_id,
      enrollment_id = excluded.enrollment_id,
      updated_at = timezone('utc', now());

  return v_enrollment_id;
end;
$$;

create or replace function public.revoke_fennec_kit_access(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.fennec_kit_orders%rowtype;
begin
  select * into v_order
  from public.fennec_kit_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'FNK siparişi bulunamadı.';
  end if;

  update public.fennec_kit_orders
  set access_granted = false,
      payment_status = case
        when payment_status = 'paid' then 'refunded'
        else payment_status
      end,
      refunded_at = coalesce(refunded_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  where id = p_order_id;

  if v_order.enrollment_id is not null then
    update public.enrollments
    set status = 'cancelled'::public.enrollment_status,
        updated_at = timezone('utc', now())
    where id = v_order.enrollment_id
      and status is distinct from 'cancelled'::public.enrollment_status;
  end if;
end;
$$;

create or replace function public.mark_fennec_pre_test_complete(
  p_student_id uuid,
  p_course_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.fennec_student_has_active_access(p_student_id) then
    raise exception 'Aktif FNK erişimi yok.';
  end if;

  perform set_config('fennec.allow_progress_test_write', 'on', true);

  update public.fennec_course_progress
  set pre_test_completed_at = coalesce(pre_test_completed_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  where student_id = p_student_id
    and course_id = p_course_id;

  if not found then
    raise exception 'FNK ilerleme kaydı bulunamadı.';
  end if;

  update public.enrollments e
  set pre_test_completed_at = coalesce(e.pre_test_completed_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  from public.fennec_course_progress cp
  where cp.student_id = p_student_id
    and cp.course_id = p_course_id
    and e.id = cp.enrollment_id;
end;
$$;

create or replace function public.mark_fennec_post_test_complete(
  p_student_id uuid,
  p_course_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.fennec_student_has_active_access(p_student_id) then
    raise exception 'Aktif FNK erişimi yok.';
  end if;

  if not (
    public.is_fennec_week_complete(p_student_id, p_course_id, 1)
    and public.is_fennec_week_complete(p_student_id, p_course_id, 2)
    and public.is_fennec_week_complete(p_student_id, p_course_id, 3)
    and public.is_fennec_week_complete(p_student_id, p_course_id, 4)
  ) then
    raise exception 'Tüm haftalar tamamlanmadan son test işaretlenemez.';
  end if;

  perform set_config('fennec.allow_progress_test_write', 'on', true);

  update public.fennec_course_progress
  set post_test_completed_at = coalesce(post_test_completed_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  where student_id = p_student_id
    and course_id = p_course_id;

  if not found then
    raise exception 'FNK ilerleme kaydı bulunamadı.';
  end if;

  update public.enrollments e
  set post_test_completed_at = coalesce(e.post_test_completed_at, timezone('utc', now())),
      post_test_unlocked_at = coalesce(e.post_test_unlocked_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  from public.fennec_course_progress cp
  where cp.student_id = p_student_id
    and cp.course_id = p_course_id
    and e.id = cp.enrollment_id;
end;
$$;

revoke all on function public.ensure_fennec_kit_enrollment(uuid) from public;
revoke all on function public.revoke_fennec_kit_access(uuid) from public;
revoke all on function public.mark_fennec_pre_test_complete(uuid, uuid) from public;
revoke all on function public.mark_fennec_post_test_complete(uuid, uuid) from public;

grant execute on function public.ensure_fennec_kit_enrollment(uuid) to service_role;
grant execute on function public.revoke_fennec_kit_access(uuid) to service_role;
grant execute on function public.mark_fennec_pre_test_complete(uuid, uuid) to service_role;
grant execute on function public.mark_fennec_post_test_complete(uuid, uuid) to service_role;

-- Block direct enrollment inserts into shadow events unless GUC is set
create or replace function public.trg_enrollments_block_shadow_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shadow boolean;
begin
  select e.is_hybrid_kit_shadow into v_shadow
  from public.events e
  where e.id = new.event_id;

  if coalesce(v_shadow, false)
     and coalesce(current_setting('fennec.allow_shadow_enroll', true), '') is distinct from 'on'
  then
    raise exception 'Gölge FNK etkinliğine doğrudan kayıt açılamaz.';
  end if;

  return new;
end;
$$;

drop trigger if exists enrollments_block_shadow_event on public.enrollments;
create trigger enrollments_block_shadow_event
before insert or update of event_id, status on public.enrollments
for each row
execute function public.trg_enrollments_block_shadow_event();

-- ---------------------------------------------------------------------------
-- 7) Auto FNK certificate (service_role only; does not call issue_certificate)
-- ---------------------------------------------------------------------------
create or replace function public.try_auto_issue_fnk_certificate(p_student_id uuid)
returns public.certificates
language plpgsql
security definer
set search_path = public
as $$
declare
  v_progress public.fennec_course_progress%rowtype;
  v_enrollment public.enrollments%rowtype;
  v_event public.events%rowtype;
  v_certificate public.certificates%rowtype;
  v_existing public.certificates%rowtype;
  v_code text;
  v_course_id uuid;
begin
  if not public.fennec_student_has_active_access(p_student_id) then
    raise exception 'Aktif FNK erişimi yok.';
  end if;

  select cp.*
  into v_progress
  from public.fennec_course_progress cp
  join public.fennec_kit_orders o on o.id = cp.order_id
  where cp.student_id = p_student_id
    and o.payment_status = 'paid'
    and o.access_granted = true
  order by cp.updated_at desc
  limit 1
  for update of cp;

  if not found then
    raise exception 'FNK ilerleme kaydı bulunamadı.';
  end if;

  v_course_id := v_progress.course_id;

  if v_progress.pre_test_completed_at is null then
    raise exception 'Ön test tamamlanmadan sertifika verilemez.';
  end if;

  if not (
    public.is_fennec_week_complete(p_student_id, v_course_id, 1)
    and public.is_fennec_week_complete(p_student_id, v_course_id, 2)
    and public.is_fennec_week_complete(p_student_id, v_course_id, 3)
    and public.is_fennec_week_complete(p_student_id, v_course_id, 4)
  ) then
    raise exception 'Tüm haftalar ve kontrol listeleri tamamlanmadan sertifika verilemez.';
  end if;

  if v_progress.post_test_completed_at is null then
    raise exception 'Son test tamamlanmadan sertifika verilemez.';
  end if;

  if v_progress.enrollment_id is null then
    raise exception 'FNK enrollment eksik.';
  end if;

  select * into v_enrollment
  from public.enrollments
  where id = v_progress.enrollment_id
  for update;

  if not found then
    raise exception 'FNK enrollment bulunamadı.';
  end if;

  select * into v_event
  from public.events
  where id = v_enrollment.event_id;

  if not found
     or upper(coalesce(v_event.program_code, '')) is distinct from 'FNK'
     or v_event.is_hybrid_kit_shadow is not true then
    raise exception 'Kayıt FNK gölge etkinliğine ait değil.';
  end if;

  select * into v_existing
  from public.certificates
  where enrollment_id = v_enrollment.id
  for update;

  if found and v_existing.status = 'active'::public.certificate_status then
    return v_existing;
  end if;

  if found then
    perform public.reclaim_certificate_sequence(v_existing.certificate_code);
    delete from public.certificates where id = v_existing.id;
  end if;

  if nullif(trim(v_enrollment.student_code), '') is not null then
    v_code := upper(trim(v_enrollment.student_code));
  else
    v_code := public.generate_certificate_code('FNK', timezone('utc', now()));
    update public.enrollments
    set student_code = v_code,
        updated_at = timezone('utc', now())
    where id = v_enrollment.id;
  end if;

  update public.enrollments
  set status = 'completed'::public.enrollment_status,
      completed_at = coalesce(completed_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  where id = v_enrollment.id
    and status is distinct from 'completed'::public.enrollment_status;

  insert into public.certificates (
    certificate_code,
    user_id,
    event_id,
    enrollment_id
  )
  values (
    v_code,
    v_enrollment.user_id,
    v_enrollment.event_id,
    v_enrollment.id
  )
  returning * into v_certificate;

  perform set_config('fennec.allow_progress_test_write', 'on', true);
  update public.fennec_course_progress
  set certificate_issued_at = coalesce(certificate_issued_at, timezone('utc', now())),
      updated_at = timezone('utc', now())
  where id = v_progress.id;

  return v_certificate;
end;
$$;

revoke all on function public.try_auto_issue_fnk_certificate(uuid) from public;
grant execute on function public.try_auto_issue_fnk_certificate(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 8) Hardening reserve_event_enrollment against shadow events
-- ---------------------------------------------------------------------------
create or replace function public.reserve_event_enrollment(
  p_event_id uuid,
  p_user_id uuid,
  p_target_status public.enrollment_status default 'registered'::public.enrollment_status,
  p_enrollment_source text default 'unknown_legacy'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_capacity integer;
  v_is_shadow boolean;
  v_existing_id uuid;
  v_existing_status public.enrollment_status;
  v_hold_count integer;
  v_user_holds boolean := false;
  v_enrollment_id uuid;
  v_source text;
  v_has_paid boolean := false;
begin
  v_source := coalesce(nullif(trim(p_enrollment_source), ''), 'unknown_legacy');
  if v_source not in ('parent', 'self', 'admin_manual', 'unknown_legacy') then
    return jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_SOURCE',
      'error_message', 'Geçersiz kayıt kaynağı.'
    );
  end if;

  if p_target_status is distinct from 'registered'::public.enrollment_status
     and p_target_status is distinct from 'pending_payment'::public.enrollment_status then
    return jsonb_build_object(
      'ok', false,
      'error_code', 'INVALID_STATUS',
      'error_message', 'Geçersiz kayıt durumu.'
    );
  end if;

  if not public.is_event_participant_profile(p_user_id) then
    return jsonb_build_object(
      'ok', false,
      'error_code', 'NOT_PARTICIPANT',
      'error_message', 'Etkinliğe yalnızca kullanıcı adlı öğrenci hesapları kaydolabilir.'
    );
  end if;

  select e.max_capacity, e.is_hybrid_kit_shadow
  into v_max_capacity, v_is_shadow
  from public.events e
  where e.id = p_event_id
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'error_code', 'EVENT_NOT_FOUND',
      'error_message', 'Etkinlik bulunamadı.'
    );
  end if;

  if coalesce(v_is_shadow, false) then
    return jsonb_build_object(
      'ok', false,
      'error_code', 'SHADOW_EVENT',
      'error_message', 'Bu etkinliğe doğrudan kayıt açılamaz.'
    );
  end if;

  select en.id, en.status
  into v_existing_id, v_existing_status
  from public.enrollments en
  where en.user_id = p_user_id
    and en.event_id = p_event_id
  for update;

  if v_existing_id is not null then
    if v_existing_status in (
      'registered'::public.enrollment_status,
      'attended'::public.enrollment_status,
      'completed'::public.enrollment_status
    ) then
      if p_target_status = 'pending_payment'::public.enrollment_status then
        select exists (
          select 1
          from public.payments pay
          where pay.enrollment_id = v_existing_id
            and pay.status = 'paid'
        )
        into v_has_paid;

        if not v_has_paid then
          update public.enrollments
          set status = 'pending_payment'::public.enrollment_status,
              enrollment_source = v_source,
              completed_at = null,
              updated_at = timezone('utc', now())
          where id = v_existing_id;

          return jsonb_build_object(
            'ok', true,
            'enrollment_id', v_existing_id,
            'already_enrolled', false,
            'revived', true,
            'status', 'pending_payment'
          );
        end if;
      end if;

      return jsonb_build_object(
        'ok', true,
        'enrollment_id', v_existing_id,
        'already_enrolled', true,
        'revived', false,
        'status', v_existing_status::text
      );
    end if;

    if v_existing_status = 'pending_payment'::public.enrollment_status then
      v_user_holds := true;
      if p_target_status = 'pending_payment'::public.enrollment_status then
        update public.enrollments
        set enrollment_source = v_source,
            updated_at = timezone('utc', now())
        where id = v_existing_id
          and enrollment_source is distinct from v_source;

        return jsonb_build_object(
          'ok', true,
          'enrollment_id', v_existing_id,
          'already_enrolled', false,
          'revived', false,
          'status', 'pending_payment'
        );
      end if;

      update public.enrollments
      set status = 'registered'::public.enrollment_status,
          enrollment_source = v_source,
          completed_at = null,
          updated_at = timezone('utc', now())
      where id = v_existing_id;

      return jsonb_build_object(
        'ok', true,
        'enrollment_id', v_existing_id,
        'already_enrolled', false,
        'revived', true,
        'status', 'registered'
      );
    end if;
  end if;

  select count(*)::integer
  into v_hold_count
  from public.enrollments en
  join public.profiles p on p.id = en.user_id
  where en.event_id = p_event_id
    and en.status in (
      'pending_payment'::public.enrollment_status,
      'registered'::public.enrollment_status,
      'attended'::public.enrollment_status,
      'completed'::public.enrollment_status
    )
    and p.role = 'student'::public.user_role
    and nullif(trim(p.username), '') is not null;

  if not v_user_holds
     and v_max_capacity is not null
     and v_max_capacity > 0
     and v_hold_count >= v_max_capacity then
    return jsonb_build_object(
      'ok', false,
      'error_code', 'CAPACITY_FULL',
      'error_message', format('Bu etkinliğin kontenjanı dolu (%s kişi).', v_max_capacity)
    );
  end if;

  if v_existing_id is not null then
    update public.enrollments
    set status = p_target_status,
        enrollment_source = v_source,
        completed_at = null,
        updated_at = timezone('utc', now())
    where id = v_existing_id
    returning id into v_enrollment_id;

    return jsonb_build_object(
      'ok', true,
      'enrollment_id', v_enrollment_id,
      'already_enrolled', false,
      'revived', true,
      'status', p_target_status::text
    );
  end if;

  insert into public.enrollments (user_id, event_id, status, enrollment_source)
  values (p_user_id, p_event_id, p_target_status, v_source)
  returning id into v_enrollment_id;

  return jsonb_build_object(
    'ok', true,
    'enrollment_id', v_enrollment_id,
    'already_enrolled', false,
    'revived', false,
    'status', p_target_status::text
  );
exception
  when unique_violation then
    select en.id, en.status
    into v_existing_id, v_existing_status
    from public.enrollments en
    where en.user_id = p_user_id
      and en.event_id = p_event_id;

    if v_existing_id is not null
       and v_existing_status in (
         'cancelled'::public.enrollment_status,
         'no_show'::public.enrollment_status
       ) then
      update public.enrollments
      set status = p_target_status,
          enrollment_source = v_source,
          completed_at = null,
          updated_at = timezone('utc', now())
      where id = v_existing_id
      returning id into v_enrollment_id;

      return jsonb_build_object(
        'ok', true,
        'enrollment_id', v_enrollment_id,
        'already_enrolled', false,
        'revived', true,
        'status', p_target_status::text
      );
    end if;

    if v_existing_id is not null
       and v_existing_status in (
         'registered'::public.enrollment_status,
         'attended'::public.enrollment_status,
         'completed'::public.enrollment_status
       )
       and p_target_status = 'pending_payment'::public.enrollment_status
       and not exists (
         select 1
         from public.payments pay
         where pay.enrollment_id = v_existing_id
           and pay.status = 'paid'
       ) then
      update public.enrollments
      set status = 'pending_payment'::public.enrollment_status,
          enrollment_source = v_source,
          completed_at = null,
          updated_at = timezone('utc', now())
      where id = v_existing_id
      returning id into v_enrollment_id;

      return jsonb_build_object(
        'ok', true,
        'enrollment_id', v_enrollment_id,
        'already_enrolled', false,
        'revived', true,
        'status', 'pending_payment'
      );
    end if;

    if v_existing_id is not null
       and v_existing_status in (
         'registered'::public.enrollment_status,
         'attended'::public.enrollment_status,
         'completed'::public.enrollment_status,
         'pending_payment'::public.enrollment_status
       ) then
      return jsonb_build_object(
        'ok', true,
        'enrollment_id', v_existing_id,
        'already_enrolled', v_existing_status is distinct from 'pending_payment'::public.enrollment_status
          or p_target_status is distinct from 'pending_payment'::public.enrollment_status,
        'revived', false,
        'status', v_existing_status::text
      );
    end if;

    return jsonb_build_object(
      'ok', false,
      'error_code', 'CONFLICT',
      'error_message', 'Kayıt oluşturulamadı.'
    );
end;
$$;

-- ---------------------------------------------------------------------------
-- 9) RLS
-- ---------------------------------------------------------------------------
alter table public.fennec_courses enable row level security;
alter table public.fennec_lessons enable row level security;
alter table public.lesson_videos enable row level security;
alter table public.lesson_checklist_items enable row level security;
alter table public.fennec_kit_orders enable row level security;
alter table public.fennec_course_progress enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.lesson_checklist_progress enable row level security;

-- Curriculum metadata readable when user has any active FNK access (parent/child/admin)
drop policy if exists fennec_courses_select on public.fennec_courses;
create policy fennec_courses_select
on public.fennec_courses for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.fennec_kit_orders o
    where o.course_id = fennec_courses.id
      and o.payment_status = 'paid'
      and o.access_granted = true
      and (
        o.buyer_id = auth.uid()
        or o.student_id = auth.uid()
        or exists (
          select 1 from public.profiles p
          where p.id = o.student_id and p.parent_id = auth.uid()
        )
      )
  )
);

drop policy if exists fennec_courses_admin_all on public.fennec_courses;
create policy fennec_courses_admin_all
on public.fennec_courses for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists fennec_lessons_select on public.fennec_lessons;
create policy fennec_lessons_select
on public.fennec_lessons for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.fennec_kit_orders o
    where o.course_id = fennec_lessons.course_id
      and o.payment_status = 'paid'
      and o.access_granted = true
      and (
        o.buyer_id = auth.uid()
        or o.student_id = auth.uid()
        or exists (
          select 1 from public.profiles p
          where p.id = o.student_id and p.parent_id = auth.uid()
        )
      )
  )
);

drop policy if exists fennec_lessons_admin_all on public.fennec_lessons;
create policy fennec_lessons_admin_all
on public.fennec_lessons for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- CRITICAL: youtube ids only when week unlocked for an accessible student
drop policy if exists lesson_videos_select_unlocked on public.lesson_videos;
create policy lesson_videos_select_unlocked
on public.lesson_videos for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.fennec_lessons l
    join public.fennec_kit_orders o on o.course_id = l.course_id
    where l.id = lesson_videos.lesson_id
      and o.payment_status = 'paid'
      and o.access_granted = true
      and (
        o.buyer_id = auth.uid()
        or o.student_id = auth.uid()
        or exists (
          select 1 from public.profiles p
          where p.id = o.student_id and p.parent_id = auth.uid()
        )
      )
      and public.is_week_unlocked(o.student_id, l.course_id, l.week_number)
  )
);

drop policy if exists lesson_videos_admin_all on public.lesson_videos;
create policy lesson_videos_admin_all
on public.lesson_videos for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists lesson_checklist_items_select on public.lesson_checklist_items;
create policy lesson_checklist_items_select
on public.lesson_checklist_items for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.fennec_lessons l
    join public.fennec_kit_orders o on o.course_id = l.course_id
    where l.id = lesson_checklist_items.lesson_id
      and o.payment_status = 'paid'
      and o.access_granted = true
      and (
        o.buyer_id = auth.uid()
        or o.student_id = auth.uid()
        or exists (
          select 1 from public.profiles p
          where p.id = o.student_id and p.parent_id = auth.uid()
        )
      )
  )
);

drop policy if exists lesson_checklist_items_admin_all on public.lesson_checklist_items;
create policy lesson_checklist_items_admin_all
on public.lesson_checklist_items for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists fennec_kit_orders_select_own on public.fennec_kit_orders;
create policy fennec_kit_orders_select_own
on public.fennec_kit_orders for select to authenticated
using (
  public.is_admin()
  or buyer_id = auth.uid()
  or student_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = student_id and p.parent_id = auth.uid()
  )
);

drop policy if exists fennec_kit_orders_admin_all on public.fennec_kit_orders;
create policy fennec_kit_orders_admin_all
on public.fennec_kit_orders for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Buyers cannot insert/update orders via client RLS; checkout uses service role.
drop policy if exists fennec_course_progress_select_own on public.fennec_course_progress;
create policy fennec_course_progress_select_own
on public.fennec_course_progress for select to authenticated
using (public.fennec_auth_can_access_student(student_id));

drop policy if exists fennec_course_progress_admin_all on public.fennec_course_progress;
create policy fennec_course_progress_admin_all
on public.fennec_course_progress for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists lesson_progress_select_own on public.lesson_progress;
create policy lesson_progress_select_own
on public.lesson_progress for select to authenticated
using (public.fennec_auth_can_access_student(student_id));

drop policy if exists lesson_progress_write_own on public.lesson_progress;
create policy lesson_progress_write_own
on public.lesson_progress for insert to authenticated
with check (public.fennec_auth_can_access_student(student_id));

drop policy if exists lesson_progress_update_own on public.lesson_progress;
create policy lesson_progress_update_own
on public.lesson_progress for update to authenticated
using (public.fennec_auth_can_access_student(student_id))
with check (public.fennec_auth_can_access_student(student_id));

drop policy if exists lesson_progress_admin_all on public.lesson_progress;
create policy lesson_progress_admin_all
on public.lesson_progress for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists lesson_checklist_progress_select_own on public.lesson_checklist_progress;
create policy lesson_checklist_progress_select_own
on public.lesson_checklist_progress for select to authenticated
using (public.fennec_auth_can_access_student(student_id));

drop policy if exists lesson_checklist_progress_write_own on public.lesson_checklist_progress;
create policy lesson_checklist_progress_write_own
on public.lesson_checklist_progress for insert to authenticated
with check (public.fennec_auth_can_access_student(student_id));

drop policy if exists lesson_checklist_progress_delete_own on public.lesson_checklist_progress;
create policy lesson_checklist_progress_delete_own
on public.lesson_checklist_progress for delete to authenticated
using (public.fennec_auth_can_access_student(student_id));

drop policy if exists lesson_checklist_progress_admin_all on public.lesson_checklist_progress;
create policy lesson_checklist_progress_admin_all
on public.lesson_checklist_progress for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 10) Shadow FNK event + course shell (lessons/videos seeded in stage 5)
-- ---------------------------------------------------------------------------
insert into public.events (
  id,
  title,
  slug,
  description,
  event_type,
  start_at,
  end_at,
  location_name,
  is_online,
  max_capacity,
  status,
  program_code,
  payment_mode,
  is_paid,
  price_try_cents,
  is_hybrid_kit_shadow
)
values (
  'f01ec001-d00a-4f00-a001-000000000001',
  'Fennec Duko Hibrit Atölye (İç Sistem)',
  'fennec-duko-hibrit-atolyesi-internal',
  'Gölge etkinlik — yalnızca kit satın alma sonrası sunucu kaydı. Genel listelerde görünmez.',
  'maker_workshop',
  timezone('utc', now()),
  timezone('utc', now()) + interval '10 years',
  'Hibrit / Ev',
  true,
  null,
  'published',
  'FNK',
  'external',
  false,
  0,
  true
)
on conflict (id) do update
set
  title = excluded.title,
  slug = excluded.slug,
  program_code = 'FNK',
  status = 'published',
  is_hybrid_kit_shadow = true,
  payment_mode = 'external',
  is_paid = false,
  updated_at = timezone('utc', now());

insert into public.fennec_courses (id, slug, title, description, shadow_event_id, is_active)
values (
  'f01ec001-c0a0-4f00-a001-000000000001',
  'fennec-duko-atolyesi',
  'Fennec Duko Atölyesi',
  '4 haftalık hibrit STEM müfredatı (kit + unlisted video).',
  'f01ec001-d00a-4f00-a001-000000000001',
  true
)
on conflict (slug) do update
set
  title = excluded.title,
  shadow_event_id = excluded.shadow_event_id,
  is_active = true,
  updated_at = timezone('utc', now());
