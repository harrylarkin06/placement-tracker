// Every login-related call lives here, so components never talk to Supabase
// directly (the same idea as applicationsApi.js for the data).
//
// The functions that ask Supabase for something are "async", so they always
// hand back a real Promise that the caller can use .catch() or try/catch on.
import { supabase } from './supabaseClient'

// Logs in with an email and password. Resolves to { data, error }.
export async function signIn(email, password) {
  return await supabase.auth.signInWithPassword({ email, password })
}

// Creates an account. Resolves to { data, error }. If data.session is empty,
// the user has to confirm their email before they can log in.
export async function signUp(email, password) {
  return await supabase.auth.signUp({ email, password })
}

// Logs out. Resolves to { error }.
export async function signOut() {
  return await supabase.auth.signOut()
}

// Calls onChange(event, session) straight away with the current login state
// (event "INITIAL_SESSION"), then again whenever the user logs in or out.
// Returns a function that stops watching.
export function watchLoginState(onChange) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(onChange)
  return () => subscription.unsubscribe()
}
