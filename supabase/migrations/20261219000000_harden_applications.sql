-- Brings an existing `applications` table in line with supabase/schema.sql:
-- RLS switched on, policies limited to logged-in users, text length limits,
-- and an index for the per-user query. Safe to run more than once.
--
-- BEFORE RUNNING: the length checks will fail if any existing row breaks them.
-- This query should return no rows:
--
--   select id, char_length(company) as company_len, char_length(role) as role_len,
--          char_length(notes) as notes_len
--   from applications
--   where char_length(company) not between 1 and 200
--      or char_length(role) not between 1 and 200
--      or char_length(notes) > 5000;

begin;

-- 1. Switch on row-level security (does nothing if already on)
alter table applications enable row level security;

-- 2. Replace the policies with versions limited to logged-in users
drop policy if exists "Users can view their own applications" on applications;
create policy "Users can view their own applications"
  on applications for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own applications" on applications;
create policy "Users can insert their own applications"
  on applications for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own applications" on applications;
create policy "Users can update their own applications"
  on applications for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own applications" on applications;
create policy "Users can delete their own applications"
  on applications for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Text length limits (also rejects empty company/role)
alter table applications drop constraint if exists applications_company_length;
alter table applications add constraint applications_company_length
  check (char_length(company) between 1 and 200);

alter table applications drop constraint if exists applications_role_length;
alter table applications add constraint applications_role_length
  check (char_length(role) between 1 and 200);

alter table applications drop constraint if exists applications_notes_length;
alter table applications add constraint applications_notes_length
  check (char_length(notes) <= 5000);

-- 4. Index for "this user's applications, newest first"
create index if not exists applications_user_created_idx
  on applications (user_id, created_at desc);

commit;
