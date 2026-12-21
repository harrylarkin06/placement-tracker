-- The first migration: creates the `applications` table itself. The next
-- migration (harden_applications) then switches on row-level security, adds
-- the policies, the text length limits and the index.
--
-- "if not exists" means this does nothing on a database that already has the
-- table (like the live one), so it's safe to run more than once.

create table if not exists applications (
  id           uuid primary key default gen_random_uuid(),
  -- Filled in automatically with the logged-in user's id; deleted if the account is deleted
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  company      text not null,
  role         text not null,
  -- Must be one of the allowed statuses, even if the form is bypassed.
  -- Keep in sync with STATUSES in src/constants.js.
  status       text not null default 'Yet to apply'
               check (status in ('Yet to apply', 'Applied', 'Online Assessment', 'Interview', 'Offer', 'Rejected')),
  -- Optional fields (no "not null")
  deadline     date,
  date_applied date,
  notes        text,
  created_at   timestamptz not null default now()
);
