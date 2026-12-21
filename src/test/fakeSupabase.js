// Fakes that behave like the real Supabase library, for use in tests.
//
// A real Supabase query only *looks* like a Promise: it has .then() but no
// .catch() or .finally(). Faking it with a plain Promise hides bugs where the
// app calls .catch() on a query (which crashed the live site once), so tests
// should use supabaseLikeQuery instead.

// The chained steps the app uses, like supabase.from(...).select(...).order(...)
const QUERY_STEPS = ['select', 'order', 'insert', 'update', 'delete', 'eq']

// A fake query that finishes with `result` (such as { data: [...], error: null }).
// Every chained step hands back the same query, so any chain works.
export function supabaseLikeQuery(result) {
  const query = {
    then: (onDone, onFail) => Promise.resolve(result).then(onDone, onFail),
  }
  for (const step of QUERY_STEPS) {
    query[step] = () => query
  }
  return query
}
