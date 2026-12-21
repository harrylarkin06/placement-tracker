// Every database call for applications lives here, so components never talk
// to Supabase directly. Each function resolves to { data, error } and never
// throws. Row-level security means only the logged-in user's rows are touched.
//
// Every function is "async", so it always hands back a real Promise. A Supabase
// query on its own only looks like one: it has .then() but no .catch() or
// .finally(), and calling .catch() on it crashes the page.
import { supabase } from './supabaseClient'

const TABLE = 'applications'

// Returned when an update matches no row (deleted elsewhere, or not visible
// under row-level security). Supabase reports that as success, not an error.
const NOT_FOUND = {
  code: 'NOT_FOUND',
  message: 'Application not found',
}

// All of the user's applications, newest first
export async function listApplications() {
  return await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })
}

export async function createApplication(fields) {
  return await supabase.from(TABLE).insert(fields)
}

export async function updateApplication(id, fields) {
  // .select() returns the changed rows, so we can tell if nothing matched
  const { data, error } = await supabase
    .from(TABLE)
    .update(fields)
    .eq('id', id)
    .select()
  if (error) return { data: null, error }
  if (data.length === 0) return { data: null, error: NOT_FOUND }
  return { data: data[0], error: null }
}

// Deleting something that is already gone isn't treated as an error:
// either way, the row no longer exists.
export async function deleteApplication(id) {
  return await supabase.from(TABLE).delete().eq('id', id)
}
