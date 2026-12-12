-- Education invoices uploaded in bulk and shown on the matching parent's profile.

create table if not exists public.education_invoices (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  original_filename text not null,
  batch_label text,
  detected_name text,
  parent_id uuid references public.profiles (id) on delete set null,
  matched_profile_id uuid references public.profiles (id) on delete set null,
  recipient_email text,
  match_status text not null default 'unmatched'
    check (match_status in ('matched', 'unmatched', 'ambiguous')),
  match_note text,
  emailed_at timestamptz,
  email_error text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists education_invoices_parent_idx
  on public.education_invoices (parent_id);

create index if not exists education_invoices_status_idx
  on public.education_invoices (match_status, emailed_at);

alter table public.education_invoices enable row level security;

drop policy if exists education_invoices_parent_select on public.education_invoices;
create policy education_invoices_parent_select
on public.education_invoices
for select
to authenticated
using (parent_id = auth.uid() or public.is_admin());

drop policy if exists education_invoices_admin_write on public.education_invoices;
create policy education_invoices_admin_write
on public.education_invoices
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'education-invoices',
  'education-invoices',
  false,
  10485760,
  array['application/pdf']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

comment on table public.education_invoices is
  'Private education invoices. Parents see only rows matched to their profile.';
