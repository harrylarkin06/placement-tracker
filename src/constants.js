// Keep in sync with the status check constraint in supabase/migrations.
// src/constants.test.js fails if the two lists don't match.
export const STATUSES = [
  'Yet to apply',
  'Applied',
  'Online Assessment',
  'Interview',
  'Offer',
  'Rejected',
]

// Status for a new application (also the database column default)
export const DEFAULT_STATUS = STATUSES[0]
