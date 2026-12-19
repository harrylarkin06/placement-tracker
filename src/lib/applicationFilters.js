// Filtering and sorting for the applications list. Plain functions with no
// React or database code, so they're simple to test. Neither changes the
// array it's given.

// The filter value meaning "don't filter". Not a real status, so it lives
// here rather than in STATUSES or the database.
export const ALL = 'All'

export function filterByStatus(applications, status) {
  if (status === ALL) return applications
  return applications.filter((app) => app.status === status)
}

// "added" keeps the order the database returned (newest first).
// "deadline" puts the soonest deadline first and those without one last.
export function sortApplications(applications, sortBy) {
  if (sortBy !== 'deadline') return applications
  return [...applications].sort(compareDeadlines)
}

function compareDeadlines(a, b) {
  if (!a.deadline && !b.deadline) return 0
  if (!a.deadline) return 1
  if (!b.deadline) return -1
  // Dates like "2026-11-05" sort correctly as plain text
  return a.deadline.localeCompare(b.deadline)
}
