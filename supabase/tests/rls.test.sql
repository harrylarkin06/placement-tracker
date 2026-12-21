-- Tests for row-level security (RLS) on the applications table: the rules
-- that stop one user seeing or changing another user's applications.
-- Run with `supabase test db` (CI does this on every pull request).
--
-- Everything runs inside one transaction that is rolled back at the end,
-- so the test users and rows are never kept.
--
-- How a test "logs in": `set local role authenticated` acts as a logged-in
-- user, and request.jwt.claim.sub says which one (this is what auth.uid()
-- reads). `set local role anon` acts as a visitor who isn't logged in.

begin;
create extension if not exists pgtap with schema extensions;

-- The number of tests below, so pgTAP can tell if any were skipped
select plan(15);

-- Two test users, A and B (created as the database owner, before any login)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'user-a@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'user-b@example.com');


-- ===== As user A =====
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select lives_ok(
  $$ insert into applications (id, company, role)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Acme', 'Intern') $$,
  'A can add an application (user_id is filled in as A)'
);

select results_eq(
  'select count(*)::int from applications',
  array[1],
  'A sees their own application'
);

-- 42501 is the "not allowed" error code that RLS gives
select throws_ok(
  $$ insert into applications (company, role, user_id)
     values ('Sneaky', 'Intern', '22222222-2222-2222-2222-222222222222') $$,
  '42501', null,
  'A cannot add an application owned by B'
);

select throws_ok(
  $$ update applications set user_id = '22222222-2222-2222-2222-222222222222'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501', null,
  'A cannot hand their application over to B'
);

-- 23514 is the error code for a broken check rule (the database's own limits)
select throws_ok(
  $$ insert into applications (company, role) values ('', 'Intern') $$,
  '23514', null,
  'An empty company is rejected by the database'
);

select throws_ok(
  $$ insert into applications (company, role) values ('   ', 'Intern') $$,
  '23514', null,
  'A company that is only spaces is rejected'
);

-- E'\t\n' is a tab and a new line
select throws_ok(
  $$ insert into applications (company, role) values ('Acme', E'\t\n') $$,
  '23514', null,
  'A role that is only tabs and new lines is rejected'
);

select throws_ok(
  $$ insert into applications (company, role)
     values (repeat('x', 201), 'Intern') $$,
  '23514', null,
  'A company longer than 200 characters is rejected'
);

select throws_ok(
  $$ insert into applications (company, role, status)
     values ('Acme', 'Intern', 'Hired') $$,
  '23514', null,
  'A status that is not in the allowed list is rejected'
);


-- ===== As user B =====
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select is_empty(
  'select * from applications',
  'B cannot see any of A''s applications'
);

-- RLS hides A's row from B, so these match nothing rather than failing.
-- The check that nothing changed comes next, as A.
select lives_ok(
  $$ update applications set company = 'Changed by B'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'B''s attempt to edit A''s application runs without error'
);

select lives_ok(
  $$ delete from applications where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'B''s attempt to delete A''s application runs without error'
);


-- ===== Back as user A =====
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select results_eq(
  $$ select company from applications
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  array['Acme'],
  'A''s application was neither changed nor deleted by B'
);


-- ===== As a visitor who isn't logged in =====
reset role;
set local role anon;
set local request.jwt.claim.sub = '';

select is_empty(
  'select * from applications',
  'A visitor who is not logged in sees no applications'
);

select throws_ok(
  $$ insert into applications (company, role, user_id)
     values ('Acme', 'Intern', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null,
  'A visitor who is not logged in cannot add applications'
);


select * from finish();
rollback;
