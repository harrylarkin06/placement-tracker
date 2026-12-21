# Placement Application Tracker

A web app for logging and tracking placement and job applications through a simple pipeline, from first application to offer.

**Live demo:** https://placement-tracker-five-kappa.vercel.app/

![Screenshot of the application dashboard](docs/screenshot.png)

## Features

- Sign up, log in and log out with email and password
- Create, view, edit and delete applications (company, role, status, deadline, date applied, notes)
- Track each application through six statuses: Yet to apply, Applied, Online Assessment, Interview, Offer, Rejected
- Filter by status and sort by deadline
- Private data: each user can only see their own applications

## Tech stack

- **Frontend:** React 19, built with Vite
- **Backend:** Supabase (Postgres database and email/password auth). Row-level security makes sure each user can only reach their own rows.
- **Testing:** Vitest and React Testing Library
- **Hosting:** Vercel. GitHub Actions runs lint, tests, a build and the database security tests on every pull request.

## Getting started

You'll need Node.js 22.22.2+ or 24.15+ (the test tools need one of these) and a free [Supabase](https://supabase.com) project.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set up the database (see [Database setup](#database-setup) below).
3. Copy `.env.example` to `.env.local` and fill in your project's URL and anon key. Both are in the Supabase dashboard under **Project Settings → API**.
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
   The anon key is designed to be public. Never put the `service_role` key here: it bypasses row-level security.
4. Start the app at http://localhost:5173:
   ```bash
   npm run dev
   ```

## Database setup

The database is defined entirely by the files in `supabase/migrations/`. File names start with a date, so sorting by name gives the right order.

- **New or existing Supabase project:** run each file in `supabase/migrations/` in the SQL editor, oldest first. Each one is safe to re-run, but always run them in order, because later files replace rules set by earlier ones.
- **Changing the database:** add a new migration file rather than editing an old one, since the live database has already run the old ones.

## Running tests

```bash
npm test            # run once
npm run test:watch  # re-run on save
```

Tests use Vitest and React Testing Library. The database API is faked, so no Supabase project is needed.

### Database security tests

`supabase/tests/rls.test.sql` checks the row-level security rules: one user can't see, change or delete another user's applications, and visitors who aren't logged in can't see or add any. CI runs it on every pull request against a local copy of the database built from `supabase/migrations/`, never the live project.

To run it yourself you need [Docker](https://www.docker.com/) and the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
supabase db start   # local database from supabase/migrations
supabase test db    # run the tests in supabase/tests
supabase stop       # shut it down
```

## Scripts

| Command                | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `npm run dev`          | Start the development server                           |
| `npm run build`        | Build for production into `dist/`                      |
| `npm run preview`      | Serve the production build locally                     |
| `npm test`             | Run the tests once                                     |
| `npm run test:watch`   | Re-run the tests on every save                         |
| `npm run lint`         | Check the code with ESLint                             |
| `npm run format`       | Format all files with Prettier                         |
| `npm run format:check` | Check formatting without changing files (CI runs this) |

## Licence

[MIT](LICENSE)
