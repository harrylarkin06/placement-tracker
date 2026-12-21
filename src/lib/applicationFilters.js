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

// The ways the list can be sorted. Named here once, so the dropdown and the
// sorting code below can't disagree about the spelling.
export const SORT_ADDED = 'added'
export const SORT_DEADLINE = 'deadline'

// The choices shown in the sort dropdown, in order: the value to remember,
// and the words the user sees
export const SORT_OPTIONS = [
  { value: SORT_ADDED, label: 'Newest first' },
  { value: SORT_DEADLINE, label: 'Deadline (soonest first)' },
]

// SORT_ADDED keeps the order the database returned (newest first).
// SORT_DEADLINE puts the soonest deadline first and those without one last.
export function sortApplications(applications, sortBy) {
  if (sortBy !== SORT_DEADLINE) return applications
  return [...applications].sort(compareDeadlines)
}

function compareDeadlines(a, b) {
  if (!a.deadline && !b.deadline) return 0
  if (!a.deadline) return 1
  if (!b.deadline) return -1
  // Dates like "2026-11-05" sort correctly as plain text
  return a.deadline.localeCompare(b.deadline)
}
