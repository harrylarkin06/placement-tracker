// Turns errors from Supabase into messages a user can act on. The original
// error is logged to the console so the detail isn't lost when debugging.

export const NETWORK_MESSAGE =
  "Couldn't reach the server. Check your connection and try again."

// A failed request (offline, server down) rather than a refusal from the server
export function isNetworkError(error) {
  return (
    error?.name === 'AuthRetryableFetchError' ||
    /failed to fetch|fetch failed|networkerror|load failed/i.test(
      error?.message ?? '',
    )
  )
}

// For database errors. Codes are Postgres / PostgREST error codes.
export function friendlyError(error) {
  console.error(error)

  if (isNetworkError(error)) return NETWORK_MESSAGE

  switch (error?.code) {
    case '23514': // a check constraint rejected the row (bad status, too long, empty)
      return 'Some of those details are not allowed. Check the fields and try again.'
    case '42501': // blocked by row-level security
      return "You don't have permission to do that."
    case 'NOT_FOUND': // set by applicationsApi when an update matches no row
      return 'This application no longer exists. It may have been deleted in another tab.'
    case 'PGRST301':
    case 'PGRST303': // login token missing, invalid or expired
      return 'Your session has expired. Please log out and log in again.'
    default:
      return 'Something went wrong. Please try again.'
  }
}

// For login and signup errors. Supabase's own auth messages ("Invalid login
// credentials") are already readable, so only network failures are replaced.
export function friendlyAuthError(error) {
  if (isNetworkError(error)) {
    console.error(error)
    return NETWORK_MESSAGE
  }
  return error.message
}
