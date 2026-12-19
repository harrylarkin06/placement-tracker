# Placement Application Tracker

A web app for logging and tracking placement and job applications through a simple pipeline, from first application to offer.

**Live demo:** https://placement-tracker-five-kappa.vercel.app/

![Screenshot of the application dashboard](placement_tracker_screenshot.png)

## Features

- Sign up, log in and log out with email and password
- Create, view, edit and delete applications (company, role, status, deadline, date applied, notes)
- Track each application through six statuses: Yet to Apply, Applied, Online Assessment, Interview, Offer, Rejected
- Filter by status and sort by deadline
- Private data: each user can only see their own applications

## Database setup

- **New Supabase project:** run `supabase/schema.sql` in the SQL editor.
- **Existing project:** run the files in `supabase/migrations/` in order (oldest first). Each one is safe to re-run.

## Running tests

```bash
npm test            # run once
npm run test:watch  # re-run on save
```

Tests use Vitest and React Testing Library. The database API is faked, so no Supabase project is needed.
