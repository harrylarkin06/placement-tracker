-- Full schema for a fresh Supabase project. For an existing database, run the
-- files in supabase/migrations/ instead.

-- One row per job application, owned by one user
create table applications (
  id           uuid primary key default gen_random_uuid(),
  -- Filled in automatically with the logged-in user's id; deleted if the account is deleted
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  company      text not null
               constraint applications_company_length check (char_length(company) between 1 and 200),
  role         text not null
               constraint applications_role_length check (char_length(role) between 1 and 200),
  -- Must be one of the allowed statuses, even if the form is bypassed.
  -- Keep in sync with STATUSES in src/constants.js.
  status       text not null default 'Yet to apply'
               check (status in ('Yet to apply', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected')),
  -- Optional fields (no "not null")
  deadline     date,
  date_applied date,
  notes        text
               constraint applications_notes_length check (char_length(notes) <= 5000),
  created_at   timestamptz not null default now()
);

-- Policies below do nothing unless RLS is switched on for the table.
alter table applications enable row level security;

-- Matches the app's only query: one user's rows, newest first.
create index applications_user_created_idx on applications (user_id, created_at desc);

-- Row-level security: rules the database checks on every query so users only
-- touch their own rows. "using" filters which existing rows you can access;
-- "with check" controls what a new or changed row may look like.
-- "to authenticated" means anonymous requests match no policy and see nothing.
-- "(select auth.uid())" is evaluated once per query rather than once per row.
create policy "Users can view their own applications"
  on applications for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own applications"
  on applications for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own applications"
  on applications for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own applications"
  on applications for delete
  to authenticated
  using ((select auth.uid()) = user_id);
