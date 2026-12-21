// Turns a date from the database, like "2026-11-05", into "5 Nov 2026".
//
// Why not just new Date("2026-11-05")? That reads the date as midnight in
// London time (UTC), and someone in a time zone behind it, like New York,
// would see the day before. Building the date from its three numbers
// treats it as a plain calendar day wherever the user is.

const formatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  // Months count from 0 in JavaScript dates, so November is 10
  return formatter.format(new Date(year, month - 1, day))
}
