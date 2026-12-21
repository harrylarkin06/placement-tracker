-- Stops a company or role that is only spaces (or tabs or new lines) from
-- being saved. Before this, "   " passed the length check because it is
-- 3 characters long. Safe to run more than once.
--
-- "~ '\S'" means "contains at least one character that isn't a space,
-- tab or new line".
--
-- BEFORE RUNNING: this will fail if any existing row is already blank.
-- This query should return no rows:
--
--   select id, company, role
--   from applications
--   where company !~ '\S' or role !~ '\S';

begin;

alter table applications drop constraint if exists applications_company_length;
alter table applications add constraint applications_company_length
  check (char_length(company) between 1 and 200 and company ~ '\S');

alter table applications drop constraint if exists applications_role_length;
alter table applications add constraint applications_role_length
  check (char_length(role) between 1 and 200 and role ~ '\S');

commit;
